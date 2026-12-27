import type { RecapTrack } from '../analytics';
import type { Member, RecapGlobalStats, RecapSession, RunnerCard, Slide } from '../types';

export type StepProps = {
  global: RecapGlobalStats;
  sessionKind: RecapSession['kind'];
  /** 개인 기록이 없는 사용자는 null */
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
  track: RecapTrack;
};
