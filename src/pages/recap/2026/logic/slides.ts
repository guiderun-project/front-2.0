import { ROLE_LABEL } from '../config/cards';
import type { CardId, CardStat, RecapGlobalStats, Slide, SlideArt } from '../types';
import { SEASON_LABEL, formatDateKo, formatFullDateKo, getMonth, getSeasonOfMonth } from './dates';
import type { Picks } from './select';
import { RECAP_YEAR, type Stats } from './stats';

const num = (value: number) => value.toLocaleString('ko-KR');
const stat = (label: string, value: string): CardStat => ({ label, value });
const ALL_MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

const togetherSlide = (s: Stats, g: RecapGlobalStats, card: CardId): Slide => {
  const { name, role, lastYearCount, firstDate } = s.member;
  const firstMonth = getMonth(firstDate ?? '2026-01-01');
  const second: Partial<Record<CardId, string>> = {
    A00: `${name}님은 ${ROLE_LABEL[role]} 기준 참여 1위예요.`,
    A01: `${name}님은 ${ROLE_LABEL[role]} 기준 참여 상위 10%예요.`,
    A04: `${name}님은 올해 첫 대회를 달렸어요.`,
    A08: `${name}님은 저녁 모임에서 함께 달렸어요.`,
    A09: `${name}님은 첫 모임 ${s.secondGap}일 뒤에 다시 달렸어요.`,
    A07: `${name}님의 첫 모임은 ${firstMonth}월이었어요.`,
    A10: `${name}님은 지난해 ${lastYearCount}회에 이어 올해도 함께 달렸어요.`,
  };
  return {
    id: 'together',
    title: '얼마나\n달렸을까요?',
    intro: `2026년, 가이드런에서는 총 ${g.eventCount}회의 모임이 열렸어요. ${second[card] ?? `그중 ${name}님은 ${s.a}회 함께 달렸어요.`}`,
    heading: `${name}님이 2026년에 달린 횟수`,
    art: 'pair',
    number: { value: s.a, suffix: '회' },
    bottom: [stat('훈련', `${s.t}회`), stat('대회', `${s.r}회`)],
    bottomStyle: 'pair',
  };
};

const seasonSlide = (s: Stats, card: CardId): Slide => {
  const { name } = s.member;
  const tops = s.topSeasons;
  const month = s.peakMonths[0] ?? 1;

  let intro: string;
  let highlight: number[] = ALL_MONTHS.filter((m) => tops.includes(getSeasonOfMonth(m)));
  let art: SlideArt = 'calendar';
  if (s.a === 1) {
    intro = `${name}님은 ${month}월에 함께 달렸어요.`;
    highlight = [month];
    art = getSeasonOfMonth(month);
  } else if (tops.length === 1) {
    intro = `${name}님은 ${SEASON_LABEL[tops[0]]}에 가장 많이 달렸어요.`;
    art = tops[0];
  } else if (tops.length === 2) {
    const first = SEASON_LABEL[tops[0]];
    // 받침이 있으면 '과', 없으면 '와'
    const joint = (first.charCodeAt(first.length - 1) - 0xac00) % 28 ? '과' : '와';
    intro = `${name}님은 ${first}${joint} ${SEASON_LABEL[tops[1]]}에 가장 많이 달렸어요.`;
  } else {
    intro = `${name}님은 ${s.sc}개 계절에 고르게 달렸어요.`;
    highlight = [];
  }

  const monthList = s.peakMonths.join('·');
  const row1 =
    s.a === 1
      ? stat('함께 달린 달', `${month}월`)
      : s.peak === 1 && s.h >= 2
        ? stat('함께 달린 달', `${s.h}개월`)
        : stat(
            '내가 가장 많이 참여한 달',
            s.peakMonths.length === 1
              ? `${month}월 · ${s.peak}회`
              : s.peakMonths.length <= 3
                ? `${monthList}월 · 각 ${s.peak}회`
                : `${s.peakMonths.length}개 달 · 각 ${s.peak}회`,
          );

  const streak =
    s.w >= 2 && s.streak
      ? stat(
          '가장 길게 이어진 참여',
          `${s.streak.from === s.streak.to ? `${s.streak.from}월` : `${s.streak.from}~${s.streak.to}월`} · ${s.w}주 연속`,
        )
      : null;
  const top = tops[0] ?? 'spring';
  const evidence: Partial<Record<CardId, CardStat>> = {
    B02: stat('가장 자주 달린 요일', `${s.weekday.label} (${s.weekday.count}회)`),
    B03: stat('함께 달린 계절', '4계절'),
    B04: stat('가장 많이 달린 계절', `${SEASON_LABEL[top]} (${s.seasons[top]}회, ${Math.round((s.seasons[top] / Math.max(1, s.a)) * 100)}%)`),
    B05: stat('함께 달린 달', `${s.h}개월`),
  };
  const own = evidence[card];
  const row2 = own && own.label !== row1.label ? own : streak;

  return {
    id: 'season',
    title: '언제 가장 많이\n달렸을까요?',
    intro,
    heading: `${name}님의 월별 참여 횟수`,
    art,
    chart: { values: s.months, highlight, caption: '월별 참여 횟수', unit: '회' },
    bottom: row2 ? [row1, row2] : [row1],
    bottomStyle: 'list',
  };
};

/** 올해 가장 많이 만난 파트너의 이름. 파트너 실명은 본인만 보는 장표에만 쓴다. */
const topPartnerName = (s: Stats): string => {
  const names = s.leaders.flatMap((partner) => (partner.name ? [`${partner.name}님`] : []));
  if (names.length === 0) return '이름을 알 수 없는 파트너';
  if (s.leaders.length === 1) return names[0];
  if (s.leaders.length === 2 && names.length === 2) return names.join(', ');
  return `${names[0]} 외 ${s.leaders.length - 1}명`;
};

/** 파트너 실명은 본인만 보는 D03·D04 장표에만 쓴다. */
const leaderSentence = (s: Stats): string | null => {
  const [first, second] = s.leaders;
  if (!first) return null;
  if (s.p === 1) {
    if (!first.name) return `한 파트너와 ${s.c}회 함께 달렸어요.`;
    return s.c === 1 ? `올해의 파트너는 ${first.name}님이에요.` : `올해의 파트너는 ${first.name}님, ${s.c}회 함께했어요.`;
  }
  if (s.c < 2) return null;
  if (s.leaders.length >= 3) return `파트너 ${s.leaders.length}명과 각각 ${s.c}회씩 함께했어요.`;
  if (s.leaders.length === 2) {
    return first.name && second.name
      ? `${first.name}님, ${second.name}님과 각각 ${s.c}회씩 함께했어요.`
      : `파트너 2명과 각각 ${s.c}회씩 함께했어요.`;
  }
  return first.name ? `가장 많이 함께한 파트너는 ${first.name}님, ${s.c}회예요.` : `한 파트너와 ${s.c}회 함께 달렸어요.`;
};

const duoSentence = (s: Stats): string => {
  const duo = s.duo;
  if (!duo?.name) return `한 파트너와 ${(duo?.training ?? 0) + (duo?.race ?? 0)}회 함께 달렸어요.`;
  return `${duo.name}님과 훈련 ${duo.training}회, 대회 ${duo.race}회를 함께했어요.`;
};

const connectionsSlide = (s: Stats, g: RecapGlobalStats, { d03, d04 }: Picks): Slide => {
  const { name } = s.member;
  const base = { id: 'connections', title: '올해는 누구와\n달렸을까요?', art: 'link', bottomStyle: 'pair' } as const;

  if (s.p === 0 || s.p === null) {
    return {
      ...base,
      intro: `올해 GrP에서는 ${num(g.matchedRunnerCount)}명의 러너가 함께 매칭됐어요.`,
      heading: 'GrP 전체 기록',
      number: { value: g.matchingCount, suffix: '회' },
      note: '올해 서로의 파트너가 된 횟수예요.',
      bottom: [s.p === 0 ? stat('올해 모임 참여', `${s.a}회`) : stat('가이드런을 만난 지', `${num(s.sday)}일째`)],
    };
  }

  const second =
    d04 === 'C02' || d04 === 'C05'
      ? null
      : d03 === 'C01'
        ? `그중 ${s.f}명은 GrP에서 첫 달리기였어요.`
        : d03 === 'C02'
          ? duoSentence(s)
          : null;

  return {
    ...base,
    intro: [`올해 ${num(g.matchedRunnerCount)}명의 러너가 ${num(g.matchingCount)}회 매칭됐어요.`, second].filter(Boolean).join(' '),
    heading: `${name}님과 함께 달린 파트너`,
    number: { value: s.p, suffix: '명' },
    bottom: [
      // 왼쪽 칸은 0이 아닌 것 하나만: 처음 만난 → 두 번 이상 만난
      ...(s.n > 0 ? [stat('올해 처음 만난', `${s.n}명`)] : s.q > 0 ? [stat('두 번 이상 만난', `${s.q}명`)] : []),
      stat('올해 가장 많이 만난 파트너', topPartnerName(s)),
    ],
  };
};

const tenureSlide = (s: Stats, card: CardId): Slide => {
  const { name, firstDate, activeYears, partners } = s.member;
  const first = firstDate ?? '2026-01-01';

  if (card === 'E01' || card === 'E02') {
    const startYear = Math.max(RECAP_YEAR - 5, Number(first.slice(0, 4)));
    const timeline =
      card === 'E01'
        ? Array.from({ length: RECAP_YEAR - startYear + 1 }, (_, i) => ({
            label: String(startYear + i),
            filled: activeYears.includes(startYear + i),
          }))
        : ALL_MONTHS.slice(getMonth(first) - 1).map((month) => ({ label: String(month), filled: s.months[month - 1] > 0 }));
    return {
      id: 'tenure',
      title: '가이드런과 함께한\n날을 세어봤어요',
      intro:
        card === 'E01'
          ? `${name}님의 첫 모임은 ${formatFullDateKo(first)}이었어요. 올해로 ${s.y}년째예요.`
          : `${name}님의 첫 모임은 ${formatDateKo(first)}이었어요. 올해 ${s.a}회 함께 달렸어요.`,
      heading: `${name}님이 가이드런과 함께한 시간`,
      art: 'clock',
      number: { value: s.fday, suffix: '일째' },
      timeline,
      bottom: [],
      bottomStyle: 'pair',
    };
  }

  const relation = { id: 'tenure', art: 'link', bottomStyle: 'pair' } as const;

  if (card === 'C02') {
    const duo = partners && s.duo;
    const training = duo?.training ?? 0;
    const race = duo?.race ?? 0;
    return {
      ...relation,
      title: '특별한 인연',
      intro: duo?.name ? `${duo.name}님과 올해 훈련과 대회를 함께했어요.` : '한 파트너와 올해 훈련과 대회를 함께했어요.',
      heading: '같은 파트너와 함께 달린 횟수',
      number: { value: training + race, suffix: '회' },
      bottom: [stat('훈련', `${training}회`), stat('대회', `${race}회`)],
    };
  }
  if (card === 'C01') {
    return {
      ...relation,
      title: '누군가의 첫 달리기',
      intro: '올해 처음 가이드런에 온 러너들이 있어요.',
      heading: `${name}님과 첫 가이드런을 함께한 러너`,
      number: { value: s.f, suffix: '명' },
      bottom: [stat('전체 파트너', `${s.p}명`)],
    };
  }
  return {
    ...relation,
    title: '특별한 인연',
    intro: leaderSentence(s) ?? '',
    heading: '한 파트너와 가장 많이 함께 달린 횟수',
    number: { value: s.c, suffix: '회' },
    bottom: s.q > 0 ? [stat('두 번 이상 함께한 파트너', `${s.q}명`)] : [],
  };
};

export const participantSlides = (s: Stats, g: RecapGlobalStats, picks: Picks): Slide[] => [
  togetherSlide(s, g, picks.d01),
  seasonSlide(s, picks.d02),
  connectionsSlide(s, g, picks),
  ...(picks.d04 ? [tenureSlide(s, picks.d04)] : []),
];

/** Z01. 개인 기록이 없는 사람에게 보여주는 올해의 전체 기록 */
export const communitySlide = (g: RecapGlobalStats): Slide => {
  const max = Math.max(...g.monthlyMeetings);
  return {
    id: 'community',
    title: '올해의 가이드런 돌아보기',
    intro: `올해 가이드런에서는 ${num(g.matchingCount)}회 매칭되어 함께 달렸어요.`,
    heading: 'GrP 전체 기록',
    art: 'calendar',
    chart: {
      values: g.monthlyMeetings,
      highlight: ALL_MONTHS.filter((month) => g.monthlyMeetings[month - 1] === max),
      caption: '월별 모임 수',
      unit: '회',
    },
    bottom: [stat('올해 열린 모임', `${g.eventCount}회`), stat('올해 함께 달린 러너', `${num(g.participantCount)}명`)],
    bottomStyle: 'list',
  };
};

/** Z02. 과거 참여 → 올해 가입 → 이전 가입(이력 불명 포함) */
export const mineSlide = (s: Stats, g: RecapGlobalStats): Slide => {
  const { name, firstDate, joinedAt, lifetimeCount, lifetimePartners } = s.member;
  const yearMonth = (date: string) => `${date.slice(0, 4)}년 ${getMonth(date)}월`;
  const base = { id: 'mine', art: 'clock', bottomStyle: 'pair' } as const;

  if (lifetimeCount !== null && lifetimeCount > 0) {
    return {
      ...base,
      title: '우리가 함께한 기록',
      intro: firstDate ? `${yearMonth(firstDate)}, 가이드런에서 처음 함께 달렸어요.` : '가이드런에서 함께 달린 기록이 있어요.',
      heading: `지금까지 ${name}님이 함께 달린 횟수`,
      number: { value: lifetimeCount, suffix: '회' },
      bottom: [
        ...(lifetimePartners > 0 ? [stat('함께한 파트너', `${lifetimePartners}명`)] : []),
        stat('만난 지', `${num(s.sday)}일째`),
      ],
    };
  }

  const newcomer = lifetimeCount === 0 && s.joinedThisYear;
  return {
    ...base,
    title: newcomer ? '가이드런을 만난 해' : '가이드런과 함께한\n날을 세어봤어요',
    intro: newcomer
      ? `올해 ${formatDateKo(joinedAt)}, 가이드런을 만났어요.`
      : `${yearMonth(joinedAt)}, 가이드런과 인연을 맺었어요.`,
    heading: `${name}님이 가이드런과 함께한 시간`,
    number: { value: s.sday, suffix: '일째' },
    bottom: [
      newcomer
        ? stat('올해 가입한 회원', `${num(g.joinedThisYearCount)}명`)
        : stat('함께하는 회원', `${num(g.memberCount)}명`),
    ],
  };
};
