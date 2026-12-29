import 'dotenv/config';

const LIVE_FRONTEND_URL = 'https://power-x-pink.vercel.app';

const configured = (process.env.FRONTEND_URL || '').trim().replace(/\/+$/, '');

export const isHosted = Boolean(process.env.RENDER) || process.env.NODE_ENV === 'production';

// On a hosted deployment a leftover localhost FRONTEND_URL would break reset links.
export const frontendUrl =
  isHosted && (!configured || /localhost|127\.0\.0\.1/.test(configured))
    ? LIVE_FRONTEND_URL
    : configured || 'http://localhost:5173';

export const allowedOrigins = [
  ...new Set([LIVE_FRONTEND_URL, 'http://localhost:5173', frontendUrl]),
];
