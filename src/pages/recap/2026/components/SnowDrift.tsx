import { keyframes } from '@emotion/react';
import styled from '@emotion/styled';
import { useContext, type ReactElement } from 'react';

import { HIGH_CONTRAST_SELECTOR } from '@/styles/highContrastStyles';

import { SnowContext } from './snowContext';
import { Snowman } from './Snowman';

/** 눈 픽셀 한 칸(px). 눈사람과 같은 격자 느낌을 낸다. */
const CELL = 3;
const SNOW = '#FFFFFF';
/** 바닥 줄만 살짝 어둡게 해서 픽셀 덩어리의 두께가 보이게 한다. */
const SHADE = '#D5E4F0';

/** 0 이상 1 미만의 고정 난수. 렌더마다 같은 자리에 쌓이도록 인덱스로만 만든다. */
const noise = (seed: number) => {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
};

/** 버튼 위 눈 더미. 간격·폭·높이를 일부러 제각각으로 둔다. x 는 왼쪽 위치(%), width 는 칸 수 */
const PILES = [
  { x: 0, width: 19, tall: 6 },
  { x: 17, width: 5, tall: 1 },
  { x: 23, width: 10, tall: 3 },
  { x: 43, width: 27, tall: 5 },
  { x: 69, width: 4, tall: 1 },
  { x: 77, width: 13, tall: 3 },
  { x: 90, width: 11, tall: 5 },
];

/** 더미의 칸별 높이. 둥근 윤곽에 들쭉날쭉한 흔들림을 더한다. */
const columnsOf = (pile: (typeof PILES)[number], seed: number, level: number) => {
  if (level <= 0) return [];
  const width = Math.max(2, Math.round(pile.width * (0.35 + 0.65 * level)));
  const peak = 0.25 + noise(seed + 3) * 0.5;
  return Array.from({ length: width }, (_, column) => {
    const t = (column + 0.5) / width;
    // 봉우리가 가운데에서 벗어나 있어 좌우 모양이 다르다.
    const side = t < peak ? t / peak : (1 - t) / (1 - peak);
    // 두 칸씩 함께 흔들어 뾰족한 가시 대신 덩어리진 턱이 생기게 한다.
    const jitter = noise(seed * 31 + Math.floor((column + seed) / 2) * 7) * 1.8 - 0.9;
    return Math.max(0, Math.round(side ** 0.8 * pile.tall * (0.4 + 0.6 * level) + jitter));
  });
};

/** 더미 사이에 흩어진 낱알 */
const STRAYS = Array.from({ length: 12 }, (_, index) => ({
  x: noise(index + 41) * 99,
  up: noise(index + 77) > 0.82 ? 2 : 0,
}));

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
