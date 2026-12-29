import { Global, css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { Suspense, lazy, useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { ANALYTICS_EVENT, trackEvent } from '@/api/core';
import { PageLayout } from '@/components';
import { APPROVED_ROLES } from '@/constants';
import { useAuth } from '@/contexts';
import { APP_PATH } from '@/router/path';
import { colorModeCssVariables, gradientModeCssVariables } from '@/styles/tokens';
import { getTodayISODate } from '@/utils/date';

import { getRecapEntry, type RecapTrack } from './analytics';
import { IconButton, StoryFrame } from './components/StoryFrame';
import { fetchRecapData, fetchScenarioData, type RecapViewer } from './data/recapApi';
import type { ScenarioId } from './data/scenarios';
import { preloadRecapFonts, recapFontFaces } from './fonts';
import { buildCard } from './config/cards';
import { issueCards, pickParticipant } from './logic/select';
import { communitySlide, mineSlide, participantSlides } from './logic/slides';
import { RECAP_YEAR, deriveStats, type Stats } from './logic/stats';
import { STEP_LABEL, buildStepIds, isWaitStep, progressSteps } from './logic/steps';
import { ClosingStep } from './steps/ClosingStep';
import { IntroStep } from './steps/IntroStep';
import { LoadingStep } from './steps/LoadingStep';
import { RevealStep } from './steps/RevealStep';
import { ResultStep } from './steps/ResultStep';
import { SlideStep } from './steps/SlideStep';
import { WaitStep } from './steps/WaitStep';
import type { StepProps } from './steps/types';
import type { CardId, RecapData, Slide, StepId } from './types';

const INITIAL_LOADING_MIN_MS = 2000;

const STEP_COMPONENTS: Record<Exclude<StepId, 'analyzing' | 'selecting'>, (props: StepProps) => ReactElement> = {
  intro: IntroStep,
  together: SlideStep,
  season: SlideStep,
  connections: SlideStep,
  tenure: SlideStep,
  community: SlideStep,
  mine: SlideStep,
  reveal: RevealStep,
  result: ResultStep,
  closing: ClosingStep,
};

const DevPanel = import.meta.env.DEV
  ? lazy(() => import('./components/DevPanel').then((module) => ({ default: module.DevPanel })))
  : null;

/** 2026 GrP Recap. 데이터 집계 → 유형 판정 → 화면 렌더링 → 이미지 저장을 각각 분리해 연결한다. */
/**
 * Recap 은 앱 설정과 무관하게 다크 기반으로 보여준다. 이 페이지가 떠 있는 동안만
 * 다크 토큰을 덮어쓰며, 고대비 모드의 색은 건드리지 않는다.
 */
const recapPageStyles = css`
  :root:not([data-contrast='high']) {
    ${colorModeCssVariables.dark}
    ${gradientModeCssVariables.dark}
    color-scheme: dark;
  }

  :root,
  [data-recap-page],
  [data-recap-page] * {
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }
`;

export const RecapPage = (): ReactElement => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user: authUser, isAuthReady } = useAuth();
  const [entry] = useState(() => getRecapEntry(location.search, location.state));
  const [initialLoadingElapsed, setInitialLoadingElapsed] = useState(false);
  const [devUsed, setDevUsed] = useState(false);
  const [scenarioId, setScenarioId] = useState<ScenarioId | null>(null);
  const [forceError, setForceError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [overrides, setOverrides] = useState<Partial<Stats>>({});
  const [previewTypeId, setPreviewTypeId] = useState<CardId | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [devOpen, setDevOpen] = useState(false);
  const [today] = useState(getTodayISODate);

  const viewer: RecapViewer = !authUser ? 'guest' : APPROVED_ROLES.has(authUser.role) ? 'member' : 'restricted';
  const recapQuery = useQuery({
    queryKey: ['recap', RECAP_YEAR, viewer, authUser?.userId ?? null, scenarioId, reloadKey],
    queryFn: () => (import.meta.env.DEV && scenarioId ? fetchScenarioData(scenarioId) : fetchRecapData(viewer)),
    enabled: isAuthReady,
    staleTime: Infinity,
    gcTime: 0,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => setInitialLoadingElapsed(true), INITIAL_LOADING_MIN_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    void preloadRecapFonts(viewer === 'member');
  }, [viewer]);

  const status: 'loading' | 'error' | 'ready' = !initialLoadingElapsed
    ? 'loading'
    : forceError || recapQuery.isError
      ? 'error'
      : recapQuery.isPending ? 'loading' : 'ready';
  const data: RecapData | null = status === 'ready' ? recapQuery.data ?? null : null;

  const session = data?.session ?? null;
  const user = session?.kind === 'member' ? session.user : null;
  const stats = useMemo(
    () => (user ? { ...deriveStats(user, today), ...overrides } : null),
    [user, today, overrides],
  );
  const slides = useMemo<Slide[]>(() => {
    if (!data) return [];
    const { global } = data;
    if (!stats) return [communitySlide(global)];
    return stats.a > 0
      ? participantSlides(stats, global, pickParticipant(stats, global))
      : [communitySlide(global), mineSlide(stats, global)];
  }, [data, stats]);
  const stepIds = useMemo(() => (session ? buildStepIds(session.kind !== 'member', slides) : []), [session, slides]);
  const cards = useMemo(() => {
    if (!data || !stats) return [];
    if (previewTypeId) return [buildCard(previewTypeId, stats, data.global, true)];
    return issueCards(stats, data.global);
  }, [data, stats, previewTypeId]);

  const safeIndex = Math.min(stepIndex, Math.max(0, stepIds.length - 1));
  const stepId: StepId | null = status === 'ready' ? stepIds[safeIndex] : null;
  const waiting = stepId !== null && isWaitStep(stepId);
  // 진행 표시와 이전 이동은 대기 화면을 건너뛴다.
  const contentSteps = progressSteps(stepIds);
  // 미참여자의 저장·공유 화면은 카드 공개와 같은 칸이다.
  const progressIndex = stepId ? contentSteps.indexOf(stepId) : -1;
  const stepNumber = stepId && !waiting ? (progressIndex < 0 ? contentSteps.length : progressIndex + 1) : null;
  const prevIndex = stepIds
    .slice(0, safeIndex)
    .reduce((found, id, index) => (isWaitStep(id) ? found : index), -1);

  const viewerKind = session?.kind ?? viewer;
  const isParticipant = stats ? stats.a > 0 : null;
  const track = useCallback<RecapTrack>(
    (event, properties) => {
      if (devUsed) return;
      trackEvent(event, { viewer_kind: viewerKind, is_participant: isParticipant, entry, ...properties });
    },
    [devUsed, viewerKind, isParticipant, entry],
  );
  const stepCount = contentSteps.length;
  const loadFailed = recapQuery.isError;

  useEffect(() => {
    if (!stepId || stepNumber === null) return;
    track(ANALYTICS_EVENT.RECAP_STEP_VIEWED, { step_id: stepId, step_number: stepNumber, step_count: stepCount });
  }, [stepId, stepNumber, stepCount, track]);

  useEffect(() => {
    if (loadFailed) track(ANALYTICS_EVENT.RECAP_LOAD_FAILED);
  }, [loadFailed, track]);

  const goTo = useCallback((index: number) => setStepIndex(Math.max(0, index)), []);
  const restart = () => {
    setForceError(false);
    setStepIndex(0);
    setPreviewTypeId(null);
    setRevealed(false);
    setReloadKey((value) => value + 1);
  };
  const changeScenario = (id: ScenarioId | null) => {
    setScenarioId(id);
    setRevealed(false);
    setOverrides({});
    setPreviewTypeId(null);
    setStepIndex(0);
  };
  const previewType = (id: CardId | null) => {
    setPreviewTypeId(id);
    setRevealed(false);
    const revealIndex = stepIds.indexOf('reveal');
    if (id && revealIndex >= 0) setStepIndex(revealIndex);
  };

  const canGoPrev = status === 'ready' && !waiting && prevIndex >= 0;

  const body = (() => {
    if (status !== 'ready' || !data || !session || stepId === null) {
      return (
        <LoadingStep
          onRetry={() => {
            track(ANALYTICS_EVENT.RECAP_CTA_CLICKED, { cta: 'retry', step_id: 'loading' });
            setReloadKey((value) => value + 1);
          }}
          status={status === 'error' ? 'error' : 'loading'}
        />
      );
    }
    if (stepId === 'analyzing' || stepId === 'selecting') {
      return (
        <WaitStep key={stepId} onDone={() => goTo(safeIndex + 1)} paused={devOpen} variant={stepId} />
      );
    }
    const Step = STEP_COMPONENTS[stepId];
    return (
      <Step
        cards={cards}
        global={data.global}
        key={stepId}
        onNext={() => goTo(safeIndex + 1)}
        onPrev={() => goTo(prevIndex)}
        onRestart={restart}
        onReveal={() => setRevealed(true)}
        revealed={revealed}
        sessionKind={session.kind}
        slide={slides.find((slide) => slide.id === stepId) ?? null}
        track={track}
        user={user}
      />
    );
  })();

  return (
    <PageLayout background="bg.subtle" data-recap-page="">
      <Global styles={[recapFontFaces, recapPageStyles]} />
      <StoryFrame
        canGoPrev={canGoPrev}
        onClose={() => {
          track(ANALYTICS_EVENT.RECAP_CLOSED, { step_id: stepId ?? 'loading' });
          navigate(APP_PATH.HOME);
        }}
        onPrev={() => goTo(prevIndex)}
        stepCount={stepCount}
        stepKey={stepId ?? 'loading'}
        stepLabel={stepId ? STEP_LABEL[stepId] : '로딩'}
        stepNumber={stepNumber}
        overlay={
          DevPanel &&
          devOpen && (
            <Suspense fallback={null}>
              <DevPanel
                forceError={forceError}
                onClose={() => setDevOpen(false)}
                onForceError={(value) => {
                  setForceError(value);
                  setStepIndex(0);
                }}
                onJump={goTo}
                onOverride={(patch) => setOverrides((current) => ({ ...current, ...patch }))}
                onPreviewType={previewType}
                onReload={() => {
                  setStepIndex(0);
                  setReloadKey((value) => value + 1);
                  setDevOpen(false);
                }}
                onResetOverrides={() => setOverrides({})}
                onRestart={restart}
                onScenario={changeScenario}
                open={devOpen}
                previewTypeId={previewTypeId}
                scenarioId={scenarioId}
                stepIds={stepIds}
                stepIndex={safeIndex}
                stats={stats}
                global={data?.global ?? null}
              />
            </Suspense>
          )
        }
        tools={
          DevPanel && (
            <IconButton aria-label="프로토타입 설정 패널 열기" onClick={() => {
                setDevUsed(true);
                setDevOpen(true);
              }}
              type="button"
            >
              DEV
            </IconButton>
          )
        }
      >
        {body}
      </StoryFrame>
    </PageLayout>
  );
};
