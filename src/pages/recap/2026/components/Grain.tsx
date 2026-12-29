import styled from '@emotion/styled';
import { useState, type ReactElement } from 'react';

import { HIGH_CONTRAST_SELECTOR } from '@/styles/highContrastStyles';

import { GRAIN_TILE, makeGrainTile } from './grainTile';

/** 배경에만 까는 필름 그레인. 글자와 카드 위에는 올라가지 않고, 움직이지 않는다. */
export const Grain = (): ReactElement => {
  // 어두운 점을 섞으면 밝은 지평선에서 신문 인쇄처럼 보여 흰 점만 쓴다.
  const [tile] = useState(() => makeGrainTile({ density: 0.4, alpha: 0.09 }));
  return <Layer aria-hidden="true" style={{ backgroundImage: tile }} />;
};

const Layer = styled.div({
  position: 'absolute',
  inset: 0,
  zIndex: 0,
  pointerEvents: 'none',
  backgroundSize: `${GRAIN_TILE}px ${GRAIN_TILE}px`,
  // 고해상도 화면에서 확대할 때 점이 번지지 않게 한다.
  imageRendering: 'pixelated',
  // 평평하고 어두운 위쪽에서는 잡티처럼 보이기 쉬워, 색이 번지는 아래쪽에 무게를 둔다.
  maskImage: 'linear-gradient(180deg, rgba(0, 0, 0, 0.35) 0%, rgba(0, 0, 0, 0.5) 45%, #000 85%)',
  [HIGH_CONTRAST_SELECTOR]: { display: 'none' },
});
