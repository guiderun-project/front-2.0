import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';

import type { Season } from '../types';
import { useReducedMotion } from './motion';
import { seasonPixelPath } from './seasonPixels';

const SIZE = 24;

type Cells = [number, number][];

const cell = ([x, y]: [number, number]) => `M${x} ${y}h1v1h-1z`;
const toPath = (cells: Cells) => cells.map(cell).join('');

const where = (test: (x: number, y: number) => boolean): Cells =>
  Array.from({ length: SIZE * SIZE }, (_, i): [number, number] => [i % SIZE, Math.floor(i / SIZE)]).filter(([x, y]) =>
    test(x, y),
  );

const line = (angle: number, from: number, to: number): Cells => {
  const radian = ((angle - 90) * Math.PI) / 180;
  return Array.from({ length: to - from + 1 }, (_, i): [number, number] => [
    Math.floor(12 + Math.cos(radian) * (from + i)),
    Math.floor(12 + Math.sin(radian) * (from + i)),
  ]);
};

/** 정해진 간격으로 장면 번호를 넘긴다. 움직임 줄이기 설정에서는 첫 장면에 멈춘다. */
const useFrame = (count: number, intervalMs: number) => {
  const reduced = useReducedMotion();
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (reduced) return undefined;
    const timer = window.setInterval(() => setFrame((value) => (value + 1) % count), intervalMs);
    return () => window.clearInterval(timer);
  }, [count, intervalMs, reduced]);

  return reduced ? 0 : frame;
};

const Scene = ({ size, main, soft }: { size: number; main: string; soft?: string }): ReactElement => (
  <svg
    aria-hidden="true"
    fill="currentColor"
    focusable="false"
    height={size}
    shapeRendering="crispEdges"
    viewBox={`0 0 ${SIZE} ${SIZE}`}
    width={size}
  >
    <path d={main} />
    {soft && <path d={soft} fillOpacity="0.5" />}
  </svg>
);

const CLOCK_FACE = where((x, y) => {
  const radius = Math.hypot(x + 0.5 - 12, y + 0.5 - 12);
  return radius >= 9.6 && radius < 11.4;
});
const CLOCK_MARKS: Cells = [0, 90, 180, 270].flatMap((angle) => line(angle, 8, 8));

/** 초침이 한 칸씩 돌아가는 시계 */
export const ClockScene = ({ size = 84 }: { size?: number }): ReactElement => {
  const frame = useFrame(12, 500);
  return (
    <Scene
      main={toPath([...CLOCK_FACE, ...line(frame * 30, 0, 8)])}
      size={size}
      soft={toPath([...CLOCK_MARKS, ...line(300, 1, 5)])}
    />
  );
};

const CALENDAR = where(
  (x, y) =>
    (y >= 5 && y < 21 && x >= 3 && x < 21 && (y < 9 || x < 5 || x >= 19 || y >= 19)) ||
    (y >= 2 && y < 7 && (x === 7 || x === 8 || x === 15 || x === 16)),
);
/** 달력의 날짜 칸. 한 칸씩 차례로 채워진다. */
const DAYS: Cells = [11, 15].flatMap((top): Cells => [7, 11, 15].map((left): [number, number] => [left, top]));
const day = ([x, y]: [number, number]): Cells => [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]];

export const CalendarScene = ({ size = 84 }: { size?: number }): ReactElement => {
  const frame = useFrame(DAYS.length + 1, 420);
  return (
    <Scene
      main={toPath([...CALENDAR, ...DAYS.slice(0, frame || DAYS.length).flatMap(day)])}
      size={size}
      soft={toPath(DAYS.flatMap(day))}
    />
  );
};

const HEART = [
  '..##..##..',
  '.########.',
  '##########',
  '##########',
  '.########.',
  '..######..',
  '...####...',
  '....##....',
];
const heart = (left: number, top: number): Cells =>
  HEART.flatMap((row, y) => [...row].flatMap((mark, x): Cells => (mark === '#' ? [[left + x, top + y]] : [])));
const spark = (x: number, y: number): Cells => [
  [x, y - 1],
  [x - 1, y],
  [x, y],
  [x + 1, y],
  [x, y + 1],
];

/** 두 하트가 다가와 맞닿으면 반짝이는 장면 */
export const LinkScene = ({ size = 84 }: { size?: number }): ReactElement => {
  const frame = useFrame(6, 380);
  const gap = [3, 2, 1, 0, 0, 1][frame];
  return (
    <Scene
      main={toPath([...heart(3 - gap, 10), ...heart(11 + gap, 5)])}
      size={size}
      soft={toPath(frame === 3 || frame === 4 ? [...spark(6, 4), ...spark(3, 7), ...spark(18, 18)] : [])}
    />
  );
};

const SUN_CORE = where((x, y) => Math.hypot(x + 0.5 - 12, y + 0.5 - 12) < 5.2);
/** 계절 그림(16×16) 둘레를 떠다니는 조각의 [가로, 시작 높이] */
const FLAKES: [number, number][] = [
  [2, 1],
  [21, 7],
  [1, 14],
  [22, 19],
];

/** 여름은 햇살이 번갈아 뻗고, 나머지 계절은 꽃잎·낙엽·눈이 떨어진다. */
export const SeasonScene = ({ season, size = 84 }: { season: Season; size?: number }): ReactElement => {
  const frame = useFrame(8, 320);

  if (season === 'summer') {
    const long = Math.floor(frame / 2) % 2 === 0;
    const rays = [0, 45, 90, 135, 180, 225, 270, 315].flatMap((angle, index) =>
      line(angle, 7, (index % 2 === 0) === long ? 11 : 9),
    );
    return <Scene main={toPath([...SUN_CORE, ...rays])} size={size} />;
  }

  const bob = frame < 4 ? 0 : 1;
  const falling = FLAKES.map(([x, y]): [number, number] => [x + (frame % 2), (y + frame * 3) % SIZE]);
  return (
    <svg
      aria-hidden="true"
      fill="currentColor"
      focusable="false"
      height={size}
      shapeRendering="crispEdges"
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      width={size}
    >
      <path d={seasonPixelPath(season)} transform={`translate(4 ${4 + bob})`} />
      <path d={toPath(falling)} fillOpacity="0.6" />
    </svg>
  );
};
