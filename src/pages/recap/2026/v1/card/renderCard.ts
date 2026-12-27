import type { RunnerCard } from '../types';
import { CARD_STYLES } from './cardColors';
import { ICON_SIZE, drawTypeIcon } from '../../typeIcons';

/** 저장 이미지는 배경 없이 카드만 담는다. 둥근 모서리 바깥은 투명하다. */
export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1520;

const FONT = '"Pretendard", sans-serif';
const FONT_POINT = '"Mona12", sans-serif';
const FONT_NUMBER = '"GalmuriMain", "Mona12", sans-serif';
const TRACKING = -0.011; // em. 화면의 -0.18px(16px 기준)과 같은 비율

// 아래 좌표(810×1140)로 그린 뒤 저장 크기에 맞춰 키운다.
const CARD_W = 810;
const CARD_H = 1140;
const CARD_ZOOM = CARD_WIDTH / CARD_W;
const CARD_X = 0;
const CARD_Y = 0;

/** 렌더 전에 폰트가 모두 준비됐는지 확인한다. 저장 시 폰트 폴백을 막기 위해 필수. */
export const ensureCardAssets = async (): Promise<void> => {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.all([
    document.fonts.load('700 80px "Pretendard"', '가나다0123456789GrP'),
    document.fonts.load('400 40px "Pretendard"', '가나다0123456789'),
    document.fonts.load('700 80px "Mona12"', '가나다GrPMV0123456789'),
    document.fonts.load('400 80px "Mona12"', '회명번일'),
    document.fonts.load('400 80px "GalmuriMain"', '0123456789'),
  ]);
  await document.fonts.ready;
};

type Ctx = CanvasRenderingContext2D;

/** 글자 크기에 비례한 자간을 적용한다. (지원하지 않는 환경에서는 기본 자간) */
const setFont = (ctx: Ctx, weight: number, size: number, family = FONT) => {
  ctx.font = `${weight} ${size}px ${family}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = family === FONT ? `${(TRACKING * size).toFixed(2)}px` : '0px';
};

const roundedRect = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};

const fitFont = (
  ctx: Ctx,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
  weight: string,
  family = FONT,
): number => {
  let size = startSize;
  while (size > minSize) {
    setFont(ctx, Number(weight), size, family);
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  setFont(ctx, Number(weight), size, family);
  return size;
};

/** 명시적 줄바꿈을 존중하고, 너무 긴 줄은 어절 → 글자 순서로 줄바꿈한다. */
export const wrapText = (ctx: Ctx, text: string, maxWidth: number): string[] => {
  const lines: string[] = [];
  text.split('\n').forEach((segment) => {
    let current = '';
    segment.split(' ').forEach((word) => {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
        return;
      }
      if (current) lines.push(current);
      current = '';
      let chunk = '';
      [...word].forEach((char) => {
        if (ctx.measureText(chunk + char).width > maxWidth && chunk) {
          lines.push(chunk);
          chunk = char;
        } else {
          chunk += char;
        }
      });
      current = chunk;
    });
    lines.push(current);
  });
  return lines;
};

const PAD = 64;
const INNER_X = 52;
const INNER_Y = 524;
const INNER_H = CARD_H - INNER_Y - 60;
const TEXT_X = INNER_X + 48;

const fillRounded = (ctx: Ctx, color: string, x: number, y: number, w: number, h: number, r: number) => {
  ctx.fillStyle = color;
  roundedRect(ctx, x, y, w, h, r);
  ctx.fill();
};

/** 왼쪽 위와 오른쪽 아래에만 빛이 걸리는 옅은 외곽선 */
const drawEdge = (ctx: Ctx) => {
  const edge = ctx.createLinearGradient(CARD_X, CARD_Y, CARD_X + CARD_W, CARD_Y + CARD_H);
  edge.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  edge.addColorStop(0.28, 'rgba(255, 255, 255, 0.18)');
  edge.addColorStop(0.68, 'rgba(255, 255, 255, 0.12)');
  edge.addColorStop(1, 'rgba(255, 255, 255, 0.4)');
  ctx.strokeStyle = edge;
  ctx.lineWidth = 4;
  roundedRect(ctx, CARD_X + 2.5, CARD_Y + 2.5, CARD_W - 5, CARD_H - 5, 53.5);
  ctx.stroke();
};

/** 색 카드의 윗부분: 큰 제목과 구분선 */
const drawCardTop = (ctx: Ctx, { title, art, reason }: RunnerCard) => {
  const { color } = CARD_STYLES[art];
  const titleWidth = CARD_W - PAD * 2 - ICON_SIZE - 24;
  const surface = ctx.createLinearGradient(CARD_X, CARD_Y, CARD_X + CARD_W * 0.35, CARD_Y + CARD_H);
  surface.addColorStop(0, color.from);
  surface.addColorStop(1, color.to);
  ctx.fillStyle = surface;
  roundedRect(ctx, CARD_X, CARD_Y, CARD_W, CARD_H, 56);
  ctx.fill();
  drawEdge(ctx);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color.ink;
  setFont(ctx, 700, 96, FONT_POINT);
  let lines = wrapText(ctx, title, titleWidth);
  if (lines.length > 2) {
    setFont(ctx, 700, 72, FONT_POINT);
    lines = wrapText(ctx, title, titleWidth);
  }
  lines.slice(0, 2).forEach((line, index) => {
    ctx.fillText(line, CARD_X + PAD, CARD_Y + (lines.length > 1 ? 152 + index * 112 : 208));
  });

  ctx.globalAlpha = 0.45;
  ctx.fillStyle = color.ink;
  ctx.fillRect(CARD_X + PAD, CARD_Y + 320, CARD_W - PAD * 2, 3);
  ctx.globalAlpha = 1;

  // 선정 이유는 제목 아래에 가볍게, 두 줄까지
  ctx.fillStyle = color.ink;
  let size = 40;
  let text: string[] = [];
  do {
    setFont(ctx, 400, size);
    text = wrapText(ctx, reason, CARD_W - PAD * 2);
    size -= 2;
  } while (text.length > 2 && size > 28);
  text.slice(0, 2).forEach((line, index) => {
    ctx.fillText(line, CARD_X + PAD, CARD_Y + 400 + index * 56);
  });
};

/** 밝은 안쪽 면에는 유형의 근거 수치만 1~2개 둔다. */
const drawCardBody = (ctx: Ctx, card: RunnerCard) => {
  const left = CARD_X + TEXT_X;
  const width = CARD_W - TEXT_X * 2;
  const { main, sub } = card;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = CARD_STYLES[card.art].color.panelInk;

  // 긴 라벨은 두 줄로 나눠 둔다. 수치가 하나면 안쪽 면의 가운데에 크게 둔다.
  const labels = main.label.split('\n');
  const extra = (labels.length - 1) * 64;
  const labelY = sub ? 614 : 726 - extra / 2;
  labels.forEach((line, index) => {
    fitFont(ctx, line, width, 48, 36, '600');
    ctx.fillText(line, left, CARD_Y + labelY + index * 64);
  });
  // 짧은 값("4년")만 유난히 커 보이지 않도록 크기를 고정한다. 넘칠 때만 줄인다.
  fitFont(ctx, main.value, width, 153, 94, '400', FONT_NUMBER);
  ctx.fillText(main.value, left, CARD_Y + (sub ? 796 : 930 + extra / 2));

  if (sub) {
    ctx.fillRect(left, CARD_Y + 886, width, 3);
    fitFont(ctx, sub.label, width - 270, 46, 32, '600');
    ctx.fillText(sub.label, left, CARD_Y + 998);
    ctx.textAlign = 'right';
    fitFont(ctx, sub.value, 250, 124, 70, '400', FONT_NUMBER);
    ctx.fillText(sub.value, CARD_X + CARD_W - TEXT_X, CARD_Y + 1022);
    ctx.textAlign = 'left';
  }
};

/**
 * 카드 한 장을 그린다. 화면 미리보기와 PNG 저장이 모두 이 함수를 쓰므로 결과가 같다.
 * scale 1 = 1080 × 1520.
 */
export const drawCard = (ctx: Ctx, card: RunnerCard, scale = 1): void => {
  ctx.save();
  ctx.scale(scale, scale);

  ctx.scale(CARD_ZOOM, CARD_ZOOM);
  drawCardTop(ctx, card);
  fillRounded(ctx, CARD_STYLES[card.art].color.panel, CARD_X + INNER_X, CARD_Y + INNER_Y, CARD_W - INNER_X * 2, INNER_H, 40);
  const { color, icon } = CARD_STYLES[card.art];
  drawTypeIcon(ctx, icon, CARD_X + CARD_W - PAD, CARD_Y + 278, color.pixel);
  drawCardBody(ctx, card);
  ctx.restore();
};

/** 1080×1920 PNG 로 내보낸다. */
export const exportCardPng = async (card: RunnerCard): Promise<Blob> => {
  await ensureCardAssets();
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('CANVAS_UNSUPPORTED');
  drawCard(ctx, card, 1);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG_EXPORT_FAILED'))), 'image/png');
  });
};
