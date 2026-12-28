import styled from '@emotion/styled';
import type { ReactElement } from 'react';

import RunnerGraphic from '@/assets/graphics/main.svg?react';
import PairGraphic from '@/assets/graphics/welcome.svg?react';
import { useContrastMode } from '@/styles/useContrastMode';

import { RunnerMotion } from './RunnerMotion';

const WIDTH = {
  pair: 'min(100%, 250px, 27dvh)',
  runner: 'min(150px, 18dvh)',
};

type PixelArtProps = { name: keyof typeof WIDTH; animated?: boolean; width?: number; thin?: boolean };

/**
 * 러너는 모션으로 보여준다.
 * 고대비 모드에서는 글자색을 따라가는 SVG 를 써서 면과 같은 색이 되지 않게 한다.
 */
export const PixelArt = ({ name, animated = true, width, thin }: PixelArtProps): ReactElement => {
  const isHighContrast = useContrastMode().contrastMode === 'high';
  const still = { pair: PairGraphic, runner: RunnerGraphic };
  const Still = still[name];
  const moving = !isHighContrast;

  return (
    <Wrap aria-hidden="true" style={{ width: width ?? WIDTH[name] }}>
      {!moving && <Still focusable="false" />}
      {moving && name === 'runner' && <RunnerMotion animated={animated} thin={thin} />}
      {moving && name === 'pair' && (
        <Pair>
          <RunnerMotion animated={animated} />
          <RunnerMotion animated={animated} startFrame={36} />
          {/* 두 러너를 잇는 가이드 끈 */}
          <Tether viewBox="0 0 100 36" preserveAspectRatio="none">
            <path d="M38 17Q50 22 62 17" fill="none" stroke="#009BDB" strokeWidth="1.2" />
          </Tether>
        </Pair>
      )}
    </Wrap>
  );
};

const Wrap = styled.div({
  '& > svg': { display: 'block', width: '100%', height: 'auto', shapeRendering: 'crispEdges' },
});

const Pair = styled.div({
  position: 'relative',
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
});

const Tether = styled.svg({ position: 'absolute', inset: 0, width: '100%', height: '100%' });
