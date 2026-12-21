import { env } from '../config/env.js';
import { logger } from './logger.js';

type PasswordResetEmailInput = {
  to: string;
  name: string;
  token: string;
};

export function isPasswordResetEmailConfigured() {
  return Boolean(env.RESEND_API_KEY && env.EMAIL_FROM && env.FRONTEND_URL);
}

export async function sendPasswordResetEmail({ to, name, token }: PasswordResetEmailInput) {
  if (!isPasswordResetEmailConfigured()) {
    return false;
  }

  const resetUrl = `${env.FRONTEND_URL.replace(/\/+$/, '')}/reset-password?token=${encodeURIComponent(token)}`;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [to],
      subject: 'Reset your AZ Primary Drill password',
      text: [
        `Hello ${name},`,
        '',
        'We received a request to reset your AZ Primary Drill password.',
        `Reset your password using this link: ${resetUrl}`,
        '',
        'This link expires in 60 minutes. If you did not request this reset, you can ignore this email.',
      ].join('\n'),
    }),
  });

  if (!response.ok) {
    logger.error({ status: response.status }, 'Failed to send password reset email');
    return false;
  }

  return true;
}
