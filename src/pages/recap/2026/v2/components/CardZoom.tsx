import styled from '@emotion/styled';
import { useRef, useState, type CSSProperties, type ReactElement } from 'react';

import { RECAP_COLOR, RECAP_FONT } from '../palette';
import type { RunnerCard } from '../types';
import { CardCanvas } from './CardCanvas';
import { SecondaryButton } from './ui';

type CardZoomProps = {
  card: RunnerCard;
  className?: string;
  style?: CSSProperties;
};

/**
 * 카드 아래의 '크게 보기' 버튼과 확대 창. 부모는 position: relative 여야 한다.
 * 네이티브 dialog 를 써서 초점 가두기, Esc 닫기, 닫은 뒤 초점 복귀를 브라우저에 맡긴다.
 */
export const CardZoom = ({ card, className, style }: CardZoomProps): ReactElement => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const show = () => {
    setOpen(true);
    dialog.current?.showModal();
  };

  return (
    <>
      {/* 카드 탭은 마우스·터치 전용 지름길이라 낭독과 탭 순서에서 뺀다 */}
      <Trigger aria-hidden="true" className={className} onClick={show} style={style} tabIndex={-1} type="button" />
      <Chips>
        <ZoomChip aria-haspopup="dialog" onClick={show} type="button">
          <svg aria-hidden="true" focusable="false" height="16" viewBox="0 0 24 24" width="16">
            <path d="M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13ZM15.5 15.5 21 21M10.5 8v5M8 10.5h5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
          </svg>
          크게 보기
        </ZoomChip>
      </Chips>
      <Dialog aria-label={`${card.title.replace('\n', ' ')} 카드 크게 보기`} onClose={() => setOpen(false)} ref={dialog}>
        {open && (
          <>
            <Frame>
              <CardCanvas card={card} scale={1} />
            </Frame>
            <SecondaryButton autoFocus onClick={() => dialog.current?.close()} type="button">
              닫기
            </SecondaryButton>
          </>
        )}
      </Dialog>
    </>
  );
};

export const Chip = styled.button(({ theme }) => ({
  minHeight: theme.pxToRem(36),
  padding: `0 calc(${theme.spacing.md} + ${theme.pxToRem(4)})`,
  border: 'none',
  borderRadius: 999,
  background: RECAP_COLOR.primary,
  color: RECAP_COLOR.onPrimary,
  fontFamily: RECAP_FONT,
  fontSize: theme.pxToRem(13),
  fontWeight: 700,
  whiteSpace: 'nowrap',
  cursor: 'pointer',
  '&:disabled': { opacity: 0.5, cursor: 'default' },
  '&:focus-visible': { outline: `3px solid ${RECAP_COLOR.cyan}`, outlineOffset: 2 },
}));

const Chips = styled.div(({ theme }) => ({
  position: 'absolute',
  top: `calc(100% + ${theme.spacing.md})`,
  left: '50%',
  transform: 'translateX(-50%)',
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  gap: theme.spacing.sm,
  width: 'max-content',
  maxWidth: 'calc(100vw - 32px)',
}));

const ZoomChip = styled(Chip)(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing.s,
  border: `1px solid ${RECAP_COLOR.line}`,
  background: RECAP_COLOR.white,
  color: RECAP_COLOR.ink,
}));

const Trigger = styled.button({
  position: 'absolute',
  inset: 0,
  zIndex: 1,
  padding: 0,
  border: 'none',
  borderRadius: '6.9% / 4.9%',
  background: 'transparent',
  cursor: 'zoom-in',
});

const Dialog = styled.dialog(({ theme }) => ({
  boxSizing: 'border-box',
  width: '100%',
  maxWidth: '100%',
  height: '100dvh',
  maxHeight: '100dvh',
  margin: 0,
  padding: theme.spacing.lg,
  border: 'none',
  background: RECAP_COLOR.solid,
  color: RECAP_COLOR.ink,
  overflow: 'auto',
  '&[open]': {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'safe center',
    gap: theme.spacing.lg,
  },
}));

const Frame = styled.div({
  flexShrink: 0,
  width: 'min(100%, 420px, calc((100dvh - 110px) * 0.71))',
  '& canvas': { display: 'block' },
});
