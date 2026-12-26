export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export type Role = 'vi' | 'guide';

export type Attendance = {
  date: string;
  kind: 'training' | 'race';
  /** 17시 이후에 시작한 모임 */
  evening: boolean;
};

export type Partner = {
  id: string;
  /** 탈퇴·삭제 상태이거나 이름이 없으면 null */
  name: string | null;
  training: number;
  race: number;
  /** 전체 이력상 올해 처음 동반 */
  newThisYear: boolean;
  /** 생애 첫 모임을 나와 함께한 신규 러너 */
  firstRunWithMe: boolean;
};

export type Member = {
  id: string;
  name: string;
  role: Role;
  joinedAt: string;
  /** 생애 첫 참여일. 참여한 적이 없거나 알 수 없으면 null */
  firstDate: string | null;
  /** 생애 첫 대회 참여일 */
  firstRaceDate: string | null;
  /** 올해를 포함해 실제로 활동한 연도 */
  activeYears: number[];
  /** 2025년 참여 횟수 */
  lastYearCount: number;
  /** 생애 참여 횟수. 과거 이력을 알 수 없으면 null */
  lifetimeCount: number | null;
  lifetimePartners: number;
  /** 2026년 출석 */
  attendance: Attendance[];
  /** 2026년 동반 파트너. 집계를 확인할 수 없으면 null */
  partners: Partner[] | null;
};

export type CardId =
  | 'A00' | 'A01' | 'A02' | 'A03' | 'A04' | 'A05' | 'A06' | 'A07' | 'A08' | 'A09' | 'A10'
  | 'B01' | 'B02' | 'B03' | 'B04' | 'B05' | 'B06'
  | 'C01' | 'C02' | 'C03' | 'C04' | 'C05' | 'C06' | 'C07' | 'C08'
  | 'E01' | 'E02'
  | 'F03' | 'F04' | 'F05' | 'F06';

export type RecapGlobalStats = {
  /** G: 올해 열린 모임 수 */
  eventCount: number;
  monthlyMeetings: number[];
  /** U, J */
  matchedRunnerCount: number;
  matchingCount: number;
  participantCount: number;
  /** 참여 횟수 공동 1위의 횟수 */
  maxAttendance: Record<Role, number>;
  /** 역할별 상위 10%에 드는 최저 참여 횟수 */
  topTenMin: Record<Role, number>;
  /** NR, JN, MN */
  newRunnerCount: number;
  joinedThisYearCount: number;
  memberCount: number;
  hasRecruitingEvent: boolean;
  /** 카드별 원조건 충족률. 대표 카드 선정에 쓴다. */
  cardRates: Record<Role, Partial<Record<CardId, number>>>;
};

export type RecapSession = { kind: 'guest' } | { kind: 'member'; user: Member };

export type RecapData = {
  global: RecapGlobalStats;
  session: RecapSession;
};

export type CardStat = { label: string; value: string };

export type RunnerCard = {
  typeId: CardId;
  /** 색과 아이콘을 고르는 키. 계절 카드는 계절이 붙는다. */
  art: string;
  /** 줄바꿈(\n)으로 두 줄 */
  title: string;
  reason: string;
  main: CardStat;
  sub: CardStat | null;
  isPrimary: boolean;
};

export type SlideArt = 'pair' | 'calendar' | 'link' | 'clock' | Season;

/** 데이터 장표 한 장의 내용 */
export type Slide = {
  id: 'together' | 'season' | 'connections' | 'tenure' | 'community' | 'mine';
  title: string;
  intro: string;
  heading: string;
  art: SlideArt;
  /** 큰 숫자. 그래프 장표는 없다. */
  number?: { value: number; suffix: string };
  note?: string;
  chart?: { values: number[]; highlight: number[]; caption: string; unit: string };
  /** 연도·월 막대 */
  timeline?: { label: string; filled: boolean }[];
  bottom: CardStat[];
  /** pair: 2열, list: 한 줄씩 */
  bottomStyle: 'pair' | 'list';
};

export type StepId =
  | 'intro'
  | 'analyzing'
  | 'together'
  | 'season'
  | 'connections'
  | 'tenure'
  | 'community'
  | 'mine'
  | 'selecting'
  | 'reveal'
  | 'result'
  | 'closing';
