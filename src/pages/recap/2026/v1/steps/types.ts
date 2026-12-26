import type { Member, RecapGlobalStats, RunnerCard, Slide } from '../types';

export type StepProps = {
  global: RecapGlobalStats;
  /** 비로그인 사용자는 null */
  user: Member | null;
  /** 데이터 장표의 내용 */
  slide: Slide | null;
  cards: RunnerCard[];
  /** 대표 카드를 이미 뒤집었는지 */
  revealed: boolean;
  onReveal: () => void;
  onPrev: () => void;
  onNext: () => void;
  onRestart: () => void;
};
