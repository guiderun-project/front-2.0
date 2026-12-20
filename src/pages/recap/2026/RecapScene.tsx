import { useEffect, useState } from 'react';
import styled from '@emotion/styled';
import { keyframes } from '@emotion/react';
import { Link } from 'react-router-dom';
import { HIGH_CONTRAST_SELECTOR } from '@/styles/highContrastStyles';
import { HiddenText } from '@/components';
import { APP_PATH } from '@/router/path';
import type { Recap, RecapUser } from './aggregate';
import { Calendar } from './Calendar';
import {
  heartIcon,
  starIcon,
  illustration,
  raceIcon,
  trainingIcon,
} from './pixels';
import mystery from './assets/mystery.svg';

export function Runners({
  loading = false,
  kind = 'welcome',
  stars = 5,
}: {
  loading?: boolean;
  kind?: Parameters<typeof illustration>[0];
  stars?: number;
}) {
  return (
    <Pair aria-hidden="true">
      <img src={illustration(kind, false, stars)} alt="" />
      {loading && <img src={illustration(kind, true, stars)} alt="" />}
    </Pair>
  );
}
function Count({ value, unit }: { value: number; unit: string }) {
  const [number, setNumber] = useState(value);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start = performance.now();
    let frame: number;
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / 720));
      setNumber(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return (
    <NumberDisplay>
      <HiddenText>
        {value}
        {unit}
      </HiddenText>
      <span aria-hidden="true">
        {number}
        <small>{unit}</small>
      </span>
    </NumberDisplay>
  );
}

function Special({ user: u }: { user: RecapUser }) {
  const best = u.partners.filter(
    (p) => p.matchCount === u.mostMatchedPartnerCount,
  );
  if (
    u.participationCount === 1 ||
    (u.mostMatchedPartnerCount < 2 && !u.newMemberPartnerCount)
  ) {
    const date = u.participationDates[0];
    return (
      <>
        <Runners kind="first" />
        <p>
          {u.name}님의 올해 첫 모임은
          <br />
          <strong>
            {Number(date.slice(5, 7))}월 {Number(date.slice(-2))}일,{' '}
            {u.firstRun.name}
          </strong>
          이에요.
        </p>
        <p>함께 내디딘 첫걸음을 기억해요.</p>
      </>
    );
  }
  const showTop = u.mostMatchedPartnerCount > 1;
  return (
    <>
      <Runners kind={showTop ? 'friends' : 'welcome'} />
      {showTop ? (
        <>
          <p>올해 {u.name}님과 가장 자주 달린 파트너는</p>
          <Highlight>
            {best[0].name}님{best.length > 1 && ` 외 ${best.length - 1}명`}
          </Highlight>
          <p>
            {best.length > 1 ? '각각 ' : ''}
            <strong>{u.mostMatchedPartnerCount}번</strong>이나 함께 달렸어요.
          </p>
        </>
      ) : null}
      {u.newMemberPartnerCount > 0 ? (
        <Note>
          <img src={heartIcon} alt="" />
          <p>
            새로 온 러너 <strong>{u.newMemberPartnerCount}명</strong>의 첫
            가이드런{showTop ? '도' : '을'}
            <br />
            {u.name}님이 함께했어요.
          </p>
        </Note>
      ) : u.returningPartnerCount > 0 ? (
        <Note>
          <img src={heartIcon} alt="" />
          <p>
            작년에 이어 올해도 <strong>{u.returningPartnerCount}명</strong>의
            파트너와 다시 만났어요.
          </p>
        </Note>
      ) : null}
    </>
  );
}
export function RecapScene({ step, data }: { step: number; data: Recap }) {
  const { user: u, global: g, guest } = data;
  if (step === 1)
    return (
      <>
        <Hero aria-hidden="true">
          <img src={starIcon} alt="" />
          <img src={starIcon} alt="" />
          <img src={starIcon} alt="" />
          <img src={starIcon} alt="" />
          <img className="back" src={mystery} alt="" />
          <span>?</span>
          <div>
            <Runners kind="welcome" stars={0} />
          </div>
        </Hero>
        {u ? (
          <p>
            올해 나는 어떤 러너였을까요?
            <br />
            함께 달렸던 순간을 돌아보고
            <br />
            나만의 러너 카드를 만나보세요.
          </p>
        ) : (
          <p>
            올해 가이드런에서는 어떤 일이 있었을까요?
            <br />
            함께 달린 우리의 한 해를 돌아보세요.
          </p>
        )}
      </>
    );
  if (step === 2)
    return (
      <>
        <p>
          2026년, 가이드런에서는
          <br />총 <strong>{g.eventCount}번</strong>의 모임이 열렸어요.
        </p>
        <Runners kind="team" />
        {u ? (
          <>
            <div>
              <p>그중 {u.name}님은</p>
              <Count value={u.participationCount} unit="번" />
              <p>함께 달렸어요.</p>
            </div>
          </>
        ) : null}
        <Stats>
          <div>
            <img src={trainingIcon} alt="" />
            훈련<b>{(u ?? g).trainingCount}회</b>
          </div>
          <div>
            <img src={raceIcon} alt="" />
            대회<b>{(u ?? g).raceCount}회</b>
          </div>
        </Stats>
      </>
    );
  if (step === 3 && u)
    return (
      <>
        <p>
          {u.participationCount === 1 ? (
            <>
              {u.name}님의 첫 발걸음은 <strong>{u.peakMonth}월</strong>이었어요.
            </>
          ) : (
            <>
              {u.name}님이 가장 자주 달린 달은 <strong>{u.peakMonth}월</strong>
              이에요.
              <br />
              {u.maxConsecutiveWeeks > 1 ? (
                <>
                  <strong>{u.maxConsecutiveWeeks}주 연속</strong>으로
                  함께했어요.
                </>
              ) : (
                <>
                  그달에 <strong>{u.months[u.peakMonth - 1].length}번</strong>{' '}
                  함께했어요.
                </>
              )}
            </>
          )}
        </p>
        <Calendar user={u} events={g.eventDates} />
      </>
    );
  if (step === 4)
    return (
      <>
        <p>
          올해 GrP에서 <strong>{g.participantCount}명</strong>의 러너가
          <br />총{' '}
          <strong>{g.totalMatchingCount.toLocaleString('ko-KR')}번</strong> 짝을
          이뤘어요.
        </p>
        <Runners
          kind="social"
          stars={u ? Math.min(5, Math.ceil(u.uniquePartnerCount / 6)) : 5}
        />
        {u ? (
          <>
            <div>
              <p>{u.name}님과 함께 달린 파트너는</p>
              <Count value={u.uniquePartnerCount} unit="명" />
            </div>
            <Stats>
              <div>
                올해 처음 만난<b>{u.newPartnerCount}명</b>
              </div>
              <div>
                두 번 이상 함께한<b>{u.rematchedPartnerCount}명</b>
              </div>
            </Stats>
          </>
        ) : (
          <>
            <p>
              {guest
                ? '로그인하고 나의 러너 카드를 만나보세요.'
                : '올해는 아직 참여 기록이 없어요.'}
              <br />
              {!guest && '다음 모임에서 첫걸음을 함께해요.'}
            </p>
            <Links>
              {guest ? (
                <>
                  <Link to={APP_PATH.LOGIN}>로그인</Link>
                  <Link to={APP_PATH.INTRO}>회원가입</Link>
                </>
              ) : (
                <Link to={APP_PATH.EVENTS}>다음 모임 보러 가기</Link>
              )}
            </Links>
          </>
        )}
      </>
    );
  if (step === 5 && u) return <Special user={u} />;
  return null;
}
const switchLegs = keyframes({
  '0%,49%': { visibility: 'hidden' },
  '50%,100%': { visibility: 'visible' },
});
const Pair = styled.div({
  position: 'relative',
  width: 'min(100%, 39dvh)',
  marginInline: 'auto',
  img: { display: 'block', width: '100%' },
  'img+img': {
    position: 'absolute',
    inset: 0,
    animation: `${switchLegs} .36s steps(1) infinite`,
  },
  '&:has(img+img) img:first-of-type': {
    animation: `${switchLegs} .36s steps(1) -.18s infinite`,
  },
  '@media(prefers-reduced-motion:reduce)': { 'img+img': { display: 'none' } },
});
const float = keyframes({
  '0%,100%': { transform: 'translateY(1%) rotate(-8deg)' },
  '50%': { transform: 'translateY(-3%) rotate(-5deg)' },
});
const twinkle = keyframes({ '50%': { transform: 'scale(.69)' } });
const Hero = styled.div({
  width: 'min(100%, max(12rem, 43dvh))',
  aspectRatio: '1.06',
  position: 'relative',
  '>img': {
    position: 'absolute',
    width: '9%',
    animation: `${twinkle} 2.5s ease-in-out 2`,
  },
  '>img:nth-of-type(1)': { left: '9%', top: '19%' },
  '>img:nth-of-type(2)': {
    right: '8%',
    top: '33%',
    width: '11%',
    animationDelay: '-.7s',
  },
  '>img:nth-of-type(3)': { right: '16%', top: '5%', width: '6%' },
  '>img:nth-of-type(4)': {
    left: '16%',
    top: '51%',
    width: '5%',
    animationDelay: '-1s',
  },
  '>span': { display: 'none' },
  [HIGH_CONTRAST_SELECTOR]: {
    '>span': {
      position: 'absolute',
      top: '1%',
      left: '26.5%',
      width: '47%',
      aspectRatio: '11/14',
      display: 'grid',
      placeItems: 'center',
      font: '700 min(22vw,10dvh) Galmuri11,sans-serif',
      border: '4px double',
      borderRadius: '8%',
      transform: 'rotate(-7deg)',
    },
  },
  'img.back': {
    width: '47%',
    left: '26.5%',
    top: '1%',
    transform: 'rotate(-7deg)',
    animation: `${float} 2.5s ease-in-out 2`,
  },
  '>div': {
    position: 'absolute',
    width: '68%',
    left: '16%',
    bottom: '0%',
    '>div': { width: '100%' },
  },
});
const Highlight = styled.strong(({ theme }) => ({
  fontFamily: 'Galmuri11, sans-serif',
  fontSize: theme.pxToRem(36),
  lineHeight: 1.25,
  color: 'var(--accent)',
}));
const NumberDisplay = styled(Highlight)(({ theme }) => ({
  display: 'block',
  fontSize: theme.pxToRem(76),
  lineHeight: 1.2,
  small: { fontSize: '.56em' },
}));
const Stats = styled.div(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: 'repeat(2,1fr)',
  width: '100%',
  paddingBlock: theme.spacing.xl,
  borderBlock: '2px dashed var(--rule)',
  fontWeight: 600,
  div: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  'div+div': { borderLeft: '2px dashed var(--rule)' },
  img: { width: theme.pxToRem(26) },
  b: {
    width: '100%',
    fontSize: theme.pxToRem(26),
    fontFamily: 'Galmuri11, sans-serif',
  },
}));
const Note = styled.div(({ theme }) => ({
  borderTop: '2px dashed var(--rule)',
  width: '100%',
  paddingTop: theme.spacing.xl,
  img: { width: theme.pxToRem(28) },
}));
const Links = styled.div(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  gap: theme.spacing.lg,
  a: {
    border: '2px solid',
    borderRadius: theme.radius.md,
    padding: theme.spacing.lg,
    fontWeight: 700,
    background: 'var(--paper)',
  },
}));
