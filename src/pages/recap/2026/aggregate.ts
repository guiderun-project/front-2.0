export type Meeting = {
  id: string;
  start: string; // ISO instant with offset or a Seoul calendar date
  type: 'training' | 'race';
  name: string;
};
export type Match = { id: string; name: string; firstParticipation: string };
export type Attendance = Meeting & {
  status: 'attended' | 'absent' | 'cancelled';
  partners: Match[];
};
export type RecapSource = {
  member: { id: string; name: string } | null;
  // Includes past attendance for first participation and partner history.
  history: Attendance[];
  meetings: Meeting[];
  totals: {
    participantCount: number;
    newParticipantCount: number;
    totalMatchingCount: number;
    uniquePairCount: number;
  };
};

const inSeoul = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export const localDate = (start: string) => inSeoul.format(new Date(start));
const inYear = (event: Meeting) => localDate(event.start).startsWith('2026-');
const byDate = (a: Meeting, b: Meeting) =>
  Date.parse(a.start) - Date.parse(b.start) || a.id.localeCompare(b.id);
function unique<T extends Meeting>(events: T[]) {
  return [...new Map(events.map((event) => [event.id, event])).values()].sort(
    byDate,
  );
}
export const season = (month: number) =>
  ['겨울', '봄', '여름', '가을', '겨울'][Math.floor(month / 3)];
export const weekday = (date: string) => new Date(date).getUTCDay();
export function longestStreak(dates: string[]) {
  // Monday 1970-01-05 as week zero. Inputs are local civil dates.
  const weeks = new Set(
    dates.map((date) => Math.floor((Date.parse(date) / 86400000 - 4) / 7)),
  );
  let last = -Infinity,
    streak = 0,
    best = 0;
  for (const week of [...weeks].sort((a, b) => a - b)) {
    streak = week === last + 1 ? streak + 1 : 1;
    best = Math.max(best, streak);
    last = week;
  }
  return best;
}

export function aggregate({ member, history, meetings, totals }: RecapSource) {
  const events = unique(meetings.filter(inYear));
  const raceCount = events.filter((event) => event.type === 'race').length;
  const global = {
    ...totals,
    eventCount: events.length,
    trainingCount: events.length - raceCount,
    raceCount,
    eventDates: events.map((e) => localDate(e.start)),
  };
  // A multi-guide event can arrive as one attendance row per matched guide.
  const attendance = new Map<string, Attendance>();
  for (const run of history) {
    if (run.status !== 'attended' || localDate(run.start) >= '2027-01-01')
      continue;
    const previous = attendance.get(run.id);
    attendance.set(
      run.id,
      previous
        ? { ...run, partners: [...previous.partners, ...run.partners] }
        : run,
    );
  }
  const valid = [...attendance.values()].sort(byDate);
  const runs = valid.filter(inYear);
  if (!member || !runs.length) return { global, user: null, guest: !member };
  const past = valid.filter((event) => !inYear(event));
  const previous = new Set(
    past.flatMap((event) => event.partners.map((p) => p.id)),
  );
  const lastYear = new Set(
    past
      .filter((event) => localDate(event.start).startsWith('2025-'))
      .flatMap((event) => event.partners.map((p) => p.id)),
  );
  const matches = new Map<string, { person: Match; runs: Meeting[] }>();
  for (const run of runs) {
    for (const person of new Map(run.partners.map((p) => [p.id, p])).values()) {
      if (person.id === member.id) continue;
      const record = matches.get(person.id) ?? { person, runs: [] };
      record.runs.push(run);
      matches.set(person.id, record);
    }
  }
  const partners = [...matches.values()]
    .map(({ person, runs: shared }) => {
      const firstMatchedAt = localDate(shared[0].start);
      const firstTraining = shared.find((event) => event.type === 'training');
      return {
        id: person.id,
        name: person.name,
        matchCount: shared.length,
        firstMatchedAt,
        lastMatchedAt: localDate(shared[shared.length - 1].start),
        firstRun: localDate(person.firstParticipation) === firstMatchedAt,
        trainedThenRaced:
          !!firstTraining &&
          shared.some(
            (event) =>
              event.type === 'race' &&
              Date.parse(event.start) > Date.parse(firstTraining.start),
          ),
      };
    })
    .sort(
      (a, b) =>
        b.matchCount - a.matchCount ||
        a.firstMatchedAt.localeCompare(b.firstMatchedAt) ||
        a.id.localeCompare(b.id),
    );
  const firstParticipationDate = localDate(valid[0].start);
  const participationDates = runs.map((run) => localDate(run.start));
  const months = Array.from({ length: 12 }, (_, i) =>
    participationDates.filter((date) => Number(date.slice(5, 7)) === i + 1),
  );
  const trainingCount = runs.filter((run) => run.type === 'training').length;
  return {
    global,
    guest: false,
    user: {
      ...member,
      firstParticipationDate,
      activityYears: 2027 - Number(firstParticipationDate.slice(0, 4)),
      participationCount: runs.length,
      trainingCount,
      raceCount: runs.length - trainingCount,
      uniquePartnerCount: partners.length,
      newPartnerCount: partners.filter((p) => !previous.has(p.id)).length,
      newMemberPartnerCount: partners.filter((p) => p.firstRun).length,
      returningPartnerCount: partners.filter((p) => lastYear.has(p.id)).length,
      rematchedPartnerCount: partners.filter((p) => p.matchCount >= 2).length,
      mostMatchedPartnerCount: partners[0]?.matchCount ?? 0,
      trainingToRacePartnerCount: partners.filter((p) => p.trainedThenRaced)
        .length,
      maxConsecutiveWeeks: longestStreak(participationDates),
      saturdayParticipationCount: participationDates.filter(
        (date) => weekday(date) === 6,
      ).length,
      participationDates,
      participationSeasons: [
        ...new Set(
          participationDates.map((date) => season(Number(date.slice(5, 7)))),
        ),
      ],
      partners,
      months,
      peakMonth:
        months.reduce(
          (peak, month, index) =>
            month.length > months[peak].length ? index : peak,
          0,
        ) + 1,
      firstRun: { name: runs[0].name, start: runs[0].start },
    },
  };
}
export type Recap = ReturnType<typeof aggregate>;
export type RecapUser = NonNullable<Recap['user']>;
