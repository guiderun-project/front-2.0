import { http, HttpResponse, type HttpHandler } from 'msw';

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

export const recapHandlers: HttpHandler[] = [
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
