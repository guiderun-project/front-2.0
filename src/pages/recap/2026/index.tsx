import { useRef } from 'react';
import styled from '@emotion/styled';
import { Global, keyframes } from '@emotion/react';
import { Link } from 'react-router-dom';
import { HiddenText, Icon, PageLayout } from '@/components';
import { APP_PATH } from '@/router/path';
import { HIGH_CONTRAST_SELECTOR } from '@/styles/highContrastStyles';
import { RecapScene, Runners } from './RecapScene';
import { RecapCard } from './RecapCard';
import { useRecap, titles } from './useRecap';
import { Controls } from './Controls';
import { cloud, heartIcon } from './pixels';
import horizon from './assets/horizon.svg';

export default function Recap2026Page() {
  const {
    heading,
    steps,
    step,
    setStep,
    edition,
    index,
    user,
    preview,
    position,
    setPosition,
    current,
    settings,
    apply,
    title,
    error,
    data,
    cards,
    last,
    restart,
    nextLabel,
  } = useRecap();
  const swipe = useRef<{ x: number; y: number } | null>(null);
  return (
    <PageLayout background="gradient.bg.brand-main">
      <Global
        styles={{
          '@font-face': {
            fontFamily: 'Galmuri11',
            src: 'url(/fonts/galmuri/Galmuri11-Bold.woff2) format("woff2")',
            fontWeight: 700,
            fontDisplay: 'swap',
          },
        }}
      />
      <Shell>
        <Sky
          aria-hidden="true"
          data-intro={step === 1}
          style={
            step === 6 && current
              ? { backgroundImage: `linear-gradient(${current.sky.join(',')})` }
              : undefined
          }
        >
          <div />
          <div />
          <div />
          <div />
        </Sky>
        <Header>
          <div>
            {index > 0 ? (
              <button
                aria-label="이전 단계"
                onClick={() => setStep(steps[index - 1])}
              >
                <Icon icon="chevron-left-lined" size={26} />
              </button>
            ) : null}
            <b>
              <img src={heartIcon} alt="" />
              GrP RECAP
            </b>
            <Controls
              value={{
                ...settings,
                step,
                preview: preview ? current.id : '',
                fail: false,
              }}
              apply={apply}
              titles={titles}
            />
            <Link to={APP_PATH.HOME} aria-label="리캡 닫고 홈으로">
              <Icon icon="close-lined" size={26} />
            </Link>
          </div>
          {step > 0 && (
            <Progress aria-hidden="true">
              {steps.map((s, i) => (
                <i key={s} data-on={i <= index} />
              ))}
            </Progress>
          )}
        </Header>
        <Scene
          data-step={step}
          key={step + '-' + edition}
          onTouchStart={(e) => {
            const touch = e.touches[0];
            swipe.current =
              e.touches.length === 1
                ? { x: touch.clientX, y: touch.clientY }
                : null;
          }}
          onTouchCancel={() => {
            swipe.current = null;
          }}
          onTouchEnd={(e) => {
            const start = swipe.current;
            swipe.current = null;
            if (!start || e.touches.length || step === 0 || step >= 6) return;
            const touch = e.changedTouches[0];
            const dx = touch.clientX - start.x;
            if (
              Math.abs(dx) < 60 ||
              Math.abs(dx) < 2 * Math.abs(touch.clientY - start.y)
            )
              return;
            const target = steps[index + (dx < 0 ? 1 : -1)];
            if (target) setStep(target);
          }}
        >
          {step === 0 && <Runners loading={!error} />}
          <h1 tabIndex={-1} ref={heading}>
            {step > 0 && (
              <HiddenText>
                총 {steps.length}단계 중 {index + 1}단계.{' '}
              </HiddenText>
            )}
            {step === 1 && <Year>2026</Year>}
            {title}
          </h1>
          {step === 0 && error && <p>잠시 후 다시 시도해 주세요.</p>}
          {data && step > 0 && step < 6 && (
            <RecapScene step={step} data={data} />
          )}
          {step >= 6 && user && current && (
            <>
              <HiddenText aria-live="polite" aria-atomic="true">
                {position + 1}번째 카드, 총 {cards.length}장. {current.title}.{' '}
                {current.reason(user)}
              </HiddenText>
              <RecapCard
                design={current}
                user={user}
                reveal={step === 6}
                position={position}
                count={cards.length}
                onChange={setPosition}
                restart={restart}
              />
            </>
          )}
        </Scene>
        {((step > 0 && step < 7) || error) && (
          <Footer>
            <button
              className="primary"
              onClick={
                error || last ? restart : () => setStep(steps[index + 1])
              }
            >
              {error ? '다시 시도' : nextLabel}
              {!error && !last && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 16"
                  width="22"
                  height="18"
                  fill="currentColor"
                >
                  <path d="M10 0h3v3h3v3h3v4h-3v3h-3v3h-3v-3h2v-3H0V6h12V3h-2z" />
                </svg>
              )}
            </button>
          </Footer>
        )}
      </Shell>
    </PageLayout>
  );
}

// Campaign artwork and its controls keep the same palette in the story and export.
const Shell = styled.div(({ theme }) => ({
  '--ink': '#0b1937',
  '--paper': '#fff',
  '--accent': '#004d9f',
  '--rule': '#299cc8',
  '--action': '#0069da',
  '--on-action': '#fff',
  color: 'var(--ink)',
  textAlign: 'center',
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere',
  position: 'relative',
  isolation: 'isolate',
  display: 'flex',
  flexDirection: 'column',
  paddingInline: theme.spacing['3xl'],
  colorScheme: 'light',
  minHeight:
    'calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom))',
  '& :where(button)': {
    cursor: 'pointer',
    padding: 0,
    background: 'none',
    border: 'none',
    color: 'inherit',
  },
  'button svg,a svg': { color: 'inherit !important' },
  'button:focus-visible,a:focus-visible,summary:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible':
    { outline: '3px solid var(--ink)', outlineOffset: 4 },
  'button:active': { transform: 'translateY(2px)' },
  'button:disabled': { cursor: 'wait' },
  '.primary': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.lg,
    background: 'var(--action)',
    color: 'var(--on-action)',
    fontWeight: 750,
    fontSize: theme.pxToRem(19),
    minHeight: theme.pxToRem(60),
    borderRadius: theme.radius.lg,
    border: '2.5px solid var(--ink)',
    boxShadow: '0 4px var(--ink)',
    padding: theme.spacing.lg,
    width: '100%',
    ':hover': { filter: 'brightness(.94)' },
    ':active': { boxShadow: '0 2px var(--ink)' },
  },
  '&:is(:root[data-color-mode="dark"] *)': { '--sprite-invert': 1 },
  '@media (prefers-color-scheme: dark)': {
    '&:is(:root:not([data-color-mode]) *)': { '--sprite-invert': 1 },
  },
  [HIGH_CONTRAST_SELECTOR]: {
    '--ink': theme.color.text.primary,
    '--paper': theme.color.bg.default,
    '--accent': theme.color.text.primary,
    '--rule': theme.color.border.default,
    '--action': theme.color.bg['brand-primary'],
    '--on-action': theme.color.text.inverse,
    'img[alt=""]:not([src^="blob:"])': {
      filter:
        'grayscale(1) brightness(.85) contrast(10000%) invert(var(--sprite-invert, 0))',
    },
    'img.back': { display: 'none' },
    section: { animation: 'none' },
    h1: { textShadow: 'none !important' },
    '.primary,button': { boxShadow: 'none !important', filter: 'none' },
  },
  '@media(prefers-reduced-motion: reduce)': {
    '*,*::before,*::after': {
      animation: 'none !important',
      transition: 'none !important',
    },
  },
  '@media(max-width:359px)': { paddingInline: theme.spacing.xl },
}));
const drift = keyframes({ '50%': { transform: 'translateX(8%)' } });
const Sky = styled.div({
  position: 'fixed',
  inset: 0,
  zIndex: -1,
  pointerEvents: 'none',
  overflow: 'hidden',
  background: 'linear-gradient(#65d1f4, #b9edff 50%, #effaff 88%)',
  '&[data-intro=true]::after': {
    content: '""',
    position: 'absolute',
    inset: 'auto 0 0',
    height: '39%',
    background: `url("${horizon}") repeat-x center top / auto 19dvh,linear-gradient(transparent calc(19dvh - 1px), var(--paper) calc(19dvh - 1px))`,
  },
  div: {
    position: 'absolute',
    width: 'clamp(5rem, 24vw, 9rem)',
    height: '4rem',
    background: `url("${cloud}") center/contain no-repeat`,
    animation: `${drift} 5s ease-in-out 1`,
  },
  'div:first-of-type': { top: '14%', right: 'calc(50% + 9rem)' },
  'div:nth-of-type(2)': {
    top: '29%',
    left: 'calc(50% + 8.5rem)',
    animationDelay: '-3s',
  },
  'div:nth-of-type(3)': {
    top: '48%',
    right: 'calc(50% + 8rem)',
    animationDelay: '-5s',
    width: '5rem',
  },
  'div:nth-of-type(4)': {
    top: '57%',
    left: 'calc(50% + 10rem)',
    width: '5rem',
  },
  [HIGH_CONTRAST_SELECTOR]: {
    background: 'var(--paper) !important',
    div: { display: 'none' },
    '&[data-intro=true]::after': { display: 'none' },
  },
});
const Header = styled.header(({ theme }) => ({
  paddingTop: theme.spacing.lg,
  '>div:first-of-type': {
    display: 'flex',
    alignItems: 'center',
    marginInline: theme.pxToRem(-10),
  },
  '>div>button,>div>a': {
    minWidth: theme.pxToRem(22),
    width: 'min(2.75rem,14vw)',
    height: theme.pxToRem(44),
    display: 'grid',
    placeItems: 'center',
  },
  b: {
    display: 'flex',
    gap: theme.spacing.md,
    alignItems: 'center',
    marginRight: 'auto',
    font: '700 min(1.05rem,4.5vw) Galmuri11,sans-serif',
    marginLeft: theme.spacing.md,
  },
  'b img': { width: 'min(1.5rem,6.5vw)' },
  'button+b': { marginLeft: 0 },
}));
const Progress = styled.div(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing.sm,
  marginTop: theme.spacing.md,
  i: {
    height: theme.pxToRem(5),
    flex: 1,
    background: 'var(--paper)',
    borderRadius: theme.radius.full,
  },
  'i[data-on=true]': { background: 'var(--ink)' },
  [HIGH_CONTRAST_SELECTOR]: { i: { border: '1px solid' } },
}));
const enter = keyframes({
  from: { opacity: 0, transform: 'translateY(5px)' },
  to: { opacity: 1, transform: 'none' },
});
const Scene = styled.section(({ theme }) => ({
  touchAction: 'pan-y pinch-zoom',
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  alignItems: 'center',
  gap: 'clamp(1rem,3dvh,2rem)',
  paddingBlock: theme.spacing['3xl'],
  animation: `${enter} .28s ease-out`,
  h1: {
    fontFamily: 'Galmuri11, sans-serif',
    fontSize: 'clamp(1.6rem,7.5vw,2rem)',
    letterSpacing: '-.045em',
    lineHeight: 1.4,
    margin: 0,
    outline: 'none',
    maxWidth: '100%',
  },
  p: {
    margin: 0,
    fontSize: theme.pxToRem(19),
    fontWeight: 550,
    letterSpacing: '-.025em',
    lineHeight: 1.55,
    maxWidth: '100%',
  },
  '&[data-step="0"] h1': { textWrap: 'balance' },
  'p strong': { color: 'var(--accent)', fontWeight: 800 },
  '&[data-step="1"]': {
    gap: 'clamp(1rem,3dvh,2rem)',
    justifyContent: 'space-evenly',
    h1: {
      fontSize: 'clamp(1.4rem,6.9vw,1.9rem)',
      textShadow: '0 2px var(--paper)',
    },
  },
  '@media(max-height:700px)': {
    paddingBlock: theme.spacing.md,
    '&[data-step="1"]': {
      gap: theme.spacing.md,
      p: { fontSize: theme.pxToRem(16) },
      'h1>span:last-of-type': {
        marginBottom: theme.spacing.md,
        fontSize: theme.pxToRem(50),
      },
    },
  },
  '&[data-step="6"] h1': { fontSize: theme.pxToRem(23) },
  '&[data-step="7"]': {
    paddingBlock: theme.spacing.lg,
    gap: theme.spacing.lg,
    h1: { fontSize: theme.pxToRem(24) },
  },
  '&[data-step="3"]': { gap: theme.spacing.lg, paddingBlock: theme.spacing.xl },
}));
const Year = styled.span(({ theme }) => ({
  display: 'block',
  fontSize: 'clamp(3.6rem,9.5dvh,5.6rem)',
  letterSpacing: '.015em',
  lineHeight: 1.12,
  color: 'var(--paper)',
  WebkitTextStroke: '0.085em var(--ink)',
  paintOrder: 'stroke fill',
  filter: 'drop-shadow(0 4px 0 var(--ink))',
  marginBottom: theme.spacing.xl,
  [HIGH_CONTRAST_SELECTOR]: {
    color: 'var(--ink)',
    WebkitTextStroke: 0,
    filter: 'none',
  },
}));
const Footer = styled.footer(({ theme }) => ({
  paddingBottom: theme.spacing['4xl'],
  paddingTop: theme.spacing.md,
  '@media(max-height:700px)': {
    paddingBottom: theme.spacing.xl,
    paddingTop: theme.spacing.s,
  },
}));
