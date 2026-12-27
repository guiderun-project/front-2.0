import { keyframes } from '@emotion/react';
import styled from '@emotion/styled';
import type { ReactElement } from 'react';

import { HIGH_CONTRAST_SELECTOR } from '@/styles/highContrastStyles';
import { FAR_BUILDINGS, LANES, NEAR_BUILDINGS, START_LINE, WINDOWS } from './backdropShapes';

/** 렌더마다 같은 배치가 나오도록 인덱스로 만든 눈. 셋 중 하나는 여섯 갈래 눈송이다. */
const FLAKES = Array.from({ length: 18 }, (_, index) => {
  const star = index % 3 === 0;
  const size = star ? 8 + (index % 4) : 4 + (index % 5);
  const duration = 18 + (index % 7) * 1.5;
  return {
    star,
    left: `${(index * 37.7) % 96}%`,
    size,
    opacity: 0.18 + (index % 4) * 0.07,
    duration,
    delay: -((index * 5.3) % duration),
    drift: 30 + (index % 4) * 14,
    rest: `${(index * 61.3) % 92}%`,
  };
});

/**
 * 배경 장식: 천천히 내리는 눈, 빌딩 실루엣, 러닝 트랙, 눈밭.
 * 장식이므로 스크린리더에서 숨기고, 고대비 모드에서는 보이지 않는다.
 */
export const Backdrop = (): ReactElement => (
  <Sky aria-hidden="true">
    <City viewBox="0 0 375 56" preserveAspectRatio="none" focusable="false">
      {FAR_BUILDINGS.map((path) => (
        <path key={path} d={path} className="far" />
      ))}
      {NEAR_BUILDINGS.map((path) => (
        <path key={path} d={path} className="near" />
      ))}
      {WINDOWS.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="3" height="3" className="window" />
      ))}
    </City>
    <Track viewBox="0 0 375 36" preserveAspectRatio="none" focusable="false">
      <rect width="375" height="36" className="surface" />
      {LANES.map((y) => (
        <path key={y} d={`M0 ${y}H375`} className="lane" vectorEffect="non-scaling-stroke" />
      ))}
      {START_LINE.map((cell) => (
        <rect key={`${cell.x}-${cell.y}`} x={cell.x} y={cell.y} width="4" height="4" className="start" />
      ))}
    </Track>
    <Ground />
    {FLAKES.map((flake, index) => (
      <Flake
        key={index}
        style={
          {
            left: flake.left,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            animationDuration: `${flake.duration}s`,
            animationDelay: `${flake.delay}s`,
            '--drift': `${flake.drift}px`,
            '--rest': flake.rest,
          } as React.CSSProperties
        }
      >
        <svg viewBox="0 0 10 10" focusable="false">
          {flake.star ? (
            <path d="M5 1v8M1.5 3l7 4M8.5 3l-7 4" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" />
          ) : (
            <circle cx="5" cy="5" r="4" fill="#FFF" />
          )}
        </svg>
      </Flake>
    ))}
  </Sky>
);

const fall = keyframes`
  from { transform: translate3d(0, -4vh, 0); }
  to { transform: translate3d(var(--drift), 104vh, 0); }
`;

/** 눈밭 높이. 하단 버튼 바로 위에서 시작해 버튼이 눈밭 위에 놓인다. */
const GROUND = 'calc(72px + env(safe-area-inset-bottom))';
const TRACK_HEIGHT = 36;

const Sky = styled.div({
  position: 'absolute',
  inset: 0,
  overflow: 'hidden',
  pointerEvents: 'none',
  zIndex: 0,
  // 화면 양끝의 배경 장식을 서서히 지운다. 색을 덧칠하지 않아 단계별 배경색이 그대로 비친다.
  maskImage: 'linear-gradient(90deg, transparent 0, #000 22%, #000 78%, transparent 100%)',
  [HIGH_CONTRAST_SELECTOR]: { display: 'none' },
});

const City = styled.svg(({ theme }) => ({
  position: 'absolute',
  left: 0,
  /* 빌딩이 트랙에 가려지지 않도록 트랙 위에 세운다 */
  bottom: `calc(${GROUND} + ${TRACK_HEIGHT}px)`,
  width: '100%',
  height: 56,
  '.near': { fill: '#000', fillOpacity: 0.34 },
  '.far': { fill: '#000', fillOpacity: 0.18 },
  '.window': { fill: theme.color.text.primary, fillOpacity: 0.14 },
}));

const Track = styled.svg(({ theme }) => ({
  position: 'absolute',
  left: 0,
  bottom: GROUND,
  width: '100%',
  height: TRACK_HEIGHT,
  '.surface': { fill: theme.color.text.primary, fillOpacity: 0.05 },
  '.lane': { fill: 'none', stroke: theme.color.text.primary, strokeOpacity: 0.14, strokeWidth: 1 },
  '.start': { fill: theme.color.text.primary, fillOpacity: 0.18 },
}));

const Ground = styled.div(({ theme }) => ({
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 0,
  height: GROUND,
  background: `color-mix(in srgb, ${theme.color.text.primary} 4%, transparent)`,
}));

const Flake = styled.i({
  position: 'absolute',
  top: 0,
  display: 'block',
  '& svg': { display: 'block', width: '100%', height: '100%' },
  animationName: fall,
  animationTimingFunction: 'linear',
  animationIterationCount: 'infinite',
  '@media (prefers-reduced-motion: reduce)': { animation: 'none', top: 'var(--rest)' },
});
