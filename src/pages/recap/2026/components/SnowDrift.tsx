import { keyframes } from '@emotion/react';
import styled from '@emotion/styled';
import { useContext, type ReactElement } from 'react';

import { HIGH_CONTRAST_SELECTOR } from '@/styles/highContrastStyles';

import { SnowContext } from './snowContext';
import { Snowman } from './Snowman';
import { CELL, PILES, SHADE, SNOW, STRAYS, columnsOf, noise } from './snowShapes';

/** 이번 단계에 새로 내려앉는 픽셀 눈송이 */
const FALLING = Array.from({ length: 14 }, (_, index) => ({
  x: noise(index + 5) * 98,
  delay: noise(index + 11) * 3500,
  duration: 4500 + noise(index + 17) * 3000,
  sway: (noise(index + 23) - 0.5) * 150,
}));

/** 하단 버튼 위에 내려앉는 눈. 장식이라 스크린리더와 포인터에서 제외한다. */
export const SnowDrift = (): ReactElement | null => {
  const { level, from } = useContext(SnowContext);
  if (level <= 0) return null;

  return (
    <Drift aria-hidden="true" data-snow="">
      <Ground shapeRendering="crispEdges">
        {PILES.map((pile, index) => {
          const columns = columnsOf(pile, index + 1, level);
          const height = Math.max(1, ...columns);
          const before = Math.max(0, ...columnsOf(pile, index + 1, from));
          return (
            <svg key={pile.x} x={`${pile.x}%`} y="100%" overflow="visible">
              <Pile key={level} style={{ '--from': Math.min(1, before / height) } as React.CSSProperties}>
                {columns.map((cells, column) =>
                  cells > 0 ? (
                    <g key={column}>
                      <rect x={column * CELL} y={-cells * CELL} width={CELL} height={cells * CELL} fill={SNOW} />
                      <rect x={column * CELL} y={-CELL} width={CELL} height={CELL} fill={SHADE} />
                    </g>
                  ) : null,
                )}
              </Pile>
            </svg>
          );
        })}
        {STRAYS.slice(0, Math.round(STRAYS.length * level)).map((stray) => (
          <svg key={stray.x} x={`${stray.x}%`} y="100%" overflow="visible">
            <rect y={-CELL * (stray.up + 1)} width={CELL} height={CELL} fill={SNOW} opacity={stray.up ? 0.7 : 1} />
          </svg>
        ))}
      </Ground>
      {FALLING.slice(0, 2 + Math.round(12 * level)).map((flake) => (
        <Flake
          key={`${level}-${flake.x}`}
          style={
            {
              left: `${flake.x}%`,
              animationDelay: `${flake.delay}ms`,
              animationDuration: `${flake.duration}ms`,
              '--sway': `${flake.sway}px`,
            } as React.CSSProperties
          }
        />
      ))}
      <Snowman from={from} level={level} />
    </Drift>
  );
};

/** 새 눈송이는 위에서 천천히 떨어져 눈밭에 스며든다. */
const land = keyframes`
  0% { transform: translate3d(var(--sway), -180px, 0); opacity: 0; }
  5% { opacity: 1; }
  50% { transform: translate3d(calc(var(--sway) * 0.35), -90px, 0); }
  92% { opacity: 1; }
  100% { transform: translate3d(0, 0, 0); opacity: 0; }
`;

const swell = keyframes`
  from { transform: scaleY(var(--from)); }
  to { transform: scaleY(1); }
`;

const Pile = styled.g({
  transformBox: 'fill-box',
  transformOrigin: 'bottom',
  // 눈송이가 내려앉는 속도에 맞춰 칸 단위로 천천히 불어난다.
  animation: `${swell} 6s 1.5s steps(5) both`,
  '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
});

const Ground = styled.svg({
  position: 'absolute',
  left: 0,
  bottom: -2,
  width: '100%',
  height: 24,
  overflow: 'visible',
});

const Drift = styled.div(({ theme }) => ({
  position: 'absolute',
  left: theme.spacing['2xl'],
  right: theme.spacing['2xl'],
  top: 'var(--footer-top)',
  height: 0,
  zIndex: 1,
  pointerEvents: 'none',
  [HIGH_CONTRAST_SELECTOR]: { display: 'none' },
}));

const Flake = styled.i({
  position: 'absolute',
  bottom: 0,
  width: CELL,
  height: CELL,
  background: SNOW,
  opacity: 0,
  animationName: land,
  animationTimingFunction: 'linear',
  animationFillMode: 'both',
  '@media (prefers-reduced-motion: reduce)': { display: 'none' },
});
