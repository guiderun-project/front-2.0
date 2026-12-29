import type { EventType, UserType } from './common';

export type RecapImageResponse = { key: string };

export type RecapPath = {
  year: number;
};

export type RecapSummaryResponse = {
  year: number;
  asOf: string;
  events: Array<{
    date: string;
    type: EventType;
    nonOrganizerAttendeeCount: number;
  }>;
  participantCount: number;
  matchingCount: number;
  matchedRunnerCount: number;
  memberCount: number;
  joinedThisYearCount: number;
};

export type RecapMemberResponse = {
  year: number;
  asOf: string;
  name: string;
  type: UserType;
  joinedAt: string;
  isHistoryUnknown: boolean;
  attendanceRank: number | null;
  typeParticipantCount: number;
  attendances: Array<{
    eventId: number;
    date: string;
    startTime: string;
    type: EventType;
    isOrganizer: boolean;
  }>;
  partners: Array<{
    partnerId: string;
    name: string | null;
    events: Array<{
      eventId: number;
      date: string;
      type: EventType;
      isPartnerFirstRun: boolean;
    }>;
  }>;
};
