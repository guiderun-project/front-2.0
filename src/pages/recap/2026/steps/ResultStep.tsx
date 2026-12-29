import { keyframes } from '@emotion/react';
import styled from '@emotion/styled';
import { useRef, useState, type CSSProperties, type ReactElement } from 'react';
import { useNavigate } from 'react-router-dom';

import { ANALYTICS_EVENT } from '@/api/core';
import { api } from '@/api/services';
import { HiddenText } from '@/components';
import { useToast } from '@/components/Toast';
import { useCheckWebview } from '@/hooks/useCheckWebview';
import { APP_PATH } from '@/router/path';
import { HIGH_CONTRAST_SELECTOR } from '@/styles/highContrastStyles';

import { toCardProperties } from '../analytics';
import { CardCanvas } from '../components/CardCanvas';
import { CardDialog, Chip } from '../components/CardZoom';
import {
  Chevron,
  Headline,
  PrimaryButton,
  REDUCED_MOTION,
  SecondaryButton,
  StepContent,
  StepFooter,
} from '../components/ui';
import { IconButton } from '../components/StoryFrame';
import { exportStoryPng } from '../card/renderStory';
import { downloadStory, readStoryImage, storySaveMode } from '../card/saveStory';
import { buildCardDescription, buildShareText, flattenReason } from '../logic/resultText';
import { RECAP_COLOR, RECAP_FONT, RECAP_GLOW } from '../palette';
import type { RunnerCard } from '../types';
import type { StepProps } from './types';

type Notice = { kind: 'ok' | 'error'; text: string } | null;

/** 아래에 깔린 카드가 비틀어진 정도. 카드마다 달라서 겹친 모양이 규칙적으로 보이지 않는다. */
const POSES = [
  { tilt: -5.5, x: -7, y: -8 },
  { tilt: 4, x: 8, y: -13 },
  { tilt: -2.5, x: -3, y: -18 },
];

const fileNameOf = (card: RunnerCard) => `grp-2026-recap-${card.typeId}.png`;

const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 클립보드 API 가 막힌 환경(비보안 컨텍스트 등)에서는 임시 입력창으로 복사한다.
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const done = document.execCommand('copy');
    area.remove();
    return done;
  }
};

export const ResultStep = ({ global, user, cards, onRestart, track }: StepProps): ReactElement => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { isWebview } = useCheckWebview();
  const dialog = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState<{ src: string; alt: string } | null>(null);
  const [selected, setSelected] = useState(0);
  const [busy, setBusy] = useState<'save' | 'share' | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  if (cards.length === 0) return <></>;
  const index = Math.min(selected, cards.length - 1);
  const card = cards[index];
  const multiple = cards.length > 1;
  const participant = (user?.attendance.length ?? 0) > 0;

  const select = (next: number) => {
    const clamped = (next + cards.length) % cards.length;
    setSelected(clamped);
    setNotice(null);
  };

  const save = async () => {
    const trackSave = (result: 'preview' | 'download_requested' | 'error') =>
      track(ANALYTICS_EVENT.RECAP_CARD_SAVED, { ...toCardProperties(card, cards.length), result });
    setBusy('save');
    setNotice(null);
    try {
      const blob = await exportStoryPng(card);
      const mode = storySaveMode(navigator.userAgent, isWebview, 'download' in HTMLAnchorElement.prototype);
      const source = mode === 'server' ? await api.recap.imagePost(blob).catch(() => null) : blob;
      if (mode === 'preview' || !source) {
        const src = await readStoryImage(blob);
        setPreview({ src, alt: buildCardDescription(card) });
        dialog.current?.showModal();
        trackSave('preview');
        return;
      }
      downloadStory(source, fileNameOf(card));
      trackSave('download_requested');
      showToast({ type: 'success', icon: 'check-lined', content: '이미지 다운로드를 요청했어요', placement: 'bottom', surface: 'light', duration: 1500 });
    } catch {
      trackSave('error');
      showToast({ type: 'error', icon: 'alert-circle-filled', content: '이미지를 저장하지 못했어요', placement: 'bottom', surface: 'light', duration: 1500 });
    } finally {
      setBusy(null);
    }
  };

  // 파일을 함께 보내면 링크 미리보기(OG 이미지)가 뜨지 않아, 문구와 링크만 보낸다.
  const share = async () => {
    setBusy('share');
    setNotice(null);
    const trackShare = (result: 'shared' | 'copied' | 'copy_failed' | 'aborted' | 'error') =>
      track(ANALYTICS_EVENT.RECAP_SHARE_CLICKED, { ...toCardProperties(card, cards.length), result });
    const text = buildShareText(card);
    const url = new URL(APP_PATH.RECAP_2026, window.location.origin).href;
    try {
      if (typeof navigator.share !== 'function') {
        // Web Share API 미지원 환경: 문구와 링크를 복사한다.
        const ok = await copyToClipboard(`${text}\n${url}`);
        trackShare(ok ? 'copied' : 'copy_failed');
        setNotice({
          kind: ok ? 'ok' : 'error',
          text: ok
            ? '이 브라우저는 바로 공유를 지원하지 않아 결과 문구와 링크를 복사했어요.'
            : '이 브라우저는 바로 공유를 지원하지 않아요. 이미지를 저장해서 공유해 주세요.',
        });
        return;
      }
      await navigator.share({ title: '2026 GrP Recap', text, url });
      trackShare('shared');
    } catch (error) {
      const aborted = error instanceof DOMException && error.name === 'AbortError';
      trackShare(aborted ? 'aborted' : 'error');
      if (!aborted) {
        setNotice({ kind: 'error', text: '공유하지 못했어요. 이미지를 저장한 뒤 직접 공유해 주세요.' });
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <StepContent>
        <Headline data-step-heading="" tabIndex={-1}>
          {multiple ? '나의 러너 카드 모두 보기' : participant ? '나의 러너 카드' : '나의 GrP 카드'}
        </Headline>
        {multiple && (
          // 낭독은 아래의 상태 안내가 맡는다
          <Counter aria-hidden="true">
            {cards.length}장 중 {index + 1}번째
          </Counter>
        )}

        <Deck>
          {cards.map((item, order) => {
            // 0 이 맨 위, 숫자가 클수록 아래에 깔린 카드
            const depth = (order - index + cards.length) % cards.length;
            const pose = POSES[order % POSES.length];
            return (
              <Layer
                aria-hidden="true"
                // 맨 앞 카드만 움직인다. 뒤의 카드는 각자의 자리에 가만히 놓여 있다.
                data-top={depth === 0 || undefined}
                key={item.typeId}
                style={
                  {
                    '--tilt': `${pose.tilt}deg`,
                    zIndex: cards.length - depth,
                    transform: depth === 0 ? 'none' : `translate(${pose.x}px, ${pose.y}px) rotate(${pose.tilt}deg)`,
                    filter: depth === 0 ? 'none' : `brightness(${1 - depth * 0.14})`,
                  } as CSSProperties
                }
              >
                <CardCanvas card={item} decorative scale={0.75} />
              </Layer>
            );
          })}
          {multiple && (
            <>
              <SideButton aria-label="이전 카드 보기" onClick={() => select(index - 1)} style={{ left: -26 }} type="button">
                <Chevron to="left" />
              </SideButton>
              <SideButton aria-label="다음 카드 보기" onClick={() => select(index + 1)} style={{ right: -26 }} type="button">
                <Chevron to="right" />
              </SideButton>
            </>
          )}
          <SaveSlot>
            <Chip disabled={busy !== null} onClick={save} type="button">
              {busy === 'save' ? '만드는 중...' : '이미지 저장하기'}
            </Chip>
            {!participant && global.hasRecruitingEvent && (
              <Chip
                onClick={() => {
                  track(ANALYTICS_EVENT.RECAP_CTA_CLICKED, { cta: 'next_event', step_id: 'result' });
                  navigate(APP_PATH.EVENTS);
                }}
                type="button"
              >
                다음 모임 보기
              </Chip>
            )}
          </SaveSlot>
        </Deck>

        <HiddenText role="status">
          {multiple ? `${cards.length}장 중 ${index + 1}번째 카드, ` : ''}
          {flattenReason(card.title)}
          {card.isPrimary ? ', 대표 카드' : ''}
        </HiddenText>

        {/* 화면에는 두지 않고 낭독에만 남기는 카드 내용 */}
        <HiddenText>{buildCardDescription(card)}</HiddenText>

        <div aria-live="polite" role="status" style={{ width: '100%' }}>
          {notice && <Message $error={notice.kind === 'error'}>{notice.text}</Message>}
        </div>
      </StepContent>
      <CardDialog aria-label="카드 이미지 저장" onClose={() => setPreview(null)} ref={dialog}>
        {preview && (
          <>
            <StoryImage alt={preview.alt} src={preview.src} />
            <SaveGuide>
              이미지를 길게 눌러 저장해 주세요.
              <br />
              저장이 안 되면 화면을 캡처하거나 앱 메뉴에서 다른 브라우저로 열어 주세요.
            </SaveGuide>
            <SecondaryButton onClick={() => dialog.current?.close()} type="button">
              닫기
            </SecondaryButton>
          </>
        )}
      </CardDialog>
      <StepFooter>
        <Row>
          <SecondaryButton
            onClick={() => {
              track(ANALYTICS_EVENT.RECAP_CTA_CLICKED, { cta: 'restart', step_id: 'result' });
              onRestart();
            }}
            type="button"
          >
            처음으로 돌아가기
          </SecondaryButton>
          <PrimaryButton disabled={busy !== null} onClick={share} type="button">
            공유하기
          </PrimaryButton>
        </Row>
      </StepFooter>
    </>
  );
};

// 살짝 비틀어진 채 천천히 올라와 거의 튀지 않고 눕는다.
const rise = keyframes({
  '0%': { translate: '0 48px', rotate: 'calc(var(--tilt) * 0.6)' },
  '70%': { translate: '0 -3px', rotate: 'calc(var(--tilt) * -0.04)' },
  '100%': { translate: '0 0', rotate: '0deg' },
});

const Deck = styled.div({
  position: 'relative',
  // 좌우 화살표가 카드를 거의 가리지 않도록 양옆을 28px 씩 비운다.
  width: 'min(calc(100vw - 56px), 345px, max(180px, calc((100dvh - 360px) * 0.71)))',
  aspectRatio: '810 / 1140',
  flexShrink: 0,
  // 위는 뒤에 겹친 카드가 삐져나올 자리, 아래는 저장 버튼 자리
  marginTop: 28,
  marginBottom: 48,
});

const Counter = styled.p(({ theme }) => ({
  // 두 글자의 행간을 빼고 눈에 보이는 간격이 제목과 12px 이 되게 당긴다.
  margin: `${theme.pxToRem(-11)} 0 0`,
  fontSize: theme.pxToRem(14),
  color: RECAP_COLOR.muted,
}));

const Layer = styled.div({
  position: 'absolute',
  inset: 0,
  borderRadius: '6.9% / 4.9%',
  boxShadow: RECAP_GLOW,
  '&[data-top]': { animation: `${rise} 1050ms cubic-bezier(0.33, 0.6, 0.25, 1)` },
  [REDUCED_MOTION]: { '&[data-top]': { animation: 'none' } },
});

const SideButton = styled(IconButton)({
  position: 'absolute',
  top: 'calc(50% - 22px)',
  zIndex: 10,
  width: 44,
  height: 44,
  padding: 0,
  // 어두운 배경과 색 카드 어디에서나 보이도록 밝은 원에 남색 화살표
  background: '#F4F7FB',
  color: '#101D3C',
  boxShadow: '0 4px 14px rgba(0, 0, 0, 0.45)',
  [HIGH_CONTRAST_SELECTOR]: { background: RECAP_COLOR.solid, color: RECAP_COLOR.navy },
});

const SaveSlot = styled.div(({ theme }) => ({
  position: 'absolute',
  top: `calc(100% + ${theme.spacing.md})`,
  left: 0,
  right: 0,
  display: 'flex',
  justifyContent: 'center',
  gap: theme.spacing.md,
}));

const StoryImage = styled.img({
  width: 'min(100%, 420px, max(180px, calc((100dvh - 200px) * 9 / 16)))',
  height: 'auto',
  flexShrink: 0,
  WebkitTouchCallout: 'default',
});

const SaveGuide = styled.p(({ theme }) => ({
  margin: 0,
  maxWidth: theme.pxToRem(360),
  fontFamily: RECAP_FONT,
  fontSize: theme.pxToRem(15),
  textAlign: 'center',
  wordBreak: 'keep-all',
}));

const Message = styled.p<{ $error: boolean }>(({ $error, theme }) => ({
  margin: 0,
  padding: theme.spacing.lg,
  border: `2px solid ${$error ? '#B8102A' : RECAP_COLOR.ink}`,
  background: RECAP_COLOR.white,
  color: $error ? '#B8102A' : RECAP_COLOR.ink,
  fontFamily: RECAP_FONT,
  fontSize: theme.pxToRem(14),
  fontWeight: 700,
}));

const Row = styled.div(({ theme }) => ({
  display: 'flex',
  // 버튼 글자는 줄바꿈하지 않는다. 글자를 키워 자리가 모자라면 버튼이 한 줄에 하나씩 쌓인다.
  flexWrap: 'wrap',
  gap: theme.spacing.md,
  '& > button': { flex: '1 1 9rem', width: 'auto', paddingInline: theme.spacing.md, whiteSpace: 'nowrap' },
}));
