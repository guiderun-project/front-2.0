import { getMockCapacity, isMockCapacityFull } from '@/mocks/eventCapacity';

import { http, HttpResponse, type HttpHandler } from 'msw';

import type {
  EventApplyPatchRequestBody,
  EventApplyPostRequestBody,
} from '@/api/types/application';
import {
  buildAdditionalAnswerDetails,
  buildApplicantForm,
  findEvent,
  getAppliedForms,
  getCanceledForms,
  getCurrentUser,
  getFormUser,
  getParticipantSummary,
  mockDb,
  toApplicant,
  type MockEvent,
  type MockUser,
  visibleRunningGroups,
} from '@/mocks/fixtures';
import { apiError, apiUrl, badRequest, notFound, requireAuthorization } from '@/mocks/http';
import { getMockEventPermissions, saveMockProgramResponses, validateMockProgramResponses } from '@/mocks/programs';

const getApplicationEligibilityError = (
  event: MockEvent,
  user: MockUser,
): ReturnType<typeof badRequest> | null => {
  if (event.recruitStatus !== 'RECRUIT_OPEN') {
    return badRequest('Event application is not open.');
  }

  if (event.organizerId === user.userId) {
    return badRequest('Event organizers cannot apply to this event.');
  }

  return null;
};

const getCompetitionInfoError = (
  event: MockEvent,
  body: EventApplyPostRequestBody | EventApplyPatchRequestBody,
): ReturnType<typeof badRequest> | null => {
  if (event.eventType !== 'COMPETITION') {
    return null;
  }

  if (!body.competitionInfo) {
    return badRequest('competitionInfo is required for competition events.');
  }

  if (!body.competitionInfo.birthDate || !body.competitionInfo.phoneNumber) {
    return badRequest(
      'competitionInfo.birthDate and competitionInfo.phoneNumber are required for competition events.',
    );
  }

  return null;
};

const upsertCurrentUserForm = (
  eventId: number,
  body: EventApplyPostRequestBody | EventApplyPatchRequestBody,
) => {
  const currentUser = getCurrentUser();
  let form = mockDb.forms.find(
    (item) => item.eventId === eventId && item.userId === currentUser.userId,
  );

  if (!form) {
    const nextRequestId =
      Math.max(0, ...mockDb.forms.map((item) => item.requestId)) + 1;

    form = {
      requestId: nextRequestId,
      eventId,
      userId: currentUser.userId,
      status: 'APPLIED',
      canceledAt: null,
      group: body.group,
      partner: body.partner ?? null,
      detail: body.detail ?? null,
      competitionInfo: body.competitionInfo ?? null,
      additionalAnswers: body.additionalAnswers ?? [],
      attended: false,
    };
    mockDb.forms.push(form);
  }

  form.status = 'APPLIED';
  form.canceledAt = null;
  form.group = body.group;
  form.partner = body.partner ?? null;
  form.detail = body.detail ?? null;
  form.competitionInfo = body.competitionInfo ?? null;
  form.additionalAnswers = body.additionalAnswers ?? [];

  return form;
};

const createApplicantGroups = (eventId: number) => {
  const forms = getAppliedForms(eventId);

  return visibleRunningGroups
    .map((runningGroup) => {
      const applicants = forms
        .filter((form) => form.group === runningGroup)
        .map(toApplicant);

      return {
        runningGroup,
        totalCount: applicants.length,
        applicants,
      };
    })
    .filter((group) => group.totalCount > 0);
};

export const applicationHandlers: HttpHandler[] = [
  http.post<{ eventId: string }>(
    apiUrl('/event/:eventId/form'),
    async ({ params, request }) => {
      const eventId = Number(params.eventId);
      const event = findEvent(eventId);
      const body = (await request.json()) as EventApplyPostRequestBody;

      if (!event) {
        return notFound('Event not found.');
      }

      const currentUser = getCurrentUser();
      const eligibilityError = getApplicationEligibilityError(event, currentUser);

      if (eligibilityError) {
        return eligibilityError;
      }

      const competitionInfoError = getCompetitionInfoError(event, body);

      if (competitionInfoError) {
        return competitionInfoError;
      }

      const responseError = validateMockProgramResponses(
        currentUser.userId, event.programId, body.programPolicyResponses,
      );
      if (responseError === 'invalid') return badRequest('올바른 응답을 선택해주세요.');
      if (responseError === 'conflict') {
        return apiError(409, '2214', '참여 안내가 변경됐어요. 다시 확인해주세요.');
      }

      if (getAppliedForms(eventId).some((form) => form.userId === currentUser.userId)) {
        return apiError(400, '2207', '이미 신청한 모임이에요.');
      }
      if (isMockCapacityFull(event, currentUser.type)) {
        return apiError(409, '2218', '모임 신청이 마감되었어요');
      }

      const form = upsertCurrentUserForm(eventId, body);
      saveMockProgramResponses(currentUser.userId, body.programPolicyResponses);

      return HttpResponse.json({ requestId: form.requestId });
    },
  ),

  http.patch<{ eventId: string }>(
    apiUrl('/event/:eventId/form'),
    async ({ params, request }) => {
      const eventId = Number(params.eventId);
      const event = findEvent(eventId);
      const body = (await request.json()) as EventApplyPatchRequestBody;

      if (!event) {
        return notFound('Event not found.');
      }

      const currentUser = getCurrentUser();
      const eligibilityError = getApplicationEligibilityError(event, currentUser);

      if (eligibilityError) {
        return eligibilityError;
      }

      const competitionInfoError = getCompetitionInfoError(event, body);

      if (competitionInfoError) {
        return competitionInfoError;
      }

      const form = upsertCurrentUserForm(eventId, body);

      return HttpResponse.json({ requestId: form.requestId });
    },
  ),

  http.get<{ eventId: string }>(apiUrl('/event/:eventId/form'), ({ params }) => {
    const eventId = Number(params.eventId);
    const event = findEvent(eventId);
    const currentUser = getCurrentUser();
    const form = mockDb.forms.find(
      (item) =>
        item.eventId === eventId &&
        item.userId === currentUser.userId &&
        item.status === 'APPLIED',
    );

    if (!event || !form) {
      return notFound('Application form not found.');
    }

    return HttpResponse.json({
      eventId,
      eventName: event.name,
      eventType: event.eventType,
      eventCategory: event.eventCategory,
      userType: currentUser.type,
      name: currentUser.name,
      recordDegree: currentUser.recordDegree,
      applicationInfo: {
        group: form.group,
        partner: form.partner,
        detail: form.detail,
      },
      competitionInfo: form.competitionInfo,
      additionalAnswers: buildAdditionalAnswerDetails(eventId, form),
    });
  }),

  http.delete<{ eventId: string }>(
    apiUrl('/event/:eventId/form'),
    ({ params }) => {
      const eventId = Number(params.eventId);
      const currentUser = getCurrentUser();
      const form = mockDb.forms.find(
        (item) =>
          item.eventId === eventId && item.userId === currentUser.userId,
      );

      if (!form) {
        return notFound('Application form not found.');
      }

      form.status = 'CANCELED';
      form.canceledAt = new Date().toISOString();
      form.attended = false;

      mockDb.matchings = mockDb.matchings
        .map((matching) =>
          matching.eventId === eventId
            ? {
                ...matching,
                guideIds: matching.guideIds.filter(
                  (guideId) => guideId !== currentUser.userId,
                ),
              }
            : matching,
        )
        .filter(
          (matching) =>
            matching.viId !== currentUser.userId &&
            matching.guideIds.length > 0,
        );

      return new HttpResponse('200 ok', { status: 200 });
    },
  ),

  http.get<{ eventId: string }>(
    apiUrl('/event/:eventId/forms/canceled'),
    ({ params }) => {
      const eventId = Number(params.eventId);
      const canceledForms = getCanceledForms(eventId);

      return HttpResponse.json({
        summary: getParticipantSummary(canceledForms),
        canceledApplicants: canceledForms.map((form) => {
          const user = getFormUser(form);

          return {
            userId: user.userId,
            name: user.name,
            type: user.type,
            canceledAt: form.canceledAt,
          };
        }),
      });
    },
  ),

  http.get<{ eventId: string; userId: string }>(
    apiUrl('/event/:eventId/forms/:userId'),
    ({ params, request }) => {
      const unauthorized = requireAuthorization(request);
      if (unauthorized) return unauthorized;

      const event = findEvent(Number(params.eventId));
      if (!event) return notFound('Event not found.');

      const permissions = getMockEventPermissions(event, getCurrentUser(), false);
      if (!permissions.canViewApplicantForm) {
        return apiError(403, '2100', '신청서를 조회할 수 없어요.');
      }

      const form = buildApplicantForm(
        event.eventId,
        String(params.userId),
      );

      if (!form) {
        return notFound('Application form not found.');
      }

      return HttpResponse.json(form);
    },
  ),

  http.get<{ eventId: string }>(apiUrl('/event/:eventId/forms'), ({ params }) => {
    const eventId = Number(params.eventId);
    const event = findEvent(eventId);
    if (!event) return notFound('Event not found.');
    const forms = getAppliedForms(eventId);

    return HttpResponse.json({
      summary: { ...getParticipantSummary(forms), capacity: getMockCapacity(event) },
      groups: createApplicantGroups(eventId),
    });
  }),
];
