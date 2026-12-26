import type { ReactElement } from 'react';
import { useSearchParams } from 'react-router-dom';

import { RecapPage as RecapV1Page } from './v1';
import { RecapPage as RecapV2Page } from './v2';
import { RecapVersionContext, type RecapVersion } from './versionContext';

/**
 * 주소의 ?v=1 이면 01 버전(v1/), 그 밖에는 02 버전(v2/)을 보여준다.
 * 01 은 v0.8 확정본이고, 02 는 다른 레이아웃을 시험하는 자리다. 코드는 서로 공유하지 않는다.
 */
export const RecapPage = (): ReactElement => {
  const [params, setParams] = useSearchParams();
  const version: RecapVersion = params.get('v') === '1' ? '1' : '2';
  const onVersion = (next: RecapVersion) => setParams(next === '1' ? { v: '1' } : {}, { replace: true });

  return (
    <RecapVersionContext.Provider value={{ version, onVersion }}>
      {version === '1' ? <RecapV1Page /> : <RecapV2Page />}
    </RecapVersionContext.Provider>
  );
};
