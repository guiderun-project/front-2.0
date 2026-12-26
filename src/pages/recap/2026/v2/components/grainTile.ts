/** 타일 하나의 한 변(px). 무작위 점이라 이어 붙여도 반복이 드러나지 않는다. */
export const GRAIN_TILE = 256;

type GrainOptions = {
  /** 점이 찍히는 칸의 비율 */
  density: number;
  /** 점의 가장 진한 불투명도. 점마다 이 값 안에서 달라진다. */
  alpha: number;
  color?: [number, number, number];
};

/** 점 하나가 CSS 1px 인 알갱이를 뿌린 타일. background-image 값으로 돌려준다. */
export const makeGrainTile = ({ density, alpha, color = [255, 255, 255] }: GrainOptions): string => {
  const canvas = document.createElement('canvas');
  canvas.width = GRAIN_TILE;
  canvas.height = GRAIN_TILE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return 'none';
  const image = ctx.createImageData(GRAIN_TILE, GRAIN_TILE);
  for (let i = 0; i < image.data.length; i += 4) {
    if (Math.random() > density) continue;
    image.data.set(color, i);
    image.data[i + 3] = Math.random() * 255 * alpha;
  }
  ctx.putImageData(image, 0, 0);
  return `url("${canvas.toDataURL()}")`;
};
