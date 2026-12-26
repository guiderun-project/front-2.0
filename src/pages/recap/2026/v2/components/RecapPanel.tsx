import type { Theme } from '@emotion/react';
import styled from '@emotion/styled';
import { useState, type CSSProperties, type ReactElement, type ReactNode } from 'react';

import { HIGH_CONTRAST_SELECTOR, highContrastBoundary } from '@/styles/highContrastStyles';

import { PANEL, RECAP_COLOR } from '../palette';
import { ArtToneContext } from './artTone';
import { GRAIN_TILE, makeGrainTile } from './grainTile';
import { SHORT_SCREEN } from './ui';

type RecapPanelProps = {
  /** 짧으면 한 줄, 길면 두 줄까지 */
  title: string;
  /** 구분선 아래의 설명 문장 */
  label: ReactNode;
  /** 안쪽 면 위쪽의 작은 소제목 */
  heading: string;
  /** 제목 오른쪽의 픽셀 그림 */
  art: ReactNode;
  /** 안쪽 면에 그래프를 담는 카드. 숫자 카드와 달리 내용 높이를 그대로 쓴다. */
  chart?: boolean;
  /** 밝은 안쪽 면: 큰 숫자나 그래프만 */
  children: ReactNode;
  /** 안쪽 면 아래, 카드 안에 이어지는 보조 정보 */
  after?: ReactNode;
};

/** 큰 제목 · 구분선 · 작은 라벨 · 큰 숫자를 담은 안쪽 면 순서의 정보 카드 */
export const RecapPanel = ({ title, label, heading, art, chart = false, children, after }: RecapPanelProps): ReactElement => {
  // 카드 색조를 지키도록 흰색 대신 옅은 하늘색 알갱이를 쓴다.
  const [grain] = useState(() => makeGrainTile({ density: 0.5, alpha: 0.16, color: [160, 218, 240] }));

  return (
  <Card style={{ '--grain': grain } as CSSProperties}>
    <Head>
      <Title data-long={(!title.includes('\n') && title.length > 9) || undefined} data-step-heading="" tabIndex={-1}>
        {title}
      </Title>
      <Art aria-hidden="true">{art}</Art>
    </Head>
    <Label>{label}</Label>
    <ArtToneContext.Provider value="onLight">
      <Inner data-number={chart ? undefined : ''}>
        <InnerHeading>{heading}</InnerHeading>
        {children}
      </Inner>
    </ArtToneContext.Provider>
    {after}
  </Card>
  );
};

export const PanelNumber = styled.p(({ theme }) => ({
  margin: 0,
  // 큰 숫자는 페이퍼로지. 올라가는 동안 폭이 흔들리지 않게 고정폭 숫자를 쓴다.
  fontFamily: "'PaperlogyNumber', sans-serif",
  fontVariantNumeric: 'tabular-nums',
  letterSpacing: '-0.02em',
  fontWeight: 700,
  // "1,364일" 처럼 긴 값도 375px 폭에서 한 줄에 들어가는 크기
  fontSize: theme.pxToRem(51),
  lineHeight: 1,
  whiteSpace: 'nowrap',
  textAlign: 'left',
  [SHORT_SCREEN]: { fontSize: theme.pxToRem(48) },
  '&[data-long]': { fontSize: theme.pxToRem(45) },
}));

/** 카드 안 설명 문장의 공통 서체 */
const subText = (theme: Theme) => ({
  fontSize: theme.pxToRem(16),
  fontWeight: 400,
  lineHeight: 1.45,
});

/** 화면마다 카드 높이가 들쭉날쭉하지 않도록 정한 기본 높이. 작은 화면에서는 남는 높이에 맞춘다. */
const CARD_HEIGHT = 'min(400px, calc(100dvh - 164px))';

const Card = styled.section(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  minHeight: CARD_HEIGHT,
  gap: theme.pxToRem(4),
  width: '100%',
  boxSizing: 'border-box',
  padding: theme.pxToRem(20),
  // 제목이 카드 윗변에 붙어 보이지 않게 위만 4px 더 둔다.
  paddingTop: theme.pxToRem(24),
  borderRadius: 24,
  background: PANEL.face,
  // 위쪽 3분의 1에만 남는 고운 알갱이. 글자 뒤, 카드 색 앞에 깐다.
  position: 'relative',
  isolation: 'isolate',
  '&::before': {
    content: '""',
    position: 'absolute',
    inset: 0,
    zIndex: -1,
    borderRadius: 'inherit',
    pointerEvents: 'none',
    backgroundImage: 'var(--grain)',
    // 타일을 절반 크기로 깔아 점 하나를 0.5px(고해상도 화면의 1픽셀)로 만든다.
    backgroundSize: `${GRAIN_TILE / 2}px ${GRAIN_TILE / 2}px`,
    maskImage: 'linear-gradient(180deg, #000 0%, rgba(0, 0, 0, 0.45) 18%, transparent 36%)',
  },
  // 안쪽 테두리 아래로, 섹션이 배경에서 떠 보이는 그림자를 둔다.
  boxShadow: `inset 0 0 0 1px ${PANEL.edge}, 0 28px 44px -14px rgba(0, 0, 0, 0.49), 0 10px 20px -6px rgba(0, 0, 0, 0.32)`,
  color: PANEL.text,
  textAlign: 'left',
  '& dl': {
    borderColor: PANEL.line,
    padding: `${theme.pxToRem(16)} 0 0`,
    marginTop: `calc(${theme.pxToRem(20)} - ${theme.pxToRem(4)})`,
    borderBottom: 'none',
  },
  '& dl dt, & dl dd': { lineHeight: 1.2 },
  '& dl dd': { fontSize: theme.pxToRem(20), marginTop: theme.pxToRem(8) },
  '& dl > div + div': { borderColor: PANEL.line, paddingLeft: theme.pxToRem(16) },
  '& dl dt': { color: PANEL.text },
  // 점선 목록과 같이 흰 면과 20px 띄운다. (카드의 gap 4px 포함)
  '& ul': {
    border: 'none',
    background: 'none',
    padding: 0,
    marginTop: `calc(${theme.pxToRem(20)} - ${theme.pxToRem(4)})`,
    color: PANEL.text,
  },
  '& ul li': { minHeight: theme.pxToRem(40), paddingBlock: 0, fontSize: theme.pxToRem(14) },
  '& ul li b': { fontSize: theme.pxToRem(16) },
  '& ul li + li': { borderColor: PANEL.line },
  [HIGH_CONTRAST_SELECTOR]: {
    background: RECAP_COLOR.solid,
    '&::before': { display: 'none' },
    boxShadow: 'none',
    color: RECAP_COLOR.navy,
    ...highContrastBoundary,
    '& h1, & dl dt, & ul': { color: RECAP_COLOR.navy },
  },
}));

const Head = styled.div(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  // 제목이 한 줄이어도 두 줄일 때와 같은 높이를 지켜 선 위치가 흔들리지 않는다.
  minHeight: theme.pxToRem(48),
  gap: theme.spacing.sm,
}));

// 제목이 한 줄에 더 들어가도록 그림은 4분의 3 크기로 둔다.
const Art = styled.div({ display: 'flex', justifyContent: 'flex-end', flexShrink: 0, zoom: 0.75 });

const Title = styled.h1(({ theme }) => ({
  margin: 0,
  flex: 1,
  minWidth: 0,
  fontFamily: "'PaperlogyHeading', sans-serif",
  letterSpacing: '-0.02em',
  fontWeight: 500,
  fontSize: theme.pxToRem(28),
  lineHeight: 1.25,
  color: PANEL.text,
  wordBreak: 'keep-all',
  // 제목에 적어 둔 줄바꿈은 그대로 지킨다.
  whiteSpace: 'pre-line',
  textWrap: 'balance',
  '&:focus': { outline: 'none' },
  // 긴 제목("우리가 함께 달린 날")도 375px 폭에서 한 줄에 들어간다.
  '&[data-long]': { fontSize: theme.pxToRem(25), letterSpacing: '-0.04em' },
}));

const Label = styled.p(({ theme }) => ({
  // 제목 ↔ 설명 12px. 카드의 gap 을 뺀 만큼만 더한다.
  margin: `calc(${theme.pxToRem(12)} - ${theme.pxToRem(4)}) 0 0`,
  // 제목보다 한 톤 옅게
  color: 'rgba(247, 249, 251, 0.8)',
  [HIGH_CONTRAST_SELECTOR]: { color: RECAP_COLOR.navy },
  ...subText(theme),
  wordBreak: 'keep-all',
}));

const InnerHeading = styled.span(({ theme }) => ({
  ...subText(theme),
  fontSize: theme.pxToRem(14),
  fontWeight: 600,
  color: PANEL.surface,
  [HIGH_CONTRAST_SELECTOR]: { color: RECAP_COLOR.navy },
}));

const Inner = styled.div(({ theme }) => ({
  display: 'grid',
  // 남는 높이는 모두 흰 면이 차지해서 카드가 비어 보이지 않게 한다.
  flex: `1 0 ${theme.pxToRem(120)}`,
  boxSizing: 'border-box',
  alignContent: 'space-between',
  gap: theme.pxToRem(12),
  padding: `${theme.pxToRem(14)} ${theme.pxToRem(16)} ${theme.pxToRem(12)}`,
  borderRadius: 16,
  background: PANEL.inner,
  color: PANEL.ink,
  // 카드의 gap 4px 을 더해 설명 문장과 20px
  marginTop: theme.pxToRem(16),
  // 숫자 면: 높이를 낮게 고정하고 숫자를 왼쪽에서 24px 떨어뜨린다.
  '&[data-number]': {
    // 글꼴의 내림 공간만큼 아래 여백을 덜 준다.
    paddingBottom: theme.pxToRem(10),
  },
  [HIGH_CONTRAST_SELECTOR]: {
    background: RECAP_COLOR.solid,
    color: RECAP_COLOR.navy,
    ...highContrastBoundary,
  },
}));
