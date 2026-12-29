import { keyframes } from '@emotion/react';
import styled from '@emotion/styled';
import type { ReactElement } from 'react';

/** 눈덩이가 쌓이기 시작하는 진행도 */
const START = 1 / 3;
/** 눈사람이 완성되는 진행도 (7단계 중 5번째) */
const DONE = 2 / 3;

/** 진행도에 따른 아래·위 눈덩이의 지름(px). 중간 지점부터 머리가 올라온다. */
const sizesAt = (level: number) => {
  if (level < START - 0.001) return { base: 0, head: 0, done: false };
  const progress = Math.min(1, (level - START) / (DONE - START));
  return {
    base: 10 + 20 * Math.min(1, progress / 0.75),
    head: progress < 0.45 ? 0 : 8 + 13 * ((progress - 0.45) / 0.55),
    done: progress > 0.999,
  };
};

/** 눈사람의 픽셀 한 칸(px) */
const CELL = 2.5;
/** 눈사람은 흰 몸과 남색 점, 두 가지 색만 쓴다. */
const SNOW = '#FFFFFF';
const INK = '#0C5B7D';

/** 지름 size 칸짜리 둥근 눈덩이 */
const pixelBall = (size: number) => {
  const r = size / 2;
  return Array.from({ length: size * size }, (_, index) => ({ x: index % size, y: Math.floor(index / size) })).filter(
    ({ x, y }) => (x + 0.5 - r) ** 2 + (y + 0.5 - r) ** 2 <= r * r + 0.3,
  );
};

/** 눈사람 한 칸. 좌표와 크기는 픽셀 칸 단위다. */
const Px = ({ x, y, fill, w = 1 }: { x: number; y: number; fill: string; w?: number }) => (
  <rect x={x * CELL} y={y * CELL} width={w * CELL} height={CELL} fill={fill} />
);

/** 버튼 오른쪽 위에서 조금씩 커져 5단계에 2단 눈사람이 된다. */
export const Snowman = ({ level, from }: { level: number; from: number }): ReactElement | null => {
  const { base, head, done } = sizesAt(level);
  if (base === 0) return null;
  const before = sizesAt(from);
  const baseCells = Math.max(3, Math.round(base / 3));
  const headCells = head > 0 ? Math.max(3, Math.round(head / 3)) : 0;
  const width = 16;
  const rows = baseCells + Math.max(0, headCells - 1);
  const baseX = Math.floor((width - baseCells) / 2);
  const baseY = rows - baseCells;
  const headX = Math.floor((width - headCells) / 2);
  const eyeY = Math.floor(headCells * 0.35);
  const center = Math.floor(width / 2);

  return (
    <Figure height={rows * CELL} shapeRendering="crispEdges" width={width * CELL}>
      <Ball style={{ '--from': before.base / base } as React.CSSProperties}>
        {pixelBall(baseCells).map((cell) => (
          <Px key={`${cell.x}-${cell.y}`} x={baseX + cell.x} y={baseY + cell.y} fill={SNOW} />
        ))}
      </Ball>
      {headCells > 0 && (
        <Ball style={{ '--from': before.head / head } as React.CSSProperties}>
          {pixelBall(headCells).map((cell) => (
            <Px key={`${cell.x}-${cell.y}`} x={headX + cell.x} y={cell.y} fill={SNOW} />
          ))}
        </Ball>
      )}
      {headCells > 0 && <Px x={headX + 1} y={headCells - 1} w={Math.max(1, headCells - 2)} fill={INK} />}
      {done && (
        <Face>
          <Px x={center - 2} y={eyeY} fill={INK} />
          <Px x={center + 1} y={eyeY} fill={INK} />
          <Px x={center} y={eyeY + 2} w={3} fill={INK} />
          {[1, 2, 3].map((step) => (
            <g key={step}>
              <Px x={baseX - step + 1} y={baseY + 4 - step} fill={SNOW} />
              <Px x={baseX + baseCells + step - 2} y={baseY + 4 - step} fill={SNOW} />
            </g>
          ))}
          <Px x={center - 1} y={baseY + 4} fill={INK} />
          <Px x={center - 1} y={baseY + 7} fill={INK} />
        </Face>
      )}
    </Figure>
  );
};

const swell = keyframes`
  from { transform: scale(var(--from)); }
  to { transform: scale(1); }
`;

const appear = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const Figure = styled.svg({ position: 'absolute', right: 20, bottom: -3, overflow: 'visible' });

const Ball = styled.g({
  transformBox: 'fill-box',
  transformOrigin: 'bottom',
  animation: `${swell} 1.4s 300ms cubic-bezier(0.2, 0.8, 0.2, 1) both`,
  '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
});

const Face = styled.g({
  animation: `${appear} 600ms 1.7s both`,
  '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
});
