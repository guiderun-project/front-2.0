import styled from '@emotion/styled';
import {
  useEffect,
  useRef,
  type ReactElement,
  type ReactNode,
  useState,
} from 'react';

import { HiddenText } from '@/components';
import { RECAP_COLOR, RECAP_FONT, RECAP_LETTER_SPACING, RECAP_POINT_FONT } from '../palette';
import { Backdrop } from './Backdrop';
import { Grain } from './Grain';
import { Chevron } from './ui';
import { SnowContext } from './snowContext';
import { StepTone, type ToneKey } from './StepTone';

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
  const isFirstRender = useRef(true);

  const level = stepNumber !== null && stepCount > 1 ? (stepNumber - 1) / (stepCount - 1) : null;
  const [snow, setSnow] = useState({ level: 0, from: 0 });
  // 대기 화면(level 없음)에서는 직전 높이를 기억해 다음 화면에서 이어서 쌓는다.
  if (level !== null && level !== snow.level) {
    setSnow({ level, from: snow.level });
  }

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const heading = bodyRef.current?.querySelector<HTMLElement>('[data-step-heading]');
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
    heading?.focus({ preventScroll: false });
  }, [stepKey]);

  return (
    <Root>
      <StepTone step={stepKey} />
      <Backdrop />
      <Grain />
      <Header>
        <Toolbar>
          <IconButton
            aria-label="이전 단계로 이동"
            disabled={!canGoPrev}
            onClick={onPrev}
            type="button"
          >
            <Chevron to="left" />
          </IconButton>
          <Brand>
            <span aria-hidden="true">♥</span> GrP RECAP
          </Brand>
          <ToolGroup>
            {tools}
            <IconButton aria-label="닫기" onClick={onClose} type="button">
              <span aria-hidden="true">✕</span>
            </IconButton>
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
        <SnowContext.Provider value={snow}>{children}</SnowContext.Provider>
      </Body>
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
  marginLeft: theme.spacing.sm,
  fontFamily: RECAP_POINT_FONT, letterSpacing: 0,
  fontWeight: 700,
  fontSize: theme.pxToRem(16),
  whiteSpace: 'nowrap',
  '& span': { color: RECAP_COLOR.brandText },
}));

export const IconButton = styled.button(({ theme }) => ({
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
  '&:focus-visible': {
    outline: `4px solid ${RECAP_COLOR.cyan}`,
    outlineOffset: theme.pxToRem(2),
  },
}));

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
