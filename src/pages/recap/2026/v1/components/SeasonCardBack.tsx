import styled from '@emotion/styled';
import type { ReactElement } from 'react';

import { HiddenText } from '@/components';

import wordmark from '../assets/guiderun-wordmark.png';

/** 물음표 픽셀 지도. 한 글자가 한 칸이다. */
const QUESTION = [
  '..#####..',
  '.#######.',
  '###...###',
  '##.....##',
  '.......##',
  '......###',
  '.....###.',
  '....###..',
  '...###...',
  '...##....',
  '.........',
  '...##....',
  '...##....',
];
const CELL = 32;
const Q_X = 405 - (QUESTION[0].length * CELL) / 2;
const Q_Y = 328;
const Q_CELLS = QUESTION.flatMap((row, y) => [...row].map((mark, x) => ({ x, y, mark }))).filter(
  (cell) => cell.mark === '#',
);

/** 무늬 한 칸의 크기. 카드(810×1140)는 가로 81칸, 세로 114칸이다. */
const PITCH = 10;
const COLUMNS = 810 / PITCH;
const ROWS = 1140 / PITCH;
const CENTER_X = (COLUMNS - 1) / 2;
const CENTER_Y = (ROWS - 1) / 2;

const diamond = (x: number, y: number, cx: number, cy: number) => Math.abs(x - cx) + Math.abs(y - cy);

/** 러닝 소품: 운동화, 메달, 결승 깃발. 옆줄에 붙이며 대칭으로 함께 뒤집힌다. */
const SPRITES: { left: number; top: number; rows: string[] }[] = [
  {
    left: 14,
    top: 31,
    rows: ['..##.......', '..###......', '..#.##.....', '.##..###...', '###....###.', '##......###', '###########', '.#.#.#.#.#.'],
  },
  {
    left: 15,
    top: 43,
    rows: ['##...##', '.##.##.', '..###..', '.#####.', '##...##', '#..#..#', '#.###.#', '#..#..#', '##...##', '.#####.'],
  },
];
/** 결승선의 체크 깃발은 위쪽 장식 양옆에 둔다. */
const FLAG = ['##.#.#.#', '#.#.#.#.', '##.#.#.#', '#.#.#.#.', '#.......', '#.......', '#.......'];
SPRITES.push({ left: 25, top: 17, rows: FLAG });

const inSprite = (x: number, y: number) =>
  SPRITES.some(({ left, top, rows }) => rows[y - top]?.[x - left] === '#');
/** 소품 둘레는 비워 모양이 또렷하게 읽히게 한다. */
const nearSprite = (x: number, y: number) =>
  SPRITES.some(
    ({ left, top, rows }) => x >= left - 2 && x < left + rows[0].length + 2 && y >= top - 2 && y < top + rows.length + 2,
  );

/** 왼쪽 위 4분의 1만 정하고 상하좌우로 뒤집어 트럼프 카드처럼 대칭을 만든다. */
const inQuadrant = (x: number, y: number) => {
  const inset = Math.min(x, y);
  // 실선 · 점선 · 실선 · 마름모 띠 · 실선으로 겹친 테두리
  if (inset === 3) return x + y > 8;
  if (inset === 5) return (x + y) % 2 === 0;
  if (inset === 7) return x + y > 15;
  if (inset >= 8 && inset <= 10) return x + y > 19 && ((x + y) % 4 === 0 || (x - y + 400) % 4 === 0);
  if (inset === 11) return x + y > 22;
  if (inset < 13) return diamond(x, y, 6, 6) <= 1;

  // 위아래에 마주 보는 겹마름모 장식
  const medallion = diamond(x, y, CENTER_X, 22);
  if (medallion <= 1 || medallion === 3 || (medallion === 5 && (x + y) % 2 === 0) || medallion === 7) return true;
  if (medallion < 7) return false;
  if (medallion === 9) return (x + y) % 2 === 0;

  // 네 모서리의 꽃 모양과 옆줄의 작은 마름모
  const rosette = diamond(x, y, 20, 20);
  if (rosette === 0 || rosette === 2 || (rosette === 4 && (x + y) % 2 === 0)) return true;
  if (nearSprite(x, y)) return false;
  if (rosette <= 5) return false;

  // 가운데에서 뻗는 점선 빛줄기
  const dx = CENTER_X - x;
  const dy = CENTER_Y - y;
  const distance = Math.hypot(dx, dy);
  if (distance < 27 || Math.floor(distance / 2) % 2 === 0) return false;
  return [22.5, 45, 67.5].some((degree) => {
    const angle = (degree * Math.PI) / 180;
    return Math.abs(dx * Math.sin(angle) - dy * Math.cos(angle)) < 0.55;
  });
};

/** 빈 곳에 옅게 깔리는 잔점 */
const inGrain = (x: number, y: number) =>
  Math.min(x, y) >= 13 && (x + y) % 4 === 0 && x % 2 === 0 && !nearSprite(x, y);

const toPath = (test: (x: number, y: number) => boolean) =>
  Array.from({ length: ROWS }, (_, row) =>
    Array.from({ length: COLUMNS }, (_, column) =>
      test(Math.min(column, COLUMNS - 1 - column), Math.min(row, ROWS - 1 - row))
        ? `M${column * PITCH} ${row * PITCH}h${PITCH}v${PITCH}h-${PITCH}z`
        : '',
    ).join(''),
  ).join('');

const PATTERN = toPath(inQuadrant);
const RUNNING = toPath(inSprite);
const GRAIN = toPath((x, y) => inGrain(x, y) && !inQuadrant(x, y));

/** 공개 전 카드 뒷면: 차분한 색의 대칭 픽셀 무늬 위에 납작한 물음표와 로고를 둔다. */
export const SeasonCardBack = ({ decorative }: { decorative: boolean }): ReactElement => (
  <Back>
    <svg aria-hidden="true" focusable="false" viewBox="0 0 810 1140" width="100%">
      <rect width="810" height="1140" rx="56" fill="#0F1D36" />
      <defs>
        <linearGradient id="back-edge" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.36" />
          <stop offset="0.28" stopColor="#FFFFFF" stopOpacity="0.18" />
          <stop offset="0.68" stopColor="#FFFFFF" stopOpacity="0.12" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.26" />
        </linearGradient>
      </defs>
      <path d={GRAIN} fill="#5B9BC0" fillOpacity="0.1" shapeRendering="crispEdges" />
      <path d={PATTERN} fill="#5B9BC0" fillOpacity="0.24" shapeRendering="crispEdges" />
      <path d={RUNNING} fill="#7FB4D2" fillOpacity="0.36" shapeRendering="crispEdges" />
      <rect x="2.5" y="2.5" width="805" height="1135" rx="53.5" fill="none" stroke="url(#back-edge)" strokeWidth="4" />
      {/* 무늬 위에서도 물음표와 로고가 또렷하도록 둘레를 바탕색으로 비운다. */}
      <g shapeRendering="crispEdges" fill="#0F1D36">
        {Q_CELLS.map(({ x, y }) => (
          <rect key={`${x}-${y}`} x={Q_X + x * CELL - 24} y={Q_Y + y * CELL - 24} width={CELL + 48} height={CELL + 48} />
        ))}
        <rect x="210" y="755" width="390" height="85" />
      </g>
      <g shapeRendering="crispEdges">
        {Q_CELLS.map(({ x, y }) => (
          <rect key={`${x}-${y}`} x={Q_X + x * CELL} y={Q_Y + y * CELL} width={CELL} height={CELL} fill="#F7F9FB" />
        ))}
      </g>
      <image href={wordmark} x="215" y="762" width="380" height="70" opacity="0.6" preserveAspectRatio="xMidYMid meet" />
    </svg>
    {!decorative && <HiddenText>아직 공개되지 않은 러너 카드</HiddenText>}
  </Back>
);

const Back = styled.div({
  width: '100%',
  aspectRatio: '810 / 1140',
  '& svg': { display: 'block' },
});
