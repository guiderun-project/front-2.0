import type {
  EventType,
  RecapMemberResponse,
  RecapSummaryResponse,
  UserType,
} from '@/api/types';
import { mockDb, type MockUser } from '@/mocks/fixtures';

export const MOCK_RECAP_FIRST_YEAR = 2026;

const HISTORY_START_DATE = '2024-08-01';
const TYPE_PARTICIPANT_COUNT: Record<UserType, number> = { VI: 73, GUIDE: 201 };
const DAY_MS = 86_400_000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

type MockRecapEvent = {
  eventId: number;
  date: string;
  startTime: string;
  type: EventType;
  nonOrganizerAttendeeCount: number;
};

const toKstIso = (time: number) => new Date(time + KST_OFFSET_MS).toISOString();

const getSchedule = (weekday: number, dayOfMonth: number) => {
  if (weekday === 0 && dayOfMonth >= 15 && dayOfMonth <= 21) {
    return { startTime: '08:00', type: 'COMPETITION' as const };
  }
  if (weekday === 3) return { startTime: '19:30', type: 'TRAINING' as const };
  if (weekday === 6) return { startTime: '09:00', type: 'TRAINING' as const };

  return null;
};

const buildEvents = (year: number, today: string): MockRecapEvent[] => {
  const nextYearStart = `${year + 1}-01-01`;
  const endDate = today < nextYearStart ? today : nextYearStart;
  const events: MockRecapEvent[] = [];

  for (
    let time = Date.parse(HISTORY_START_DATE);
    new Date(time).toISOString().slice(0, 10) < endDate;
    time += DAY_MS
  ) {
    const day = new Date(time);
    const schedule = getSchedule(day.getUTCDay(), day.getUTCDate());

    if (schedule) {
      const eventId = 45 + events.length;

      events.push({
        eventId,
        date: day.toISOString().slice(0, 10),
        ...schedule,
        nonOrganizerAttendeeCount: eventId % 9 === 0 ? 0 : 8 + (eventId % 17),
      });
    }
  }

  return events;
};

const getMockRecapEvents = (year: number) => {
  const now = toKstIso(Date.now());

  return {
    asOf: now.slice(0, 19),
    events: buildEvents(year, now.slice(0, 10)),
  };
};

export const getMockRecapSummary = (year: number): RecapSummaryResponse => {
  const { asOf, events } = getMockRecapEvents(year);

  return {
    year,
    asOf,
    events: events
      .filter((event) => event.date.startsWith(`${year}-`))
      .map(({ date, type, nonOrganizerAttendeeCount }) => ({
        date,
        type,
        nonOrganizerAttendeeCount,
      })),
    participantCount: 274,
    matchingCount: 1365,
    matchedRunnerCount: 262,
    memberCount: 810,
    joinedThisYearCount: 298,
  };
};

export const getMockRecapMember = (
  user: MockUser,
  year: number,
): RecapMemberResponse => {
  const { asOf, events } = getMockRecapEvents(year);
  const seed = mockDb.users.indexOf(user);
  const rookieDebutDate = `${year}-07-01`;
  const debutDate = user.firstParticipation ? rookieDebutDate : HISTORY_START_DATE;
  const attended = events.filter(
    (event) =>
      event.date >= debutDate &&
      event.nonOrganizerAttendeeCount > 0 &&
      (event.eventId + seed) % 3 === 0,
  );
  const candidates = mockDb.users.filter((candidate) => candidate.type !== user.type);
  const partners = new Map<string, RecapMemberResponse['partners'][number]>();

  attended.forEach((event, index) => {
    const eligible = candidates.filter(
      (candidate) => !candidate.firstParticipation || event.date >= rookieDebutDate,
    );

    if (index % 2 === 1 || eligible.length === 0) {
      return;
    }

    const partner = eligible[(index / 2 + seed) % eligible.length];
    const record = partners.get(partner.userId) ?? {
      partnerId: partner.userId,
      name: partner.role === 'WITHDRAWAL' ? null : partner.name,
      events: [],
    };

    record.events.push({
      eventId: event.eventId,
      date: event.date,
      type: event.type,
      isPartnerFirstRun: partner.firstParticipation && record.events.length === 0,
    });
    partners.set(partner.userId, record);
  });

  const yearCount = attended.filter((event) => event.date.startsWith(`${year}-`)).length;
  const typeParticipantCount = TYPE_PARTICIPANT_COUNT[user.type];

  return {
    year,
    asOf,
    name: user.name,
    type: user.type,
    joinedAt: user.firstParticipation ? `${year}-06-15` : HISTORY_START_DATE,
    isHistoryUnknown: false,
    attendanceRank:
      yearCount === 0
        ? null
        : Math.max(1, Math.round(typeParticipantCount * 0.5 ** (yearCount / 12))),
    typeParticipantCount,
    attendances: attended.map(({ eventId, date, startTime, type }) => ({
      eventId,
      date,
      startTime,
      type,
      isOrganizer: (eventId + seed) % 11 === 0,
    })),
    partners: [...partners.values()],
  };
};
