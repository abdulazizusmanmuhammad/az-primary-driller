export function formatLearningDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

export function formatLearningDateTime(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-NG', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export function formatLearningTime(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-NG', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export function formatCountdown(target) {
  if (!target) return '';
  const diff = new Date(target).getTime() - Date.now();
  if (diff <= 0) return 'Starting now';

  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `Starts in ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Starts in ${hours}h ${minutes % 60}m`;

  const days = Math.floor(hours / 24);
  return `Starts in ${days} ${days === 1 ? 'day' : 'days'}`;
}

export function formatDuration(seconds) {
  if (seconds === null || seconds === undefined) return '—';
  const safe = Math.max(0, Number(seconds));
  const minutes = Math.floor(safe / 60);
  const remainder = safe % 60;
  if (!minutes) return `${remainder}s`;
  return `${minutes}m ${remainder}s`;
}

export function optionKey(index) {
  return String.fromCharCode(65 + index);
}

export function difficultyLabel(value) {
  if (!value) return 'Beginner';
  return String(value)
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^\w/, (character) => character.toUpperCase());
}