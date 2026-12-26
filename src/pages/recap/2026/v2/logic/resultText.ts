import type { CardStat, RunnerCard } from '../types';

export const flattenReason = (text: string): string => text.replace(/\n/g, ' ');

const statText = (stat: CardStat) => `${stat.label} ${stat.value}`;

export const buildStatsText = (card: RunnerCard): string =>
  [card.main, card.sub].filter((stat): stat is CardStat => stat !== null).map(statText).join(' · ');

/** 결과 이미지와 동일한 내용을 텍스트로 제공한다. 회원과 파트너의 실명은 포함하지 않는다. */
export const buildCardDescription = (card: RunnerCard): string =>
  `2026 GrP 러너 카드 ${flattenReason(card.title)}. ${card.reason} ${buildStatsText(card)}.`;

export const buildShareText = (card: RunnerCard): string =>
  [
    `2026 GrP RECAP · 나의 러너 카드는 "${flattenReason(card.title)}"`,
    card.reason,
    buildStatsText(card),
    '#가이드런 #GrP2026Recap',
  ].join('\n');
