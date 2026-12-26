import { createContext } from 'react';

export type RecapVersion = '1' | '2';

/** DEV 패널에서 01·02 버전을 바꿔 보기 위한 값 */
export const RecapVersionContext = createContext<{
  version: RecapVersion;
  onVersion: (version: RecapVersion) => void;
}>({ version: '2', onVersion: () => {} });
