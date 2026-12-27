import { http, HttpResponse, type HttpHandler } from 'msw';

import { findEvent, getCurrentUser } from '@/mocks/fixtures';
import { apiError, apiUrl, notFound, requireAuthorization } from '@/mocks/http';
import { findMockProgram, getMockManageablePrograms, getMockPendingPolicies } from '@/mocks/programs';

export const programHandlers: HttpHandler[] = [
  http.get(apiUrl('/programs/manageable'), ({ request }) =>
    requireAuthorization(request) ?? HttpResponse.json({
      items: getMockManageablePrograms(getCurrentUser()).map(({ id, name }) => ({
        programId: id,
        name,
      })),
    }),
  ),

  http.get<{ programId: string }>(apiUrl('/programs/:programId/policies/pending'), ({ params, request }) => {
    const unauthorized = requireAuthorization(request);
    if (unauthorized) return unauthorized;

    const user = getCurrentUser();
    const programId = Number(params.programId);
    if (!findMockProgram(programId)) return notFound();
    if (!getMockManageablePrograms(user).some((program) => program.id === programId)) {
      return apiError(403, '2100', '선택할 수 없는 프로그램이에요.');
    }

    return HttpResponse.json(getMockPendingPolicies(user.userId, programId));
  }),

  http.get<{ eventId: string }>(apiUrl('/event/:eventId/program-policies/pending'), ({ params, request }) => {
    const unauthorized = requireAuthorization(request);
    if (unauthorized) return unauthorized;

    const event = findEvent(Number(params.eventId));
    if (!event) return notFound();

    return HttpResponse.json(getMockPendingPolicies(getCurrentUser().userId, event.programId));
  }),
];
