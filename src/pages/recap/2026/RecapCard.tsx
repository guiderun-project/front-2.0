import { useEffect, useState } from 'react';
import styled from '@emotion/styled';
import { keyframes } from '@emotion/react';
import { HiddenText, Icon } from '@/components';
import { useContrastMode } from '@/styles/useContrastMode';
import { useColorMode } from '@/styles/useColorMode';
import {
  HIGH_CONTRAST_SELECTOR,
  highContrastDisabled,
} from '@/styles/highContrastStyles';
import type { RecapUser } from './aggregate';
import { renderCard, cardText } from './artwork';
import type { Design } from './types';
import mystery from './assets/mystery.svg';

type CardProps = {
  user: RecapUser;
  design: Design;
  reveal: boolean;
  position: number;
  count: number;
  onChange: (index: number) => void;
  restart: () => void;
};
export function RecapCard({
  user,
  design,
  reveal,
  position,
  count,
  onChange,
  restart,
}: CardProps) {
  const { contrastMode } = useContrastMode();
  const { colorMode } = useColorMode();
  const polarity = contrastMode === 'high' ? colorMode : undefined;
  const [rendered, setAsset] = useState<{
    file: File;
    url: string;
    key: string;
  }>();
  const key = design.id + polarity;
  const asset = rendered?.key === key ? rendered : undefined;
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [message, setMessage] = useState('');
  const [manual, setManual] = useState(false);
  const description = cardText(design, user);
  function change(index: number) {
    setFailed(false);
    setManual(false);
    setMessage('');
    setAsset(undefined);
    onChange(index);
  }
  useEffect(() => {
    let active = true;
    let url: string | undefined;
    renderCard(design, user, polarity)
      .then((file) => {
        if (!active) return;
        url = URL.createObjectURL(file);
        setAsset({ file, url, key });
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [user, design, polarity, retry, key]);
  function download() {
    if (!asset) return;
    try {
      const link = document.createElement('a');
      link.href = asset.url;
      link.download = asset.file.name;
      link.click();
      setMessage('이미지 다운로드를 요청했어요.');
    } catch {
      setMessage('카드를 길게 누르거나 우클릭해 저장해 주세요.');
    }
  }
  async function share() {
    if (!asset) return;
    try {
      const files = [asset.file];
      if (!navigator.share || !navigator.canShare?.({ files })) {
        setMessage('이 브라우저에서는 이미지를 저장한 뒤 공유해 주세요.');
        return;
      }
      await navigator.share({ files });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError'))
        setMessage('공유하지 못했어요. 이미지를 저장해 공유해 주세요.');
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(description);
      setMessage('결과를 복사했어요.');
    } catch {
      setManual(true);
      setMessage('아래 결과를 선택해 복사해 주세요.');
    }
  }
  return (
    <>
      <Preview data-reveal={reveal}>
        {failed ? (
          <div role="alert">
            카드 이미지를 만들지 못했어요.
            <br />
            <button
              onClick={() => {
                setFailed(false);
                setRetry((n) => n + 1);
              }}
            >
              다시 시도
            </button>
          </div>
        ) : asset ? (
          <Figure data-reveal={reveal}>
            {reveal && <img src={mystery} alt="" />}
            <img src={asset.url} alt="" />
          </Figure>
        ) : (
          <span role="status">카드를 그리고 있어요…</span>
        )}
      </Preview>
      <HiddenText>
        모임 참여 {user.participationCount}회, 함께 달린 파트너{' '}
        {user.uniquePartnerCount}명
      </HiddenText>
      {count > 1 && (
        <Picker role="group" aria-label="러너 카드 선택">
          <button
            aria-label="이전 카드"
            onClick={() => change((position + count - 1) % count)}
          >
            <Icon icon="chevron-left-lined" />
          </button>
          <strong>
            {position + 1} / {count}
          </strong>
          <button
            aria-label="다음 카드"
            onClick={() => change((position + 1) % count)}
          >
            <Icon icon="chevron-right-lined" />
          </button>
        </Picker>
      )}
      <Transcript>
        <summary>카드 내용 읽기</summary>
        <p>{description}</p>
      </Transcript>
      {!reveal && (
        <Actions>
          <div>
            <button className="primary" disabled={!asset} onClick={download}>
              <Icon icon="download-lined" />
              이미지 저장하기
            </button>
            <button disabled={!asset} onClick={share}>
              <Icon icon="share-lined" />
              공유하기
            </button>
          </div>
          <div>
            <button onClick={copy}>결과 텍스트 복사하기</button>
            <button onClick={restart}>처음부터 다시 보기</button>
          </div>
          <span role="status">{message}</span>
          {manual && (
            <textarea
              readOnly
              aria-label="카드 결과"
              rows={5}
              value={description}
              onFocus={(e) => e.currentTarget.select()}
            />
          )}
        </Actions>
      )}
    </>
  );
}

const Transcript = styled.details(({ theme }) => ({
  fontSize: theme.pxToRem(15),
  fontWeight: 600,
  summary: {
    cursor: 'pointer',
    textDecoration: 'underline',
    padding: theme.spacing.s,
  },
  p: { whiteSpace: 'pre-line', paddingBlock: theme.spacing.md },
}));
const Preview = styled.div({
  position: 'relative',
  display: 'grid',
  placeItems: 'center',
  marginInline: 'auto',
  '[role=alert] button': {
    minHeight: '2.75rem',
    fontWeight: 700,
    textDecoration: 'underline',
  },
  width: 'min(100%, max(14rem, 30dvh))',
  aspectRatio: '9/16',
  '&[data-reveal=true]': {
    width: 'min(121%,100vw,max(16rem, 48dvh))',
    aspectRatio: '1/1',
    marginInline: 0,
  },
});
const flip = keyframes({
  '0%,20%': { transform: 'perspective(900px) rotateY(180deg)' },
  '100%': { transform: 'perspective(900px) rotateY(0)' },
});
const Figure = styled.div(({ theme }) => ({
  position: 'absolute',
  inset: 0,
  img: {
    display: 'block',
    width: '100%',
    height: '100%',
    borderRadius: theme.radius.lg,
  },
  '&[data-reveal=true]': {
    [HIGH_CONTRAST_SELECTOR]: {
      animation: 'none',
      'img:first-of-type': { display: 'none' },
    },
    transformStyle: 'preserve-3d',
    animation: `${flip} .9s ease-out both`,
    img: {
      position: 'absolute',
      inset: 0,
      objectFit: 'cover',
      backfaceVisibility: 'hidden',
    },
    'img:first-of-type': { objectFit: 'contain', transform: 'rotateY(180deg)' },
    'img:last-of-type': { clipPath: 'inset(1.45% 10.6% 1% 11.5% round 5%)' },
  },
}));
const Picker = styled.div(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 'min(1.25rem, 5vw)',
  maxWidth: '100%',
  fontFamily: 'Galmuri11, sans-serif',
  button: {
    width: 'min(2.75rem,16vw)',
    height: 'min(2.75rem,16vw)',
    border: '2px solid',
    borderRadius: theme.radius.full,
    background: 'var(--paper)',
  },
}));
const Actions = styled.div(({ theme }) => ({
  width: '100%',
  fontWeight: 700,
  div: {
    display: 'flex',
    justifyContent: 'space-evenly',
    gap: theme.spacing.md,
    flexWrap: 'wrap',
  },
  button: {
    minHeight: theme.pxToRem(44),
    fontSize: theme.pxToRem(15),
    '&:disabled': { opacity: 0.5, ...highContrastDisabled },
  },
  'div:first-of-type button': {
    minHeight: theme.pxToRem(54),
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    flex: '1 1 auto',
    maxWidth: '100%',
    fontSize: theme.pxToRem(17),
    border: '2px solid var(--ink)',
    borderRadius: theme.radius.md,
    background: 'var(--paper)',
    padding: theme.spacing.lg,
    boxShadow: '0 3px var(--ink)',
  },
  'div:first-of-type .primary': {
    width: 'auto',
    background: 'var(--action)',
    color: 'var(--on-action)',
  },
  'div+div': { marginTop: theme.spacing.md },
  span: { display: 'block', fontSize: theme.pxToRem(15) },
  textarea: { width: '100%' },
}));
