import type { RecapData } from '../types';
import { getScenario, type ScenarioId } from './scenarios';

type FetchOptions = {
  /** 프로토타입에서 로딩 상태를 확인하기 위한 지연 (ms) */
  delayMs?: number;
  /** 프로토타입에서 오류 상태를 확인하기 위한 강제 실패 */
  forceError?: boolean;
};

/**
 * 실제 API 연동 시 이 함수만 교체한다. 화면과 유형 판정은 RecapData 만 바라본다.
 */
export const fetchRecapData = async (
  scenarioId: ScenarioId,
  { delayMs = 500, forceError = false }: FetchOptions = {},
): Promise<RecapData> => {
  await new Promise((resolve) => setTimeout(resolve, delayMs));

  if (forceError) {
    throw new Error('RECAP_AGGREGATION_FAILED');
  }

  return getScenario(scenarioId).build();
};
