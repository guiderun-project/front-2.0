type CardColor = {
  /** 위에서 아래로 아주 조금만 짙어지는 면 색 */
  from: string;
  to: string;
  /** 제목·설명·구분선에 쓰는 글자색 */
  ink: string;
  /** 픽셀 아이콘의 색. '#', '+', '-' 칸 순서이며 세 가지를 넘기지 않는다. */
  pixel: readonly [string, string, string];
  /** 안쪽 면과 그 위의 글자 */
  panel: string;
  panelInk: string;
};

const BLACK = '#0B0F12';
const IVORY = '#FDF6E3';

/** 모든 카드의 안쪽 면은 같은 아이보리다. */
const face = (from: string, to: string, ink: string, pixel: CardColor['pixel'], panelInk: string): CardColor => ({
  from,
  to,
  ink,
  pixel,
  panel: IVORY,
  panelInk,
});

/**
 * 레퍼런스의 선명한 단색과 차분한 어두운 색 일곱 가지. 그라데이션은 거의 단색으로 보일 만큼만 준다.
 * 픽셀 아이콘은 면 색과 같은 계열의 짙은 색·밝은 색만 써서 면에서 튀지 않게 한다.
 * 저장 이미지(canvas)에서도 쓰여 CSS 변수 대신 값을 직접 적는다.
 */
const FACE = {
  orange: face('#FF8426', '#FA7414', BLACK, ['#6B2A00', '#FFE3C2', '#B24E00'], '#5C2600'),
  red: face('#FF6640', '#FA5630', BLACK, ['#66150A', '#FFDDD2', '#A92C14'], '#8A1C02'),
  sky: face('#66BEF9', '#54B0F2', BLACK, ['#0E3A63', '#E3F3FF', '#22699F'], '#0A2340'),
  teal: face('#0B5A61', '#074C52', IVORY, ['#E3F4F0', '#8CC8C3', '#4E9A9B'], '#075056'),
  sand: face('#F6D985', '#F1CF72', BLACK, ['#5E4700', '#FFF5D6', '#A88416'], '#523F00'),
  silver: face('#CDD6DA', '#BFCACF', BLACK, ['#2C3C45', '#F1F5F6', '#5F767F'], '#233038'),
  gunmetal: face('#283640', '#1E2A32', IVORY, ['#E6EDF0', '#A7BAC4', '#637D8B'], '#233038'),
} satisfies Record<string, CardColor>;

/** 카드마다의 색과 아이콘. 키는 RunnerCard.art. 함께 발급되기 쉬운 카드끼리는 다른 색을 준다. */
export const CARD_STYLES: Record<string, { color: CardColor; icon: string }> = Object.fromEntries(
  (
    [
      ['A00', 'gunmetal', 'mvp'], ['A01', 'red', 'star'], ['A02', 'orange', 'race-mate'], ['A03', 'teal', 'super-trainer'],
      ['A04', 'orange', 'race-collector'], ['A05', 'silver', 'shoe'], ['A06', 'sand', 'stamp'], ['A07', 'silver', 'sprout'],
      ['A08', 'gunmetal', 'romantic'], ['A09', 'sky', 'loop'], ['A10', 'teal', 'chain'],
      ['B01', 'gunmetal', 'routine'], ['B02', 'silver', 'weekday-regular'], ['B03', 'sky', 'quad'],
      ['B04-spring', 'sky', 'season-spring'], ['B04-summer', 'sand', 'season-summer'], ['B04-autumn', 'orange', 'season-autumn'], ['B04-winter', 'gunmetal', 'season-winter'],
      ['B05', 'red', 'notebook'], ['B06', 'teal', 'monthbars'],
      ['C01', 'sand', 'onboarding-expert'], ['C02', 'red', 'perfect-breath'], ['C03', 'sand', 'connection-collector'], ['C04', 'teal', 'wide-network'],
      ['C05', 'sky', 'best-friend'], ['C06', 'orange', 'duo'], ['C07', 'sand', 'knot'], ['C08', 'silver', 'bib'],
      ['E01', 'teal', 'veteran'], ['E02', 'silver', 'discovery'],
      ['F03', 'orange', 'door'], ['F04', 'sand', 'hourglass'], ['F05', 'teal', 'badge'], ['F06', 'silver', 'seed'],
    ] as const
  ).map(([art, color, icon]) => [art, { color: FACE[color], icon }]),
);
