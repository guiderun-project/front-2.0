import type { EventType, RecapMemberResponse, RecapSummaryResponse } from '@/api/types';

import { getMonth } from '../logic/dates';
import { RECAP_YEAR } from '../logic/stats';
import type { Member, Partner, RecapGlobalStats } from '../types';

const YEAR_START = `${RECAP_YEAR}-01-01`;
const YEAR_PREFIX = `${RECAP_YEAR}-`;
const LAST_YEAR_PREFIX = `${RECAP_YEAR - 1}-`;
const EVENING_START_TIME = '17:00';

const isRace = (type: EventType) => type === 'COMPETITION';
const isInRecapYear = (date: string) => date.startsWith(YEAR_PREFIX);

const toPartner = ({ partnerId, name, events }: RecapMemberResponse['partners'][number]): Partner[] => {
  const yearEvents = events.filter(({ date }) => isInRecapYear(date));
  if (yearEvents.length === 0) return [];

  const race = yearEvents.filter(({ type }) => isRace(type)).length;
  return [
    {
      id: partnerId,
      name,
      training: yearEvents.length - race,
      race,
      newThisYear: !events.some(({ date }) => date < YEAR_START),
      firstRunWithMe: yearEvents.some(({ isPartnerFirstRun }) => isPartnerFirstRun),
    },
  ];
};

export const toMember = (record: RecapMemberResponse): Member => {
  const { attendances, isHistoryUnknown } = record;
  const firstRace = attendances.find(({ type }) => isRace(type));

  return {
    name: record.name,
    role: record.type === 'VI' ? 'vi' : 'guide',
    joinedAt: record.joinedAt,
    firstDate: isHistoryUnknown ? null : (attendances[0]?.date ?? null),
    firstRaceDate: isHistoryUnknown ? null : (firstRace?.date ?? null),
    activeYears: [...new Set(attendances.map(({ date }) => Number(date.slice(0, 4))))],
    lastYearCount: attendances.filter(({ date }) => date.startsWith(LAST_YEAR_PREFIX)).length,
    lifetimeCount: isHistoryUnknown && attendances.length === 0 ? null : attendances.length,
    lifetimePartners: record.partners.length,
    attendance: attendances
      .filter(({ date }) => isInRecapYear(date))
      .map(({ date, startTime, type }) => ({
        date,
        kind: isRace(type) ? 'race' : 'training',
        evening: startTime >= EVENING_START_TIME,
      })),
    partners: record.partners.flatMap(toPartner),
    attendanceRank: record.attendanceRank,
    typeParticipantCount: record.typeParticipantCount,
  };
};

export const toGlobalStats = (summary: RecapSummaryResponse, hasRecruitingEvent: boolean): RecapGlobalStats => {
  const heldEvents = summary.events.filter(({ nonOrganizerAttendeeCount }) => nonOrganizerAttendeeCount >= 1);

  return {
    eventCount: heldEvents.length,
    monthlyMeetings: Array.from(
      { length: 12 },
      (_, index) => heldEvents.filter(({ date }) => getMonth(date) === index + 1).length,
    ),
    matchedRunnerCount: summary.matchedRunnerCount,
    matchingCount: summary.matchingCount,
    participantCount: summary.participantCount,
    joinedThisYearCount: summary.joinedThisYearCount,
    memberCount: summary.memberCount,
    hasRecruitingEvent,
    cardRates: { vi: {}, guide: {} },
  };
};
