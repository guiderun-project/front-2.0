import { getMockCapacity, getMockRecruitDisplayStatus, validateMockCapacity } from '@/mocks/eventCapacity';

import { http, HttpResponse, type HttpHandler } from 'msw';

import {
  EVENT_LIST_TABS,
  EVENT_LIST_TYPE_FILTERS,
  RECRUIT_STATUS_FILTERS,
} from '@/api/constants/common';
import type {
  AdditionalQuestion,
  EventCreateRequest,
  EventListGetRequest,
  EventOrganizerGroupPatchRequest,
  EventRunningDistancePatchRequest,
  EventSearchGetRequest,
  EventUpdateRequest,
} from '@/api/types/event';
import {
  createEventFromRequest,
  createPage,
  findEvent,
  getAppliedForms,
  getParticipantSummary,
  getCurrentUser,
  isSelectableEventGroup,
  type MockEvent,
  mockDb,
  registerOrganizerForm,
  toEventDetail,
  toEventListItem,
  updateEventFromRequest,
} from '@/mocks/fixtures';
import {
  apiError,
  apiUrl,
  badRequest,
  getSearchNumber,
  getSearchString,
  hasAuthorization,
  notFound,
  requireAuthorization,
} from '@/mocks/http';

import {
  findMockProgram,
  getMockEventPermissions,
  getMockManageablePrograms,
  saveMockProgramResponses,
  validateMockProgramResponses,
} from '@/mocks/programs';

const getMockPermissions = (event: MockEvent) =>
  getMockEventPermissions(
    event,
    getCurrentUser(),
    getAppliedForms(event.eventId).some((form) => form.userId !== event.organizerId),
  );

const programResponseError = (result: ReturnType<typeof validateMockProgramResponses>) => {
  if (result === 'invalid') return badRequest('올바른 응답을 선택해주세요.');
  return result === 'conflict'
    ? apiError(409, '2214', '참여 안내가 변경됐어요. 다시 확인해주세요.')
    : null;
};

const today = '2026-05-22';

const ORGANIZER_GROUP_ERROR_MESSAGES = {
  course: {
    recruitClosed: '모집이 마감되어 코스를 바꿀 수 없어요.',
    invalidGroup: 'A~E 코스 중에서 골라 주세요.',
  },
  group: {
    recruitClosed: '모집이 마감되어 그룹을 바꿀 수 없어요.',
    invalidGroup: 'A 또는 B 그룹 중에서 골라 주세요.',
  },
  team: {
    recruitClosed: '모집이 마감되어 팀을 바꿀 수 없어요.',
    invalidGroup: 'A~E 팀 중에서 골라 주세요.',
  },
} as const;

const getOrganizerGroupErrorMessages = (event: MockEvent) => {
  if (event.eventType === 'COMPETITION') {
    return ORGANIZER_GROUP_ERROR_MESSAGES.course;
  }

  return event.eventCategory === 'GROUP'
    ? ORGANIZER_GROUP_ERROR_MESSAGES.group
    : ORGANIZER_GROUP_ERROR_MESSAGES.team;
};

const getVisibleEvents = () => {
  return mockDb.events.filter((event) => !event.deleted && !event.isPrivate);
};

const filterEventList = (query: EventListGetRequest, request: Request) => {
  const viewer = hasAuthorization(request) ? getCurrentUser() : undefined;
  return getVisibleEvents()
    .filter((event) => {
      if (query.tab === EVENT_LIST_TABS.UPCOMING) {
        return event.schedule.date >= today;
      }

      return event.schedule.date < today || event.recruitStatus === 'RECRUIT_END';
    })
    .filter((event) => {
      return (
        query.type === EVENT_LIST_TYPE_FILTERS.TOTAL ||
        event.eventType === query.type
      );
    })
    .filter((event) => {
      return (
        !query.recruitStatus ||
        query.recruitStatus === RECRUIT_STATUS_FILTERS.ALL ||
        getMockRecruitDisplayStatus(event, viewer) === query.recruitStatus
      );
    })
    .sort((left, right) => left.schedule.date.localeCompare(right.schedule.date));
};

const createEventListResponse = (events: MockEvent[], page: number, request: Request) => {
  const viewer = hasAuthorization(request) ? getCurrentUser() : undefined;
  const size = 10;
  const normalizedPage = Math.max(page, 1);
  const startIndex = (normalizedPage - 1) * size;
  const items = events.slice(startIndex, startIndex + size).map((event) => ({
    ...toEventListItem(event),
    displayRecruitStatus: getMockRecruitDisplayStatus(event, viewer),
  }));

  return {
    items,
    pagination: createPage(normalizedPage, size, events.length),
  };
};

const toDday = (date: string) => {
  const target = new Date(`${date}T00:00:00`);
  const base = new Date(`${today}T00:00:00`);

  return Math.max(0, Math.ceil((target.getTime() - base.getTime()) / 86400000));
};

const formatScheduleText = (event: MockEvent) => {
  const [year, month, day] = event.schedule.date.split('-').map(Number);
  const weekday = new Date(year, month - 1, day).toLocaleDateString('ko-KR', {
    weekday: 'short',
  });
  const formatTime = (time: string) => {
    const [hour, minute] = time.split(':').map(Number);
    const period = hour < 12 ? '오전' : '오후';
    const displayHour = hour % 12 === 0 ? 12 : hour % 12;

    return minute === 0
      ? `${period} ${displayHour}시`
      : `${period} ${displayHour}시 ${minute}분`;
  };

  return `${year}년 ${month}월 ${day}일 (${weekday}) ${formatTime(event.schedule.startTime)} ~ ${formatTime(event.schedule.endTime)}`;
};

const getUpcomingCandidateEvents = () => {
  return mockDb.events
    .filter((event) => !event.deleted)
    .filter((event) => event.schedule.date >= today)
    .filter((event) => event.recruitStatus !== 'RECRUIT_END')
    .sort((left, right) => {
      const dateCompare = left.schedule.date.localeCompare(right.schedule.date);
      if (dateCompare !== 0) return dateCompare;

      return left.schedule.startTime.localeCompare(right.schedule.startTime);
    });
};

const getApprovedCurrentUser = () => {
  const currentUser = getCurrentUser();

  return ['USER', 'COACH', 'ADMIN'].includes(currentUser.role) ? currentUser : null;
};

const isDefined = <T,>(value: T | undefined): value is T => Boolean(value);

const toPartnerItems = (partnerIds: string[]) => {
  return partnerIds
    .map((userId) => mockDb.users.find((user) => user.userId === userId))
    .filter(isDefined)
    .map((user) => ({
      type: user.type,
      name: user.name,
    }));
};

const findMyPartners = (event: MockEvent) => {
  const currentUser = getCurrentUser();
  if (event.organizerId === currentUser.userId) {
    return null;
  }

  if (currentUser.type === 'VI') {
    const matching = mockDb.matchings.find(
      (item) => item.eventId === event.eventId && item.viId === currentUser.userId,
    );
    const partners = matching ? toPartnerItems(matching.guideIds) : [];

    return partners.length > 0 ? partners : null;
  }

  const matching = mockDb.matchings.find(
    (item) =>
      item.eventId === event.eventId &&
      item.guideIds.includes(currentUser.userId),
  );
  const partners = matching ? toPartnerItems([matching.viId]) : [];

  return partners.length > 0 ? partners : null;
};

const addAdditionalQuestions = (
  eventId: number,
  additionalQuestions: AdditionalQuestion[] = [],
) => {
  let nextQuestionId =
    Math.max(0, ...mockDb.additionalQuestions.map((item) => item.questionId)) + 1;
  let nextOptionId =
    Math.max(
      0,
      ...mockDb.additionalQuestions.flatMap((item) =>
        item.options.map((option) => option.optionId),
      ),
    ) + 1;

  mockDb.additionalQuestions = mockDb.additionalQuestions.filter(
    (question) => question.eventId !== eventId,
  );

  additionalQuestions.forEach((question, index) => {
    const questionId = nextQuestionId;
    nextQuestionId += 1;

    mockDb.additionalQuestions.push({
      questionId,
      eventId,
      type: question.type,
      title: question.title,
      displayOrder: index + 1,
      required: false,
      options:
        question.type === 'SELECT'
          ? question.options.map((value) => {
              const optionId = nextOptionId;
              nextOptionId += 1;

              return { optionId, value };
            })
          : [],
    });
  });
};

export const eventHandlers: HttpHandler[] = [
  http.get(apiUrl('/event/summary'), ({ request }) => {
    const publicEvents = getVisibleEvents();
    const totalRunningDistanceKm = publicEvents.reduce(
      (sum, event) => sum + (event.expectedRunningDistanceKm ?? 0),
      0,
    );

    if (!hasAuthorization(request)) {
      return HttpResponse.json({
        publicSummary: {
          year: 2026,
          totalEventCount: publicEvents.length,
          totalRunningDistanceKm,
        },
        mySummary: null,
      });
    }

    const currentUser = getCurrentUser();
    const myForms = mockDb.forms.filter(
      (form) => form.userId === currentUser.userId && form.status === 'APPLIED',
    );
    const myDistance = myForms.reduce((sum, form) => {
      const event = findEvent(form.eventId);

      return sum + (event?.expectedRunningDistanceKm ?? 0);
    }, 0);

    return HttpResponse.json({
      publicSummary: {
        year: 2026,
        totalEventCount: publicEvents.length,
        totalRunningDistanceKm,
      },
      mySummary: {
        totalParticipationCount: myForms.length,
        totalRunningDistanceKm: myDistance,
      },
    });
  }),

  http.get(apiUrl('/event/upcoming'), ({ request }) => {
    const guestItems = getUpcomingCandidateEvents()
      .filter((event) => !event.isPrivate)
      .slice(0, 5)
      .map((event) => ({
        id: event.eventId,
        name: event.name,
        dDay: toDday(event.schedule.date),
        date: event.schedule.date,
      }));

    if (!hasAuthorization(request)) {
      return HttpResponse.json({
        viewerType: 'GUEST',
        items: guestItems,
      });
    }

    const currentUser = getApprovedCurrentUser();
    if (!currentUser) {
      return HttpResponse.json({
        viewerType: 'GUEST',
        items: guestItems,
      });
    }

    const myAppliedEventIds = new Set(
      mockDb.forms
        .filter(
          (form) =>
            form.userId === currentUser.userId && form.status === 'APPLIED',
        )
        .map((form) => form.eventId),
    );

    return HttpResponse.json({
      viewerType: 'MEMBER',
      items: getUpcomingCandidateEvents()
        .filter(
          (event) =>
            myAppliedEventIds.has(event.eventId) ||
            event.organizerId === currentUser.userId,
        )
        .slice(0, 5)
        .map((event) => ({
          id: event.eventId,
          name: event.name,
          dDay: toDday(event.schedule.date),
          place: event.place,
          scheduleText: formatScheduleText(event),
          myPartner: findMyPartners(event),
        })),
    });
  }),

  http.get(apiUrl('/event/all'), ({ request }) => {
    const query: EventListGetRequest = {
      tab: getSearchString(
        request,
        'tab',
        EVENT_LIST_TABS.UPCOMING,
      ) as EventListGetRequest['tab'],
      type: getSearchString(
        request,
        'type',
        EVENT_LIST_TYPE_FILTERS.TOTAL,
      ) as EventListGetRequest['type'],
      recruitStatus: getSearchString(
        request,
        'recruitStatus',
        RECRUIT_STATUS_FILTERS.ALL,
      ) as EventListGetRequest['recruitStatus'],
      page: getSearchNumber(request, 'page', 1),
    };

    return HttpResponse.json(createEventListResponse(filterEventList(query, request), query.page, request));
  }),

  http.get(apiUrl('/event/search'), ({ request }) => {
    const query: EventSearchGetRequest = {
      keyword: getSearchString(request, 'keyword'),
      tab: getSearchString(
        request,
        'tab',
        EVENT_LIST_TABS.UPCOMING,
      ) as EventSearchGetRequest['tab'],
      type: getSearchString(
        request,
        'type',
        EVENT_LIST_TYPE_FILTERS.TOTAL,
      ) as EventSearchGetRequest['type'],
      recruitStatus: getSearchString(
        request,
        'recruitStatus',
        RECRUIT_STATUS_FILTERS.ALL,
      ) as EventSearchGetRequest['recruitStatus'],
      page: getSearchNumber(request, 'page', 1),
    };
    const events = filterEventList(query, request).filter((event) =>
      event.name.toLowerCase().includes(query.keyword.toLowerCase()),
    );

    return HttpResponse.json(createEventListResponse(events, query.page, request));
  }),

  http.post(apiUrl('/event'), async ({ request }) => {
    const unauthorized = requireAuthorization(request);
    if (unauthorized) return unauthorized;

    const body = (await request.json()) as EventCreateRequest;

    if (!body.name) {
      return badRequest('name is required.');
    }

    const user = getCurrentUser();
    if (body.programId != null && !getMockManageablePrograms(user).some((p) => p.id === body.programId)) {
      return apiError(403, '2100', '선택할 수 없는 프로그램이에요.');
    }

    const responseError = programResponseError(
      validateMockProgramResponses(user.userId, body.programId, body.programPolicyResponses),
    );
    if (responseError) return responseError;

    const capacityError = validateMockCapacity(body.capacity);
    if (capacityError) return capacityError;

    const event = createEventFromRequest(body);
    event.programId = body.programId ?? null;

    mockDb.events.push(event);
    registerOrganizerForm(event);
    saveMockProgramResponses(user.userId, body.programPolicyResponses);
    addAdditionalQuestions(event.eventId, body.additionalQuestions);

    return HttpResponse.json({
      eventId: event.eventId,
      isApprove: true,
    });
  }),

  http.get(apiUrl('/event/missing-running-distance'), () => {
    const currentUser = getCurrentUser();

    return HttpResponse.json({
      items: mockDb.events
        .filter(
          (event) =>
            !event.deleted &&
            !event.runningDistanceSkipped &&
            event.organizerId === currentUser.userId &&
            event.recruitStatus === 'RECRUIT_END' &&
            event.expectedRunningDistanceKm === null,
        )
        .map((event) => ({
          eventId: event.eventId,
          name: event.name,
          dateText: event.schedule.dateText,
        })),
    });
  }),

  http.patch<{ eventId: string }>(
    apiUrl('/event/:eventId/running-distance'),
    async ({ params, request }) => {
      const event = findEvent(Number(params.eventId));
      const body = (await request.json()) as EventRunningDistancePatchRequest;

      if (!event) {
        return notFound('Event not found.');
      }

      event.expectedRunningDistanceKm = body.expectedRunningDistanceKm;

      return HttpResponse.json({
        eventId: event.eventId,
        expectedRunningDistanceKm: event.expectedRunningDistanceKm,
      });
    },
  ),

  http.patch<{ eventId: string }>(
    apiUrl('/event/:eventId/running-distance/skip'),
    ({ params }) => {
      const event = findEvent(Number(params.eventId));

      if (!event) {
        return notFound('Event not found.');
      }

      event.runningDistanceSkipped = true;

      return HttpResponse.json({
        eventId: event.eventId,
        isSkipped: event.runningDistanceSkipped,
      });
    },
  ),

  http.patch<{ eventId: string }>(
    apiUrl('/event/close/:eventId'),
    ({ params, request }) => {
      const event = findEvent(Number(params.eventId));

      if (!event) {
        return notFound('Event not found.');
      }

      const unauthorized = requireAuthorization(request);
      if (unauthorized) return unauthorized;
      if (!getMockPermissions(event).canCloseRecruitment) {
        return apiError(403, '2100', '모집 마감 권한이 없어요.');
      }

      event.recruitStatus = 'RECRUIT_CLOSE';

      return new HttpResponse('', { status: 200 });
    },
  ),

  http.patch<{ eventId: string }>(
    apiUrl('/event/:eventId/organizer/group'),
    async ({ params, request }) => {
      const event = findEvent(Number(params.eventId));

      if (!event) {
        return apiError(404, '2300', '해당 이벤트가 존재하지 않습니다.');
      }

      const currentUser = getCurrentUser();

      if (event.organizerId !== currentUser.userId) {
        return apiError(403, '2100', '해당 이벤트 생성자가 아닙니다.');
      }

      const errorMessages = getOrganizerGroupErrorMessages(event);

      if (
        event.recruitStatus !== 'RECRUIT_OPEN' &&
        event.recruitStatus !== 'RECRUIT_UPCOMING'
      ) {
        return apiError(400, '2212', errorMessages.recruitClosed);
      }

      const body = (await request.json()) as Partial<EventOrganizerGroupPatchRequest>;

      if (
        typeof body.group !== 'string' ||
        !isSelectableEventGroup(event, body.group)
      ) {
        return apiError(400, '2213', errorMessages.invalidGroup, [
          { field: 'group', message: errorMessages.invalidGroup },
        ]);
      }

      const organizerForm = mockDb.forms.find(
        (form) =>
          form.eventId === event.eventId &&
          form.userId === currentUser.userId &&
          form.status === 'APPLIED',
      );

      if (!organizerForm) {
        return apiError(
          409,
          '2303',
          '참가 정보가 없어 바꿀 수 없어요. 운영진에게 문의해 주세요.',
        );
      }

      organizerForm.group = body.group;

      return HttpResponse.json({
        eventId: event.eventId,
        group: organizerForm.group,
      });
    },
  ),

  http.get<{ eventId: string }>(apiUrl('/event/:eventId'), ({ params, request }) => {
    const event = findEvent(Number(params.eventId));

    if (!event) {
      return notFound('Event not found.');
    }

    const detail = toEventDetail(event);
    const program = findMockProgram(event.programId);
    const permissions = getMockPermissions(event);
    const isAuthenticated = hasAuthorization(request);

    return HttpResponse.json({
      ...detail,
      displayRecruitStatus: getMockRecruitDisplayStatus(event, isAuthenticated ? getCurrentUser() : undefined),
      ...(isAuthenticated && permissions.canEdit ? {
        capacity: getMockCapacity(event),
        applicantCounts: getParticipantSummary(getAppliedForms(event.eventId)),
      } : {}),
      kakaoShareImageUrl: program?.imageUrl ?? null,
      viewer: isAuthenticated && detail.viewer ? {
        ...detail.viewer,
        permissions,
        isProgramManager: program?.managerIds.some((id) => id === getCurrentUser().userId) ?? false,
        program: permissions.canEdit && program
          ? { id: program.id, name: program.name, status: program.status }
          : null,
      } : null,
    });
  }),

  http.patch<{ eventId: string }>(
    apiUrl('/event/:eventId'),
    async ({ params, request }) => {
      const event = findEvent(Number(params.eventId));
      const body = (await request.json()) as EventUpdateRequest;

      if (!event) {
        return notFound('Event not found.');
      }

      const unauthorized = requireAuthorization(request);
      if (unauthorized) return unauthorized;

      const permissions = getMockPermissions(event);
      if (!permissions.canEdit) return apiError(403, '2100', '모임 수정 권한이 없어요.');

      const capacityError = validateMockCapacity(body.capacity, getParticipantSummary(getAppliedForms(event.eventId)));
      if (capacityError) return capacityError;

      if (body.programChange) {
        const { expectedProgramId, targetProgramId, programPolicyResponses } = body.programChange;
        const user = getCurrentUser();
        if (!permissions.canChangeProgram ||
            (targetProgramId !== null && !getMockManageablePrograms(user).some((p) => p.id === targetProgramId))) {
          return apiError(403, '2100', '프로그램을 변경할 수 없어요.');
        }
        if ((event.programId ?? null) !== expectedProgramId) {
          return apiError(409, '2215', '모임의 프로그램이 변경됐어요.');
        }
        const responseError = programResponseError(
          validateMockProgramResponses(user.userId, targetProgramId, programPolicyResponses),
        );
        if (responseError) return responseError;

        event.programId = targetProgramId;
        saveMockProgramResponses(user.userId, programPolicyResponses);
      }

      updateEventFromRequest(event, body);

      return HttpResponse.json({
        eventId: event.eventId,
        isApprove: true,
      });
    },
  ),

  http.delete<{ eventId: string }>(apiUrl('/event/:eventId'), ({ params, request }) => {
    const event = findEvent(Number(params.eventId));

    if (!event) {
      return notFound('Event not found.');
    }

    const unauthorized = requireAuthorization(request);
    if (unauthorized) return unauthorized;
    if (!getMockPermissions(event).canDelete) return apiError(403, '2100', '모임 삭제 권한이 없어요.');

    event.deleted = true;

    return new HttpResponse(null, { status: 204 });
  }),
];
