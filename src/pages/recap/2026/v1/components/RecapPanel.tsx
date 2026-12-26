import type { Theme } from '@emotion/react';
import styled from '@emotion/styled';
import type { ReactElement, ReactNode } from 'react';

import { HIGH_CONTRAST_SELECTOR } from '@/styles/highContrastStyles';

import { PANEL, RECAP_COLOR, RECAP_NUMBER_FONT } from '../palette';
import { SHORT_SCREEN } from './ui';

type RecapPanelProps = {
  /** 짧으면 한 줄, 길면 두 줄까지 */
  title: string;
  /** 구분선 아래의 설명 문장 */
  label: ReactNode;
  /** 안쪽 면 위쪽의 작은 소제목 */
  heading: string;
  /** 설명 아래 가운데에 두는 픽셀 그림 */
  art: ReactNode;
  /** 큰 숫자 대신 그래프를 담는 장표 */
  chart?: boolean;
  /** 큰 숫자나 그래프 */
  children: ReactNode;
  /** 아래에 이어지는 보조 정보 */
  after?: ReactNode;
};

/** 카드 틀 없이 배경 위에 가운데로 쌓는 장표: 제목 → 설명 → 픽셀 그림 → 큰 숫자나 그래프 → 보조 지표 */
export const RecapPanel = ({ title, label, heading, art, chart = false, children, after }: RecapPanelProps): ReactElement => (
  <Sheet>
    <Title data-step-heading="" tabIndex={-1}>
      {title}
    </Title>
    <Label>{label}</Label>
    <Art aria-hidden="true">{art}</Art>
    <Main data-chart={chart || undefined}>
      <MainHeading>{heading}</MainHeading>
      {children}
    </Main>
    {after}
  </Sheet>
);

export const PanelNumber = styled.p(({ theme }) => ({
  margin: 0,
  fontFamily: RECAP_NUMBER_FONT, letterSpacing: 0,
  fontWeight: 400,
  // "1,364일" 처럼 긴 값도 375px 폭에서 한 줄에 들어가는 크기
  fontSize: theme.pxToRem(58),
  lineHeight: 1,
  whiteSpace: 'nowrap',
  textAlign: 'center',
  [SHORT_SCREEN]: { fontSize: theme.pxToRem(42) },
  '&[data-long]': { fontSize: theme.pxToRem(58) },
}));

/** 설명 문장의 공통 서체 */
const subText = (theme: Theme) => ({
  fontSize: theme.pxToRem(16),
  fontWeight: 400,
  lineHeight: 1.5,
});

const Sheet = styled.section(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  width: '100%',
  paddingTop: theme.pxToRem(4),
  color: RECAP_COLOR.navy,
  textAlign: 'center',
  '& dl': {
    borderColor: PANEL.line,
    padding: `${theme.pxToRem(16)} 0`,
    marginTop: theme.pxToRem(28),
  },
  '& dl dt, & dl dd': { lineHeight: 1.2 },
  '& dl dd': { fontSize: theme.pxToRem(24), marginTop: theme.pxToRem(8) },
  '& dl > div + div': { borderColor: PANEL.line },
  '& ul': {
    border: 'none',
    background: 'none',
    padding: 0,
    marginTop: theme.pxToRem(24),
    color: RECAP_COLOR.navy,
  },
  '& ul li': { minHeight: theme.pxToRem(36), paddingBlock: 0, fontSize: theme.pxToRem(14) },
  '& ul li b': { fontSize: theme.pxToRem(16) },
  '& ul li + li': { borderColor: PANEL.line },
  [HIGH_CONTRAST_SELECTOR]: {
    '& dl, & dl > div + div, & ul li + li': { borderColor: RECAP_COLOR.navy },
  },
}));

const Title = styled.h1(({ theme }) => ({
  margin: 0,
  fontFamily: "'PaperlogyHeading', sans-serif",
  letterSpacing: '-0.02em',
  fontWeight: 500,
  fontSize: theme.pxToRem(30),
  lineHeight: 1.3,
  wordBreak: 'keep-all',
  // 제목에 적어 둔 줄바꿈은 그대로 지킨다.
  whiteSpace: 'pre-line',
  textWrap: 'balance',
  '&:focus': { outline: 'none' },
  [SHORT_SCREEN]: { fontSize: theme.pxToRem(26) },
}));

const Label = styled.p(({ theme }) => ({
  margin: `${theme.pxToRem(12)} 0 0`,
  color: RECAP_COLOR.muted,
  ...subText(theme),
  wordBreak: 'keep-all',
  textWrap: 'balance',
}));

const Art = styled.div(({ theme }) => ({
  display: 'flex',
  justifyContent: 'center',
  marginTop: theme.pxToRem(24),
  zoom: 1.3,
  [SHORT_SCREEN]: { zoom: 0.9, marginTop: theme.pxToRem(16) },
}));

const Main = styled.div(({ theme }) => ({
  display: 'grid',
  justifyItems: 'center',
  gap: theme.pxToRem(12),
  marginTop: theme.pxToRem(20),
  // 그래프는 가로를 모두 쓴다.
  '&[data-chart]': { justifyItems: 'stretch' },
}));

const MainHeading = styled.span(({ theme }) => ({
  ...subText(theme),
  fontWeight: 600,
}));
