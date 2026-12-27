import styled from '@emotion/styled';
import Lottie, { type LottieRefCurrentProps } from 'lottie-react';
import { useContext, useRef, type ReactElement } from 'react';

import runnerOnDark from '@/assets/lotties/main_dark.json';
import runnerOnLight from '@/assets/lotties/main_light.json';

import runnerOnDarkThin from '../../assets/main_dark_thin.json';
import { ArtToneContext } from './artTone';
import { useReducedMotion } from './motion';

type RunnerMotionProps = {
  animated?: boolean;
  /** 두 러너가 똑같이 움직이지 않도록 시작 프레임을 어긋나게 한다 */
  startFrame?: number;
  /** 크게 보여줄 때 쓰는 선이 가는 판. 어두운 바탕용만 있다. */
  thin?: boolean;
};

/** 달리는 픽셀 러너(Lottie). 움직임 줄이기 설정에서는 첫 장면만 보여준다. */
export const RunnerMotion = ({ animated = true, startFrame = 0, thin = false }: RunnerMotionProps): ReactElement => {
  const tone = useContext(ArtToneContext);
  const ref = useRef<LottieRefCurrentProps>(null);
  const reduced = useReducedMotion();
  const play = animated && !reduced;

  return (
    <Frame>
      <Lottie
        animationData={tone === 'onLight' ? runnerOnLight : thin ? runnerOnDarkThin : runnerOnDark}
        autoplay={play}
        loop
        lottieRef={ref}
        onDOMLoaded={() => play && ref.current?.goToAndPlay(startFrame, true)}
      />
    </Frame>
  );
};

const Frame = styled.div({
  width: '100%',
  aspectRatio: '640 / 464',
  '& image': { imageRendering: 'pixelated' },
});
