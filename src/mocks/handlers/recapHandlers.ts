import { http, HttpResponse, type HttpHandler } from 'msw';

import {
  RECAP_IMAGE_MAX_BYTES,
  RECAP_IMAGE_PATH,
  RECAP_IMAGE_TTL_MS,
  isAndroidKakao,
  isExpiredImage,
  recapImageHeaders,
} from '@/api/constants/recapImage';
import type { RecapImageResponse } from '@/api/types/recap';
import { APPROVED_ROLES } from '@/constants/roles';
import { getCurrentUser } from '@/mocks/fixtures';
import { apiError, apiUrl, requireAuthorization } from '@/mocks/http';
import {
  MOCK_RECAP_FIRST_YEAR,
  getMockRecapMember,
  getMockRecapSummary,
} from '@/mocks/recap';

const parseRecapYear = (value: string) => {
  const year = Number(value);

  return Number.isInteger(year) &&
    year >= MOCK_RECAP_FIRST_YEAR &&
    year <= new Date().getFullYear()
    ? year
    : null;
};

const yearOutOfRange = () =>
  apiError(400, '8000', '리캡을 볼 수 없는 연도예요.');

const images = new Map<string, Blob>();

export const recapHandlers: HttpHandler[] = [
  http.post(RECAP_IMAGE_PATH, async ({ request }) => {
    const unauthorized = requireAuthorization(request);
    if (unauthorized) return unauthorized;
    if (!isAndroidKakao(navigator.userAgent) || !APPROVED_ROLES.has(getCurrentUser().role)) {
      return new HttpResponse(null, { status: 403 });
    }
    const image = await request.blob();
    if (image.type !== 'image/png') return new HttpResponse(null, { status: 415 });
    if (image.size > RECAP_IMAGE_MAX_BYTES) return new HttpResponse(null, { status: 413 });
    const key = `${Date.now() + RECAP_IMAGE_TTL_MS}-${crypto.randomUUID().replaceAll('-', '')}.png`;
    images.set(key, image);
    setTimeout(() => images.delete(key), RECAP_IMAGE_TTL_MS);
    return HttpResponse.json<RecapImageResponse>({ key }, { status: 201 });
  }),

  http.get<{ key: string }>(`${RECAP_IMAGE_PATH}/:key`, ({ params: { key } }) => {
    const image = images.get(key);
    if (!image || isExpiredImage(key)) return new HttpResponse(null, { status: 404 });
    return new HttpResponse(image, { headers: recapImageHeaders(image.size) });
  }),

  http.get<{ year: string }>(apiUrl('/recap/:year'), ({ params }) => {
    const year = parseRecapYear(params.year);

    return year === null
      ? yearOutOfRange()
      : HttpResponse.json(getMockRecapSummary(year));
  }),

  http.get<{ year: string }>(apiUrl('/recap/:year/me'), ({ params, request }) => {
    const unauthorized = requireAuthorization(request);
    if (unauthorized) return unauthorized;

    const user = getCurrentUser();
    if (!APPROVED_ROLES.has(user.role)) {
      return apiError(403, '1102', '권한이 없는 사용자 입니다.');
    }

    const year = parseRecapYear(params.year);

    return year === null
      ? yearOutOfRange()
      : HttpResponse.json(getMockRecapMember(user, year));
  }),
];
