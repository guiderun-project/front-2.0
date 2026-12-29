import { DAWN_SKY, FAR_BUILDINGS, LANES, NEAR_BUILDINGS, START_LINE, WINDOWS } from '../components/backdropShapes';
import { CELL, PILES, SHADE, SNOW, STRAYS, columnsOf, noise } from '../components/snowShapes';
import type { RunnerCard } from '../types';
import { CARD_HEIGHT, CARD_WIDTH, drawCard, ensureCardAssets } from './renderCard';

/** 인스타그램 스토리 비율 9:16. 위아래는 스토리의 계정·답장 영역이라 카드를 가운데에 둔다. */
const WIDTH = 1080;
const HEIGHT = 1920;
/** 배경 도형은 375px 화면 기준 좌표라 이 배율로 키운다. */
const UNIT = WIDTH / 375;
const GROUND = 72 * UNIT;
const TRACK = 36 * UNIT;
const CITY = 56 * UNIT;

const CARD_H = 1180;
const CARD_W = (CARD_H * CARD_WIDTH) / CARD_HEIGHT;
const CARD_TOP = 280;

type Ctx = CanvasRenderingContext2D;

const rect = (ctx: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
};

const drawSky = (ctx: Ctx) => {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  [0, 0.52, 0.78, 0.9, 1].forEach((stop, index) => sky.addColorStop(stop, DAWN_SKY[index]));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
};

const drawCity = (ctx: Ctx) => {
  ctx.save();
  ctx.translate(0, HEIGHT - GROUND - TRACK - CITY);
  ctx.scale(UNIT, UNIT);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  FAR_BUILDINGS.forEach((path) => ctx.fill(new Path2D(path)));
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  NEAR_BUILDINGS.forEach((path) => ctx.fill(new Path2D(path)));
  WINDOWS.forEach(([x, y]) => rect(ctx, 'rgba(255, 255, 255, 0.14)', x, y, 3, 3));
  ctx.restore();
};

const drawTrack = (ctx: Ctx) => {
  ctx.save();
  ctx.translate(0, HEIGHT - GROUND - TRACK);
  ctx.scale(UNIT, UNIT);
  rect(ctx, 'rgba(255, 255, 255, 0.05)', 0, 0, 375, 36);
  LANES.forEach((y) => rect(ctx, 'rgba(255, 255, 255, 0.14)', 0, y, 375, 1));
  START_LINE.forEach((cell) => rect(ctx, 'rgba(255, 255, 255, 0.18)', cell.x, cell.y, 4, 4));
  ctx.restore();
  rect(ctx, 'rgba(255, 255, 255, 0.04)', 0, HEIGHT - GROUND, WIDTH, GROUND);
};

/** 내리는 눈과 옅은 알갱이 */
const drawFlakes = (ctx: Ctx) => {
  ctx.fillStyle = '#FFFFFF';
  for (let index = 0; index < 85; index += 1) {
    ctx.globalAlpha = 0.18 + noise(index + 3) * 0.3;
    ctx.beginPath();
    ctx.arc(noise(index + 1) * WIDTH, noise(index + 2) * HEIGHT, 3 + noise(index + 4) * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let index = 0; index < 13000; index += 1) {
    ctx.globalAlpha = 0.03 + noise(index + 7) * 0.08;
    ctx.fillRect(noise(index + 8) * WIDTH, noise(index + 9) * HEIGHT, 2, 2);
  }
  ctx.globalAlpha = 1;
};

/** 지평선에 쌓인 눈 더미와 눈사람 */
const drawSnow = (ctx: Ctx) => {
  const base = HEIGHT - 110;
  const cell = CELL * UNIT;
  PILES.forEach((pile, index) => {
    const left = (pile.x / 100) * WIDTH;
    columnsOf(pile, index + 1, 1).forEach((cells, column) => {
      if (cells <= 0) return;
      rect(ctx, SNOW, left + column * cell, base - cells * cell, cell + 0.5, cells * cell);
      rect(ctx, SHADE, left + column * cell, base - cell, cell + 0.5, cell);
    });
  });
  STRAYS.forEach((stray) => rect(ctx, SNOW, (stray.x / 100) * WIDTH, base - cell * (stray.up + 1), cell, cell));

  const x = WIDTH - 170;
  ctx.fillStyle = SNOW;
  [
    [x, base - 44, 48],
    [x, base - 112, 32],
  ].forEach(([cx, cy, radius]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  });
  const ink = '#0C5B7D';
  rect(ctx, ink, x - 24, base - 86, 48, 9);
  [
    [-16, -126],
    [8, -126],
    [-6, -58],
    [-6, -30],
  ].forEach(([dx, dy]) => rect(ctx, ink, x + dx, base + dy, 9, 9));
  rect(ctx, ink, x, base - 108, 30, 9);
};

/** 결과 화면의 배경 위에 카드를 얹은 1080×1920 PNG 로 내보낸다. */
export const exportStoryPng = async (card: RunnerCard): Promise<Blob> => {
  await ensureCardAssets();
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('CANVAS_UNSUPPORTED');

  drawSky(ctx);
  drawCity(ctx);
  drawTrack(ctx);
  drawFlakes(ctx);
  drawSnow(ctx);

  const left = (WIDTH - CARD_W) / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 24;
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.roundRect(left + 2, CARD_TOP + 2, CARD_W - 4, CARD_H - 4, (56 * CARD_W) / 810);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(left, CARD_TOP);
  drawCard(ctx, card, CARD_W / CARD_WIDTH);
  ctx.restore();

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG_EXPORT_FAILED'))), 'image/png');
  });
};
