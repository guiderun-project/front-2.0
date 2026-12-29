export const RECAP_IMAGE_PATH = '/recap-images/2026';
export const RECAP_IMAGE_TTL_MS = 5 * 60_000;
export const RECAP_IMAGE_MAX_BYTES = 3 * 1024 * 1024;

export const isAndroidKakao = (userAgent: string) =>
  /Android/i.test(userAgent) && /KAKAOTALK/i.test(userAgent);

export const isRecapImageKey = (key: string) => /^\d{13}-[a-f0-9]{32}\.png$/.test(key);
export const isExpiredImage = (key: string) => Number(key.slice(0, 13)) <= Date.now();

export const recapImageHeaders = (size: number) => ({
  'Content-Type': 'image/png',
  'Content-Disposition': 'attachment; filename="grp-2026-recap.png"',
  'Content-Length': String(size),
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
});
