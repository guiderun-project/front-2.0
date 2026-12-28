import styled from '@emotion/styled';
import {
  useCallback,
  useRef,
  type ReactElement,
  type ReactNode,
  useState,
} from 'react';

import { HiddenText } from '@/components';
import { HIGH_CONTRAST_SELECTOR, highContrastBoundaryStyle } from '@/styles/highContrastStyles';
import { getRecapFontStyle } from '../fonts';
import { RECAP_COLOR, RECAP_FONT, RECAP_LETTER_SPACING, RECAP_POINT_FONT } from '../palette';
import { Backdrop } from './Backdrop';
import { FooterSlotContext } from './footerSlot';
import { Grain } from './Grain';
import { SnowContext } from './snowContext';
import { StepTone, type ToneKey } from './StepTone';
import { StepTransition } from './StepTransition';

type StoryFrameProps = {
  /** 진행 표시에 쓰는 1부터의 현재 단계. 로딩 등 진행 표시가 없으면 null */
  stepNumber: number | null;
  stepCount: number;
  stepLabel: string;
  stepKey: ToneKey;
  canGoPrev: boolean;
  onPrev: () => void;
  onClose: () => void;
  /** 프로토타입 전용 도구 버튼 */
  tools?: ReactNode;
  /** 스크롤과 무관하게 화면 전체를 덮는 층 */
  overlay?: ReactNode;
  children: ReactNode;
};

/**
 * 스토리형 화면의 공통 틀. 진행 상태, 이전/닫기, 단계 전환 시 포커스 이동을 담당한다.
 * 모든 이동은 버튼으로만 한다. (스와이프 없음)
 */
export const StoryFrame = ({
  stepNumber,
  stepCount,
  stepLabel,
  stepKey,
  canGoPrev,
  onPrev,
  onClose,
  tools,
  overlay,
  children,
}: StoryFrameProps): ReactElement => {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [footerSlot, setFooterSlot] = useState<HTMLDivElement | null>(null);
  const [stepFonts, setStepFonts] = useState(() => ({ stepKey, style: getRecapFontStyle() }));
  // 화면이 표시된 뒤 로드된 글꼴은 다음 단계에서만 사용한다.
  if (stepFonts.stepKey !== stepKey) {
    setStepFonts({ stepKey, style: getRecapFontStyle() });
  }

  const level = stepNumber !== null && stepCount > 1 ? (stepNumber - 1) / (stepCount - 1) : null;
  const [snow, setSnow] = useState({ level: 0, from: 0 });
  // 대기 화면(level 없음)에서는 직전 높이를 기억해 다음 화면에서 이어서 쌓는다.
  if (level !== null && level !== snow.level) {
    setSnow({ level, from: snow.level });
  }

  // 다음 화면의 제목이 붙는 순간 초점을 옮긴다. 첫 화면에서는 옮기지 않는다.
  const moved = useRef(false);
  const focusHeading = useCallback((node: HTMLDivElement | null) => {
    if (!node || !moved.current) return;
    moved.current = false;
    node.querySelector<HTMLElement>('[data-step-heading]')?.focus({ preventScroll: true });
  }, []);
  const handleExited = () => {
    moved.current = true;
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  };

  return (
    <Root style={stepFonts.style}>
      <StepTone step={stepKey} />
      <Backdrop />
      <Grain />
      <Header>
        <Toolbar>
          <NavButton
            aria-label="이전 단계로 이동"
            disabled={!canGoPrev}
            onClick={onPrev}
            type="button"
          >
            <NavIcon d="M15 6l-6 6 6 6" />
          </NavButton>
          <Brand>
            <span aria-hidden="true">♥</span> GrP RECAP
          </Brand>
          <ToolGroup>
            {tools}
            <NavButton aria-label="닫기" onClick={onClose} type="button">
              <NavIcon d="M6 6l12 12M18 6L6 18" />
            </NavButton>
          </ToolGroup>
        </Toolbar>
        {stepNumber !== null && (
          <Progress aria-label="진행 단계">
            {Array.from({ length: stepCount }, (_, index) => (
              <Segment
                $done={index < stepNumber}
                aria-current={index + 1 === stepNumber ? 'step' : undefined}
                key={index}
              >
                <HiddenText>
                  {index + 1}단계{index + 1 === stepNumber ? ' (현재)' : index < stepNumber ? ' (완료)' : ''}
                </HiddenText>
              </Segment>
            ))}
          </Progress>
        )}
      </Header>
      <Announce aria-live="polite" role="status">
        {stepNumber !== null ? `전체 ${stepCount}단계 중 ${stepNumber}단계, ${stepLabel}` : stepLabel}
      </Announce>
      <Body ref={bodyRef}>
        <SnowContext.Provider value={snow}>
          <StepTransition onExited={handleExited} stepKey={stepKey}>
            <FooterSlotContext.Provider value={footerSlot && { element: footerSlot, fontStyle: stepFonts.style }}>
              <StepSlot ref={focusHeading} style={stepFonts.style}>{children}</StepSlot>
            </FooterSlotContext.Provider>
          </StepTransition>
        </SnowContext.Provider>
      </Body>
      {/* 하단 버튼은 전환 모션 바깥의 고정된 자리에 그린다 */}
      <div ref={setFooterSlot} />
      {overlay}
    </Root>
  );
};

const Root = styled.div({
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  height: '100dvh',
  overflow: 'hidden',
  fontFamily: RECAP_FONT,
  letterSpacing: RECAP_LETTER_SPACING,
  lineHeight: 1.5,
  // 버튼과 입력 요소는 기본적으로 글꼴을 물려받지 않는다.
  '& button, & input, & select, & textarea': { fontFamily: RECAP_FONT, letterSpacing: 'inherit', lineHeight: 1.5 },
  color: RECAP_COLOR.navy,
});

const Header = styled.header(({ theme }) => ({
  position: 'relative',
  zIndex: 3,
  padding: `max(${theme.spacing.lg}, env(safe-area-inset-top)) ${theme.spacing['2xl']} ${theme.spacing.s}`,
}));

const Progress = styled.ol(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing.s,
  margin: 0,
  padding: 0,
  listStyle: 'none',
}));

const Segment = styled.li<{ $done: boolean }>(({ $done, theme }) => ({
  flex: 1,
  height: theme.pxToRem(4),
  borderRadius: 999,
  background: $done ? RECAP_COLOR.cyan : RECAP_COLOR.line,
  [HIGH_CONTRAST_SELECTOR]: $done
    ? {}
    : { background: 'transparent', ...highContrastBoundaryStyle(theme) },
}));

const Toolbar = styled.div(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: theme.spacing.sm,
  minHeight: theme.pxToRem(44),
}));

const ToolGroup = styled.div(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.sm,
}));

const Brand = styled.span(({ theme }) => ({
  marginRight: 'auto',
  marginLeft: theme.spacing.lg,
  fontFamily: RECAP_POINT_FONT, letterSpacing: 0,
  fontWeight: 700,
  fontSize: theme.pxToRem(16),
  whiteSpace: 'nowrap',
  '& span': { color: RECAP_COLOR.brandText },
}));

export const IconButton = styled.button(({ theme }) => {
  const focusRing = {
    outline: `4px solid ${RECAP_COLOR.cyan}`,
    outlineOffset: theme.pxToRem(2),
  };

  return {
    display: 'grid',
    placeItems: 'center',
    minWidth: theme.pxToRem(44),
    minHeight: theme.pxToRem(44),
    padding: `0 ${theme.spacing.md}`,
    border: 'none',
    borderRadius: theme.radius.full,
    background: RECAP_COLOR.white,
    color: RECAP_COLOR.ink,
    fontFamily: RECAP_FONT,
    fontSize: theme.pxToRem(14),
    fontWeight: 700,
    cursor: 'pointer',
    '&:disabled': { opacity: 0.35, cursor: 'not-allowed' },
    '&:focus-visible': focusRing,
    [HIGH_CONTRAST_SELECTOR]: {
      ...highContrastBoundaryStyle(theme),
      '&:focus-visible': focusRing,
    },
  };
});

/** 뒤로·닫기 아이콘. 24px, 둥근 2.2px 선 */
const NavIcon = ({ d }: { d: string }): ReactElement => (
  <svg aria-hidden="true" fill="none" height="24" viewBox="0 0 24 24" width="24">
    <path d={d} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" />
  </svg>
);

// 아이콘은 24px 이고 누르는 영역은 44px 다. 바깥 여백으로 아이콘 끝을 본문 선에 맞춘다.
const NavButton = styled.button(({ theme }) => ({
  display: 'grid',
  placeItems: 'center',
  width: theme.pxToRem(44),
  height: theme.pxToRem(44),
  margin: `0 ${theme.pxToRem(-10)}`,
  padding: 0,
  border: 'none',
  borderRadius: theme.radius.full,
  background: 'transparent',
  color: RECAP_COLOR.navy,
  cursor: 'pointer',
  // 첫 화면처럼 갈 곳이 없어도 흰색 그대로 둔다.
  '&:disabled': { cursor: 'default' },
  '&:focus-visible': { outline: `4px solid ${RECAP_COLOR.cyan}` },
}));

const StepSlot = styled.div({ display: 'flex', flexDirection: 'column', flex: '1 0 auto', fontFamily: RECAP_FONT });

const Announce = styled.p({
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
});

const Body = styled.div({
  position: 'relative',
  zIndex: 1,
  display: 'flex',
  flexDirection: 'column',
  flex: '1 1 auto',
  minHeight: 0,
  overflowY: 'auto',
  overscrollBehavior: 'contain',
});
