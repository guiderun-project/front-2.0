import { resolveHighContrastColor, type ColorMode } from '@/styles/tokens';
import type { RecapUser } from './aggregate';
import type { Design } from './types';
import { cloud, illustration } from './pixels';

export const cardText = (design: Design, u: RecapUser) =>
  [
    'GrP / 2026 RECAP',
    design.title,
    design.reason(u).replace('\n', ' '),
    `모임 참여 ${u.participationCount}회 · 함께 달린 파트너 ${u.uniquePartnerCount}명`,
  ].join('\n');

async function decode(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

export async function renderCard(
  design: Design,
  u: RecapUser,
  contrast?: ColorMode,
) {
  const ink = contrast
    ? resolveHighContrastColor('text.primary', contrast)
    : '#0b1530';
  const paper = contrast
    ? resolveHighContrastColor('bg.default', contrast)
    : '#fbfdff';
  const [art, puff] = await Promise.all([
    decode(
      illustration(design.id, false, 5, contrast ? { ink, paper } : undefined),
    ),
    decode(cloud),
    document.fonts.load('700 80px Galmuri11', design.title),
    document.fonts.load('700 40px Pretendard', '모임 참여'),
  ]);
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const blue = contrast ? ink : '#006bd2';
  const cyan = contrast ? ink : '#00d5f5';
  ctx.imageSmoothingEnabled = false;
  const gradient = ctx.createLinearGradient(0, 0, 0, 1920);
  gradient.addColorStop(0, design.sky[0]);
  gradient.addColorStop(1, design.sky[1]);
  ctx.fillStyle = contrast ? paper : gradient;
  ctx.fillRect(0, 0, 1080, 1920);
  if (!contrast) {
    ctx.drawImage(puff, 125, 233, 161, 66);
    ctx.drawImage(puff, 735, 1622, 182, 74);
    for (const [i, [x, y, size]] of [
      [590, 169, 5],
      [882, 242, 7],
      [806, 325, 7],
      [355, 359, 5],
      [183, 1714, 7],
      [356, 1598, 7],
      [922, 1597, 5],
      [649, 1767, 6],
    ].entries()) {
      ctx.fillStyle = [
        '#fff',
        '#ffec35',
        '#00b8fa',
        '#fff',
        '#00b8fa',
        '#ffec35',
        '#fff',
        '#00b8fa',
      ][i];
      ctx.fillRect(x - size / 2, y - 3 * size, size, 6 * size);
      ctx.fillRect(x - 3 * size, y - size / 2, 6 * size, size);
      ctx.fillStyle = paper;
      ctx.fillRect(x - size, y - size, size * 2, size * 2);
    }
  }
  const panel = (offset: number, color: string) => {
    ctx.beginPath();
    ctx.roundRect(135 + offset, 450 + offset, 810, 1020, 46);
    ctx.fillStyle = color;
    ctx.fill();
  };
  if (!contrast) panel(14, cyan);
  panel(0, paper);
  ctx.lineWidth = 8;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = (
    value: string,
    y: number,
    size: number,
    pixel = true,
    color = ink,
    x = 540,
    maxWidth = 700,
  ) => {
    ctx.font = `700 ${size}px ${pixel ? 'Galmuri11' : 'Pretendard'}, sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, maxWidth);
  };
  label('GrP  /  2026 RECAP', 529, 36, true, blue);
  label(design.title, 650, 99);
  ctx.drawImage(art, 216, 718, 648, 324);
  design
    .reason(u)
    .split('\n')
    .forEach((row, i) => {
      const y = 1108 + i * 57;
      const parts = row.split(/(\d+(?:명|번|년|주|개)?)/);
      ctx.font = '700 42px Pretendard, sans-serif';
      const widths = parts.map((part) => ctx.measureText(part).width);
      const total = widths.reduce((a, b) => a + b);
      ctx.save();
      ctx.translate(540, y);
      ctx.scale(Math.min(1, 704 / total), 1);
      let left = -total / 2;
      parts.forEach((part, j) => {
        label(part, 0, 42, false, j % 2 ? blue : ink, left + widths[j] / 2);
        left += widths[j];
      });
      ctx.restore();
    });
  ctx.fillStyle = cyan;
  for (let x = 199; x < 885; x += 18) ctx.fillRect(x, 1229, 6, 5);
  for (let y = 1280; y < 1415; y += 18) ctx.fillRect(537, y, 5, 6);
  label('모임 참여', 1296, 36, false, ink, 350);
  label('함께 달린 파트너', 1296, 36, false, ink, 730);
  label(u.participationCount + '회', 1380, 80, true, ink, 350, 320);
  label(u.uniquePartnerCount + '명', 1380, 80, true, ink, 730, 320);
  return new Promise<File>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(
              new File([blob], `GrP-2026-${design.id}.png`, {
                type: 'image/png',
              }),
            )
          : reject(new Error('PNG unavailable')),
      'image/png',
    ),
  );
}
