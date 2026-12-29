import type { Slide, StepId } from '../types';

export const STEP_LABEL: Record<StepId, string> = {
  intro: '시작',
  analyzing: '기록 분석 중',
  together: '얼마나 달렸을까요?',
  season: '언제 가장 많이 달렸을까요?',
  connections: '올해는 누구와 달렸을까요?',
  tenure: '선택 장표',
  community: '올해의 가이드런 돌아보기',
  mine: '나와 가이드런',
  selecting: '카드 생성 중',
  reveal: '대표 카드 공개',
  result: '카드 모아보기 및 공유',
  closing: '마무리',
};

/** 자동으로 넘어가며 진행 표시와 이전 이동에서 제외한다. */
export const isWaitStep = (id: StepId): boolean => id === 'analyzing' || id === 'selecting';

/** 개인 기록이 없으면 전체 기록과 안내, 그 밖에는 장표 뒤에 카드를 공개한다. */
export const buildStepIds = (globalOnly: boolean, slides: readonly Slide[]): StepId[] => {
  const data = slides.map((slide) => slide.id);
  if (globalOnly) return [...data, 'closing'];
  return ['intro', 'analyzing', ...data, 'selecting', 'reveal', 'result'];
};

/**
 * 진행 막대의 칸. 참여자는 7칸(D04 있음) 또는 6칸, 미참여자는 4칸이다.
 * 미참여자는 카드 공개와 저장·공유가 한 칸이다.
 */
export const progressSteps = (stepIds: readonly StepId[]): StepId[] => {
  const nonParticipant = stepIds.includes('mine');
  return stepIds.filter((id) => !isWaitStep(id) && !(nonParticipant && id === 'result'));
};
