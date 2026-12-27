/** 버튼 위 눈 더미의 도형. 화면과 저장 이미지가 함께 쓴다. */

/** 눈 픽셀 한 칸(px). 눈사람과 같은 격자 느낌을 낸다. */
export const CELL = 3;
export const SNOW = '#FFFFFF';
/** 바닥 줄만 살짝 어둡게 해서 픽셀 덩어리의 두께가 보이게 한다. */
export const SHADE = '#D5E4F0';

/** 0 이상 1 미만의 고정 난수. 렌더마다 같은 자리에 쌓이도록 인덱스로만 만든다. */
export const noise = (seed: number) => {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
};

/** 버튼 위 눈 더미. 간격·폭·높이를 일부러 제각각으로 둔다. x 는 왼쪽 위치(%), width 는 칸 수 */
export const PILES = [
  { x: 0, width: 19, tall: 6 },
  { x: 17, width: 5, tall: 1 },
  { x: 23, width: 10, tall: 3 },
  { x: 43, width: 27, tall: 5 },
  { x: 69, width: 4, tall: 1 },
  { x: 77, width: 13, tall: 3 },
  { x: 90, width: 11, tall: 5 },
];

/** 더미의 칸별 높이. 둥근 윤곽에 들쭉날쭉한 흔들림을 더한다. */
export const columnsOf = (pile: (typeof PILES)[number], seed: number, level: number) => {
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
export const STRAYS = Array.from({ length: 12 }, (_, index) => ({
  x: noise(index + 41) * 99,
  up: noise(index + 77) > 0.82 ? 2 : 0,
}));

