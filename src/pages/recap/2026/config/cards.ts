import { SEASON_LABEL, getMonth } from '../logic/dates';
import type { Stats } from '../logic/stats';
import { THRESHOLDS } from './thresholds';
import type { CardId, CardStat, RecapGlobalStats, RunnerCard, Season } from '../types';

export const ROLE_LABEL = { vi: '시각장애 러너', guide: '가이드 러너' } as const;

const SEASON_TITLE: Record<Season, string> = {
  spring: '봄바람\n메이커',
  summer: '한여름의\n열정',
  autumn: '가을 타는\n러너',
  winter: '한파\n브레이커',
};

const num = (value: number) => value.toLocaleString('ko-KR');
const stat = (label: string, value: string): CardStat => ({ label, value });

/** ‘함께 달린 달’은 한 달이면 월을, 여러 달이면 개월 수를 쓴다. */
export const monthsStat = (s: Stats): CardStat =>
  stat('함께 달린 달', s.h === 1 ? `${s.months.findIndex((count) => count > 0) + 1}월` : `${s.h}개월`);

const total = (s: Stats) => stat('올해 모임 참여', `${s.a}회`);
/** 큰 숫자와 같은 횟수를 하단에 되풀이하지 않는다. */
const totalUnless = (s: Stats, count: number) => (s.a === count ? monthsStat(s) : total(s));

type Spec = {
  title: string | ((s: Stats) => string);
  reason: string | ((s: Stats) => string);
  main: (s: Stats, g: RecapGlobalStats) => CardStat;
  sub: (s: Stats, g: RecapGlobalStats) => CardStat | null;
};

const topSeason = (s: Stats): Season => s.topSeasons[0] ?? 'spring';

/** 기획서 4장의 카드 문장 31종. 1줄 권장, 최대 2줄. 문구는 이 표에서만 고친다. */
export const CARD_SPECS: Record<CardId, Spec> = {
  A00: { title: '올해의\n러너', reason: (s) => `${ROLE_LABEL[s.member.role]} 기준 참여 1위예요.`, main: (s) => stat('올해 모임 참여', `${s.a}회`), sub: () => stat('참여 순위', '1위') },
  A01: { title: 'GrP\n올스타', reason: (s) => `${ROLE_LABEL[s.member.role]} 기준 참여 상위 10%예요.`, main: (s) => stat('올해 모임 참여', `${s.a}회`), sub: () => stat('참여 횟수', '상위 10%') },
  A02: { title: '레이스\n컬렉터', reason: '올해 여러 번 대회 출발선에 섰어요.', main: (s) => stat('올해 대회 참여', `${s.r}회`), sub: (s) => totalUnless(s, s.r) },
  A03: { title: '연습\n벌레', reason: '출발선 뒤에는 수많은 연습이 있었어요.', main: (s) => stat('올해 훈련 참여', `${s.t}회`), sub: (s) => totalUnless(s, s.t) },
  A04: { title: '데뷔전\n러너', reason: '올해 GrP에서 처음 대회에 나갔어요.', main: (s) => stat('올해 대회 참여', `${s.r}회`), sub: (s) => totalUnless(s, s.r) },
  A05: { title: 'GrP의\n비타민', reason: '올해 GrP와 함께 달렸어요.', main: (s) => stat('올해 모임 참여', `${s.a}회`), sub: monthsStat },
  A06: { title: '특별\n게스트', reason: '올해 GrP 달리기 기록을 남겼어요.', main: (s) => stat('올해 모임 참여', `${s.a}회`), sub: monthsStat },
  A07: { title: '루키의\n등장', reason: '올해 GrP에서 첫 달리기를 했어요.', main: (s) => stat('첫 모임', `${getMonth(s.member.firstDate ?? '2026-01-01')}월`), sub: total },
  A08: { title: '올빼미\n러너', reason: '올해 저녁 모임에서 함께 달렸어요.', main: (s) => stat('저녁 모임 참여', `${s.a}회`), sub: monthsStat },
  A09: { title: '운명의\n재회', reason: '첫 모임 후 곧 다시 함께 달렸어요.', main: (s) => stat('두 번째 모임까지', `${s.secondGap ?? 1}일`), sub: total },
  A10: { title: '의리의\n아이콘', reason: '지난해에 이어 올해도 함께 달렸어요.', main: (s) => stat('올해 모임 참여', `${s.a}회`), sub: (s) => stat('지난해 모임 참여', `${s.member.lastYearCount}회`) },
  B01: { title: '루틴의\n정석', reason: '한동안 매주 함께 달렸어요.', main: (s) => stat('가장 길게 이어진 참여', `${s.w}주`), sub: total },
  B02: { title: (s) => `${s.weekday.label}의\n단골손님`, reason: (s) => `올해 ${s.weekday.label}에 가장 자주 달렸어요.`, main: (s) => stat(`${s.weekday.label} 참여`, `${s.weekday.count}회`), sub: (s) => totalUnless(s, s.weekday.count) },
  B03: { title: '사계절\n풀코스', reason: '봄부터 겨울까지 함께 달렸어요.', main: () => stat('함께 달린 계절', '4계절'), sub: total },
  B04: {
    title: (s) => SEASON_TITLE[topSeason(s)],
    reason: (s) => `올해 ${SEASON_LABEL[topSeason(s)]}에 가장 많이 달렸어요.`,
    main: (s) => stat(`${SEASON_LABEL[topSeason(s)]} 참여`, `${s.seasons[topSeason(s)]}회`),
    sub: (s) => stat('올해 참여 중', `${Math.round((s.seasons[topSeason(s)] / Math.max(1, s.a)) * 100)}%`),
  },
  B05: { title: '롱런의\n주인공', reason: '여러 달에 걸쳐 함께 달렸어요.', main: (s) => stat('함께 달린 달', `${s.h}개월`), sub: total },
  B06: { title: (s) => `${s.peakMonths[0] ?? 1}월의\n러너`, reason: '이 달에 GrP와 함께 달렸어요.', main: (s) => stat('함께 달린 달', `${s.peakMonths[0] ?? 1}월`), sub: total },
  C01: { title: '온보딩\n메이트', reason: '누군가의 첫 달리기를 함께했어요.', main: (s) => stat('첫 달리기를 함께한 러너', `${s.f}명`), sub: (s) => stat('올해 파트너', `${s.p}명`) },
  C02: {
    title: '환상의\n호흡',
    reason: '한 파트너와 훈련·대회를 함께했어요.',
    main: (s) => stat('같은 파트너와', `${(s.duo?.training ?? 0) + (s.duo?.race ?? 0)}회`),
    sub: (s) => stat('그중 대회', `${s.duo?.race ?? 0}회`),
  },
  C03: { title: '인연\n수집가', reason: '올해 새 파트너를 많이 만났어요.', main: (s) => stat('올해 처음 만난 파트너', `${s.n}명`), sub: (s) => stat('올해 파트너', `${s.p}명`) },
  C04: { title: 'GrP\n마당발', reason: '올해 여러 러너와 발을 맞췄어요.', main: (s) => stat('올해 파트너', `${s.p}명`), sub: (s) => (s.n > 0 ? stat('처음 만난 파트너', `${s.n}명`) : total(s)) },
  C05: { title: '영혼의\n단짝', reason: '한 파트너와 여러 번 발을 맞췄어요.', main: (s) => stat('한 파트너와', `${s.c}회`), sub: (s) => stat('두 번 이상 함께한', `${s.q}명`) },
  C06: {
    title: '모두의\n파트너',
    reason: '파트너들과 발을 맞췄어요.',
    main: (s) => stat('올해 파트너', `${s.p}명`),
    sub: (s) => (s.q > 0 ? stat('두 번 이상 함께한', `${s.q}명`) : s.n > 0 ? stat('처음 만난 파트너', `${s.n}명`) : total(s)),
  },
  C07: {
    title: '한 사람의\n메이트',
    reason: '올해 한 사람과 발을 맞췄어요.',
    main: () => stat('올해 파트너', '1명'),
    // D04 가 이미 같은 횟수를 말하는 경우(짝꿍 기준 충족 또는 훈련·대회 동반)는 참여 횟수를 쓴다.
    sub: (s) => (s.c >= THRESHOLDS[s.member.role].buddy || s.duo ? total(s) : stat('함께 달린 횟수', `${s.c}회`)),
  },
  C08: { title: 'GrP\n러너', reason: '올해 GrP 모임에서 함께 달렸어요.', main: (s) => stat('올해 모임 참여', `${s.a}회`), sub: monthsStat },
  E01: { title: 'GrP\n터줏대감', reason: '오래 함께했고 올해도 달렸어요.', main: (s) => stat('가이드런과 함께한 지', `${s.y}년째`), sub: total },
  E02: { title: '올해의\n발견', reason: '올해 처음 만나 자주 달렸어요.', main: (s) => stat('첫 모임 후', `${num(s.fday)}일째`), sub: total },
  F03: { title: '예비\n러너', reason: 'GrP와 인연을 이어가고 있어요.', main: (s) => stat('가이드런을 만난 지', `${num(s.sday)}일째`), sub: (_, g) => stat('함께하는 회원', `${num(g.memberCount)}명`) },
  F04: {
    title: '지난 시즌\n러너',
    reason: 'GrP와 함께 달린 기록이 남아 있어요.',
    main: (s) => stat('지금까지 함께 달린 횟수', `${s.member.lifetimeCount}회`),
    sub: (s) =>
      s.member.lifetimePartners > 0
        ? stat('함께한 파트너', `${s.member.lifetimePartners}명`)
        : s.member.firstDate
          ? stat('첫 모임', `${s.member.firstDate.slice(0, 4)}년`)
          : null,
  },
  F05: {
    title: 'GrP\n회원',
    reason: 'GrP와 인연을 이어가고 있어요.',
    main: (s) => stat('가이드런을 만난 지', `${num(s.sday)}일째`),
    sub: (s, g) => (s.a > 0 ? total(s) : stat('함께하는 회원', `${num(g.memberCount)}명`)),
  },
  F06: { title: '올해의\n새 얼굴', reason: '올해 GrP의 새 얼굴이 됐어요.', main: (s) => stat('가이드런을 만난 지', `${num(s.sday)}일째`), sub: (_, g) => stat('올해 가입한 회원', `${num(g.joinedThisYearCount)}명`) },
};

export const ALL_CARD_IDS = Object.keys(CARD_SPECS).sort() as CardId[];

export const getCardName = (id: CardId): string => {
  const { title } = CARD_SPECS[id];
  const name = typeof title === 'string' ? title : { B02: 'N요일의 단골손님', B04: '계절 카드', B06: 'N월의 러너' }[id as 'B02'];
  return `${id} ${name.replace('\n', ' ')}`;
};

/** 조건 충족 여부와 무관하게 카드를 만든다. 발급은 logic/select 가 정한다. */
export const buildCard = (id: CardId, s: Stats, g: RecapGlobalStats, isPrimary = false): RunnerCard => {
  const spec = CARD_SPECS[id];
  return {
    typeId: id,
    art: id === 'B04' ? `B04-${topSeason(s)}` : id,
    title: typeof spec.title === 'string' ? spec.title : spec.title(s),
    reason: typeof spec.reason === 'string' ? spec.reason : spec.reason(s),
    main: spec.main(s, g),
    sub: spec.sub(s, g),
    isPrimary,
  };
};
