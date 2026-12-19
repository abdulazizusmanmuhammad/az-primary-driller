import { SessionStatus, SessionType } from '@prisma/client';
import { HttpError } from '../middleware/errorHandler.js';

export const MEETING_PLATFORMS = ['google_meet', 'zoom', 'microsoft_teams', 'other'] as const;
export type MeetingPlatform = (typeof MEETING_PLATFORMS)[number];

export const JOIN_WINDOW_MINUTES = 15;

export function normalizeMeetingPlatform(value: unknown): MeetingPlatform | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (normalized === 'google_meet' || normalized === 'googlemeet' || normalized === 'meet') return 'google_meet';
  if (normalized === 'zoom') return 'zoom';
  if (
    normalized === 'microsoft_teams' ||
    normalized === 'microsoftteams' ||
    normalized === 'teams' ||
    normalized === 'ms_teams'
  ) {
    return 'microsoft_teams';
  }
  if (normalized === 'other' || normalized === 'custom') return 'other';
  return null;
}

export function inferMeetingPlatform(meetingUrl: string): MeetingPlatform {
  try {
    const host = new URL(meetingUrl).hostname.toLowerCase();
    if (host === 'meet.google.com') return 'google_meet';
    if (host === 'zoom.us' || host.endsWith('.zoom.us')) return 'zoom';
    if (host === 'teams.microsoft.com' || host.endsWith('.teams.microsoft.com') || host === 'teams.live.com' || host.endsWith('.teams.live.com')) {
      return 'microsoft_teams';
    }
  } catch {
    return 'other';
  }
  return 'other';
}

function assertPlatformHost(platform: MeetingPlatform, hostname: string) {
  const host = hostname.toLowerCase();
  if (platform === 'google_meet' && host !== 'meet.google.com') {
    throw new HttpError(400, 'INVALID_MEETING_URL', 'Google Meet links must use meet.google.com.');
  }
  if (platform === 'zoom' && host !== 'zoom.us' && !host.endsWith('.zoom.us')) {
    throw new HttpError(400, 'INVALID_MEETING_URL', 'Zoom links must use a zoom.us address.');
  }
  if (
    platform === 'microsoft_teams' &&
    host !== 'teams.microsoft.com' &&
    !host.endsWith('.teams.microsoft.com') &&
    host !== 'teams.live.com' &&
    !host.endsWith('.teams.live.com')
  ) {
    throw new HttpError(400, 'INVALID_MEETING_URL', 'Microsoft Teams links must use a teams.microsoft.com or teams.live.com address.');
  }
}

export function resolveMeetingDetails({
  meetingUrl,
  meetingPlatform,
}: {
  meetingUrl?: string | null;
  meetingPlatform?: unknown;
}): { meetingUrl: string | null; meetingPlatform: MeetingPlatform | null } {
  const normalizedPlatform = meetingPlatform === undefined || meetingPlatform === null || meetingPlatform === ''
    ? null
    : normalizeMeetingPlatform(meetingPlatform);

  if (meetingPlatform !== undefined && meetingPlatform !== null && meetingPlatform !== '' && !normalizedPlatform) {
    throw new HttpError(400, 'INVALID_MEETING_PLATFORM', 'Choose a supported meeting platform.');
  }

  const rawUrl = typeof meetingUrl === 'string' ? meetingUrl.trim() : '';
  if (!rawUrl) {
    return { meetingUrl: null, meetingPlatform: normalizedPlatform };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new HttpError(400, 'INVALID_MEETING_URL', 'Enter a valid meeting link.');
  }

  if (parsed.protocol !== 'https:') {
    throw new HttpError(400, 'INVALID_MEETING_URL', 'Meeting links must use https.');
  }

  const platform = normalizedPlatform ?? inferMeetingPlatform(rawUrl);
  assertPlatformHost(platform, parsed.hostname);
  return { meetingUrl: rawUrl, meetingPlatform: platform };
}

type LiveSessionInput = {
  id?: string;
  type: SessionType | string;
  status: SessionStatus | string;
  startsAt: Date;
  endsAt: Date;
  meetingUrl?: string | null;
  meetingPlatform?: string | null;
};

export function getLiveClassState(session: LiveSessionInput, now = new Date()) {
  const type = String(session.type).toLowerCase();
  const status = String(session.status).toLowerCase();
  const joinWindowOpensAt = new Date(session.startsAt.getTime() - JOIN_WINDOW_MINUTES * 60 * 1000);
  const startsAt = session.startsAt.getTime();
  const endsAt = session.endsAt.getTime();
  const current = now.getTime();

  let liveStatus: 'cancelled' | 'completed' | 'live_now' | 'starting_soon' | 'upcoming';
  if (status === 'cancelled') {
    liveStatus = 'cancelled';
  } else if (status === 'completed' || current > endsAt) {
    liveStatus = 'completed';
  } else if (current >= startsAt && current <= endsAt) {
    liveStatus = 'live_now';
  } else if (current >= startsAt - JOIN_WINDOW_MINUTES * 60 * 1000 && current < startsAt) {
    liveStatus = 'starting_soon';
  } else {
    liveStatus = 'upcoming';
  }

  const joinAvailable = Boolean(
    type === 'online' &&
      status === 'scheduled' &&
      session.meetingUrl &&
      current >= startsAt - JOIN_WINDOW_MINUTES * 60 * 1000 &&
      current <= endsAt
  );

  return {
    liveStatus,
    joinAvailable,
    joinWindowOpensAt: joinWindowOpensAt.toISOString(),
    joinWindowEndsAt: session.endsAt.toISOString(),
    joinWindowMinutes: JOIN_WINDOW_MINUTES,
  };
}

export function serializeSessionWithState<T extends LiveSessionInput>(session: T, now = new Date()) {
  const state = getLiveClassState(session, now);
  return {
    ...session,
    type: String(session.type).toLowerCase(),
    status: String(session.status).toLowerCase(),
    ...state,
  };
}

export function sanitizeStudentSession<T extends LiveSessionInput>(session: T, now = new Date()) {
  const state = getLiveClassState(session, now);
  const serialized = serializeSessionWithState(session, now);
  return {
    ...serialized,
    meetingUrl: state.joinAvailable ? session.meetingUrl ?? null : null,
    meetingPlatform: state.joinAvailable
      ? session.meetingPlatform ?? (session.meetingUrl ? inferMeetingPlatform(session.meetingUrl) : null)
      : null,
    joinWindowOpensAt: state.joinWindowOpensAt,
  };
}
