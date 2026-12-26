import styled from '@emotion/styled';
import { useContext } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { HiddenText } from '@/components';
import { HIGH_CONTRAST_SELECTOR, highContrastBoundary } from '@/styles/highContrastStyles';
import { RECAP_COLOR, RECAP_FONT, RECAP_POINT_FONT } from '../palette';
import { popIn, useCountUp } from './motion';
import { FooterSlotContext } from './footerSlot';
import { SnowDrift } from './SnowDrift';

/** 작은 화면(iPhone SE 급)에서 한 화면에 담기 위한 조건 */
export const SHORT_SCREEN = '@media (max-height: 740px)';
export const REDUCED_MOTION = '@media (prefers-reduced-motion: reduce)';

/** 단계 본문. 남는 높이를 채워 하단 버튼을 화면 아래에 붙인다. */
export const StepContent = styled.div(({ theme }) => ({
  position: 'relative',
  zIndex: 1,
  // 스크롤은 StoryFrame 의 Body 가 맡는다. 큰 글자에서 하단 버튼이 본문을 밀어내지 않도록 줄어들지 않는다.
  flex: '1 0 auto',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: theme.spacing.lg,
  padding: `${theme.spacing.s} ${theme.spacing['2xl']}`,
  // 내용이 화면보다 길면 위에서부터 보이도록 safe 를 붙인다.
  justifyContent: 'safe center',
  textAlign: 'center',
  color: RECAP_COLOR.navy,
  '& > *': {
    flexShrink: 0,
    maxWidth: '100%',
  },
}));

const Footer = styled.footer(({ theme }) => ({
  '--footer-top': theme.spacing.sm,
  position: 'relative',
  zIndex: 2,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing.md,
  padding: `${theme.spacing.sm} ${theme.spacing['2xl']} max(${theme.spacing.lg}, env(safe-area-inset-bottom))`,
  // 눈이 초점 테두리를 가리지 않게 버튼에 초점이 있을 때는 옅게 한다.
  '&:has(:focus-visible) [data-snow]': { opacity: 0.3 },
}));

/** 하단 버튼 영역. 진행할수록 버튼 위에 눈이 쌓인다. */
export const StepFooter = ({ children }: { children: ReactNode }): ReactElement | null => {
  const slot = useContext(FooterSlotContext);
  if (!slot) return null;

  return createPortal(
    <Footer>
      <SnowDrift />
      {children}
    </Footer>,
    slot,
  );
};

/** 서비스 배지처럼 연한 브랜드 면의 알약 라벨 */
export const Eyebrow = styled.p(({ theme }) => ({
  '&::before': { content: '"❄\\FE0E" / ""', marginRight: theme.pxToRem(6) },
  alignSelf: 'center',
  margin: 0,
  padding: `${theme.pxToRem(6)} ${theme.pxToRem(14)}`,
  borderRadius: theme.radius.full,
  background: RECAP_COLOR.skyBlue,
  color: RECAP_COLOR.ink,
  fontFamily: RECAP_FONT,
  fontWeight: 700,
  fontSize: theme.pxToRem(13),
  [SHORT_SCREEN]: { display: 'none' },
}));

export const Headline = styled.h1(({ theme }) => ({
  margin: 0,
  fontFamily: RECAP_FONT, letterSpacing: '-0.02em',
  fontWeight: 800,
  fontSize: theme.pxToRem(26),
  lineHeight: 1.35,
  [SHORT_SCREEN]: { fontSize: theme.pxToRem(22) },
  color: RECAP_COLOR.navy,
  overflowWrap: 'anywhere',
  wordBreak: 'keep-all',
  '&:focus': { outline: 'none' },
}));

export const Lead = styled.p(({ theme }) => ({
  margin: 0,
  fontFamily: RECAP_FONT,
  fontSize: theme.pxToRem(16),
  fontWeight: 700,
  lineHeight: 1.5,
  [SHORT_SCREEN]: { fontSize: theme.pxToRem(14) },
  color: RECAP_COLOR.muted,
  overflowWrap: 'anywhere',
  wordBreak: 'keep-all',
}));

export const Strong = styled.strong({
  color: RECAP_COLOR.accent,
  fontWeight: 700,
});

/** 홈 화면의 "200KM"처럼 포인트 서체 + 브랜드 색으로 키운 숫자 */
export const BigNumber = styled.span({
  display: 'inline-block',
  margin: '0 0.06em',
  color: RECAP_COLOR.brandText,
  fontFamily: RECAP_POINT_FONT, letterSpacing: 0,
  fontWeight: 700,
  fontSize: '1.3em',
  lineHeight: 1,
  verticalAlign: '-0.06em',
});

const buttonBase = (theme: { spacing: Record<string, string>; radius: Record<string, string>; pxToRem: (n: number) => string }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.spacing.md,
  width: '100%',
  minHeight: theme.pxToRem(52),
  padding: `${theme.spacing.md} ${theme.spacing['2xl']}`,
  border: 'none',
  borderRadius: theme.radius.md,
  fontFamily: RECAP_FONT,
  fontSize: theme.pxToRem(18),
  fontWeight: 700,
  wordBreak: 'keep-all' as const,
  cursor: 'pointer',
  transition: 'transform 120ms ease',
  '&:focus-visible': {
    outline: `4px solid ${RECAP_COLOR.cyan}`,
    outlineOffset: theme.pxToRem(3),
  },
  '&:active:not(:disabled)': { transform: 'scale(0.98)' },
  '&:disabled': { opacity: 0.55, cursor: 'not-allowed' },
  [REDUCED_MOTION]: { transition: 'none' },
});

export const PrimaryButton = styled.button(({ theme }) => ({
  ...buttonBase(theme),
  background: RECAP_COLOR.primary,
  color: RECAP_COLOR.onPrimary,
}));

/**
 * 디자인 시스템의 보조 버튼: 연한 브랜드 면 + 브랜드 글자색, 18px SemiBold, 모서리 12px.
 * 밝은 지평선 위에서도 글자가 읽히도록 연한 면 아래에 바탕색을 한 겹 깐다.
 */
export const SecondaryButton = styled.button(({ theme }) => ({
  ...buttonBase(theme),
  minHeight: theme.pxToRem(48),
  padding: `${theme.spacing.md} ${theme.spacing.xl}`,
  background: `linear-gradient(${theme.color.bg['brand-soft']}, ${theme.color.bg['brand-soft']}), ${theme.color.bg.default}`,
  color: theme.color.text.brand,
  fontWeight: 600,
  lineHeight: 1.48,
  letterSpacing: '-0.022em',
  [HIGH_CONTRAST_SELECTOR]: { ...highContrastBoundary },
}));

export const Appear = styled.div({
  animation: `${popIn} 520ms both`,
  [REDUCED_MOTION]: { animation: 'none' },
});

type CountProps = { value: number; suffix?: string };

/** 시각적으로는 올라가는 숫자, 스크린리더에는 최종 값만 전달한다. */
export const CountUp = ({ value, suffix = '' }: CountProps): ReactElement => {
  const shown = useCountUp(value);
  return (
    <>
      <span aria-hidden="true">
        {shown.toLocaleString('ko-KR')}
        {suffix}
      </span>
      <HiddenText>
        {value.toLocaleString('ko-KR')}
        {suffix}
      </HiddenText>
    </>
  );
};

/** 이전·다음 화살표. 글꼴에 기호가 없어도 보이도록 그림으로 그린다. */
export const Chevron = ({ to }: { to: 'left' | 'right' }): ReactElement => (
  <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d={to === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
  </svg>
);

/** 화면 제목 아래의 설명 문장. 본문 서체를 쓴다. */
export const Statement = styled.p(({ theme }) => ({
  margin: 0,
  fontFamily: RECAP_FONT,
  fontSize: theme.pxToRem(17),
  fontWeight: 500,
  lineHeight: 1.5,
  color: RECAP_COLOR.navy,
  overflowWrap: 'anywhere',
  wordBreak: 'keep-all',
  [SHORT_SCREEN]: { fontSize: theme.pxToRem(15) },
  '& strong': { fontWeight: 700 },
}));

/** 화면에서 가장 크게 보여주는 숫자나 이름 */
export const Hero = styled.p(({ theme }) => ({
  margin: 0,
  fontFamily: RECAP_POINT_FONT, letterSpacing: 0,
  fontWeight: 800,
  fontSize: theme.pxToRem(56),
  lineHeight: 1.1,
  color: RECAP_COLOR.brandText,
  [SHORT_SCREEN]: { fontSize: theme.pxToRem(44) },
}));

/** 점선 사이에 두 값을 나란히 보여준다. */
export const StatPair = ({ items }: { items: { label: string; value: ReactNode }[] }): ReactElement => (
  // 긴 항목명("올해 가장 많이 만난 파트너")이 있으면 그 칸을 넓혀 한 줄에 담는다.
  <Stats data-wide-last={(items.length === 2 && items[1].label.length > 12) || undefined}>
    {items.map(({ label, value }) => (
      <div key={label}>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </Stats>
);

const Stats = styled.dl(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  '&[data-wide-last]': { gridTemplateColumns: '2fr 3fr' },
  wordBreak: 'keep-all',
  width: '100%',
  margin: 0,
  padding: `${theme.spacing.md} 0`,
  borderTop: `1px dashed ${RECAP_COLOR.line}`,
  borderBottom: `1px dashed ${RECAP_COLOR.line}`,
  '& > div + div': { borderLeft: `1px dashed ${RECAP_COLOR.line}` },
  '& dt': { fontSize: theme.pxToRem(14), color: RECAP_COLOR.muted },
  '& dd': { margin: 0, fontFamily: RECAP_FONT, fontWeight: 700, fontSize: theme.pxToRem(22) },
}));

/** 다음 화면으로 넘어가는 버튼 */
export const NextButton = ({ children, onClick }: { children: ReactNode; onClick: () => void }): ReactElement => (
  <PrimaryButton onClick={onClick} type="button">
    {children}
  </PrimaryButton>
);

/** 기록 화면의 [이전][다음] */
export const StepNav = ({ onPrev, onNext }: { onPrev: () => void; onNext: () => void }): ReactElement => (
  <NavRow>
    <SecondaryButton onClick={onPrev} type="button">
      이전
    </SecondaryButton>
    <NextButton onClick={onNext}>다음</NextButton>
  </NavRow>
);

const NavRow = styled.div(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: '1fr 1.6fr',
  alignItems: 'stretch',
  gap: theme.spacing.md,
}));
