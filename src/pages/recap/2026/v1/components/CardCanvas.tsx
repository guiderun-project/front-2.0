import { useEffect, useRef, type ReactElement } from 'react';

import { CARD_HEIGHT, CARD_WIDTH, drawCard, ensureCardAssets } from '../card/renderCard';
import { buildCardDescription } from '../logic/resultText';
import type { RunnerCard } from '../types';
import { SeasonCardBack } from './SeasonCardBack';

type CardCanvasProps = {
  /** null 이면 공개 전 카드 뒷면 */
  card: RunnerCard | null;
  /** 1 = 1080 × 1520. 미리보기는 0.5, 갤러리는 0.25 */
  scale?: number;
  className?: string;
  decorative?: boolean;
};

/** 저장 이미지와 같은 drawCard 로 그린 미리보기 */
export const CardCanvas = ({ card, scale = 0.5, className, decorative = false }: CardCanvasProps): ReactElement => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    const ctx = ref.current?.getContext('2d');
    if (!ctx || !card) return;
    void ensureCardAssets().then(() => {
      if (cancelled) return;
      ctx.clearRect(0, 0, CARD_WIDTH * scale, CARD_HEIGHT * scale);
      drawCard(ctx, card, scale);
    });
    return () => {
      cancelled = true;
    };
  }, [card, scale]);

  if (!card) return <SeasonCardBack decorative={decorative} />;

  return (
    <canvas
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : buildCardDescription(card)}
      className={className}
      height={Math.round(CARD_HEIGHT * scale)}
      ref={ref}
      role={decorative ? undefined : 'img'}
      style={{ width: '100%', height: 'auto', aspectRatio: '810 / 1140', display: 'block' }}
      width={Math.round(CARD_WIDTH * scale)}
    />
  );
};
