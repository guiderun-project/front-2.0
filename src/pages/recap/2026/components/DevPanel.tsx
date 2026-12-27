import styled from '@emotion/styled';
import type { ReactElement } from 'react';

import { ALL_CARD_IDS, buildCard, getCardName } from '../config/cards';
import { SCENARIOS, type ScenarioId } from '../data/scenarios';
import { STEP_LABEL } from '../logic/steps';
import type { Stats } from '../logic/stats';
import { RECAP_COLOR, RECAP_FONT } from '../palette';
import type { CardId, RecapGlobalStats, StepId } from '../types';
import { CardCanvas } from './CardCanvas';

type NumericKey = 'a' | 't' | 'r' | 'w' | 'n' | 'q' | 'c' | 'f';

const NUMERIC_FIELDS: { key: NumericKey; label: string }[] = [
  { key: 'a', label: '모임 참여 A' },
  { key: 't', label: '훈련 T' },
  { key: 'r', label: '대회 R' },
  { key: 'w', label: '연속 주 W' },
  { key: 'n', label: '처음 만난 파트너 N' },
  { key: 'q', label: '두 번 이상 Q' },
  { key: 'c', label: '최다 동반 C' },
  { key: 'f', label: '첫 달리기 동반 F' },
];

type DevPanelProps = {
  open: boolean;
  onClose: () => void;
  scenarioId: ScenarioId | null;
  onScenario: (id: ScenarioId | null) => void;
  /** 개별 수치 변경이 반영된 집계 (비로그인이면 null) */
  stats: Stats | null;
  global: RecapGlobalStats | null;
  onOverride: (patch: Partial<Stats>) => void;
  onResetOverrides: () => void;
  stepIds: StepId[];
  stepIndex: number;
  onJump: (index: number) => void;
  previewTypeId: CardId | null;
  onPreviewType: (id: CardId | null) => void;
  forceError: boolean;
  onForceError: (value: boolean) => void;
  onReload: () => void;
  onRestart: () => void;
};

export const DevPanel = (props: DevPanelProps): ReactElement | null => {
  const { open, stats, global } = props;
  if (!open) return null;

  return (
    <Overlay>
      <Sheet aria-label="프로토타입 설정 패널" role="dialog">
        <Top>
          <h2>프로토타입 설정</h2>
          <Close autoFocus onClick={props.onClose} type="button">
            닫기
          </Close>
        </Top>
        <Hint>검토용 패널이에요. 공유 이미지에는 포함되지 않아요.</Hint>

        <Field>
          <label htmlFor="recap-dev-scenario">데이터</label>
          <select
            id="recap-dev-scenario"
            onChange={(event) => props.onScenario(event.target.value ? (event.target.value as ScenarioId) : null)}
            value={props.scenarioId ?? ''}
          >
            <option value="">실제 API 응답</option>
            {SCENARIOS.map((scenario) => (
              <option key={scenario.id} value={scenario.id}>
                {scenario.label}
              </option>
            ))}
          </select>
          <small>
            {props.scenarioId
              ? SCENARIOS.find((s) => s.id === props.scenarioId)?.description
              : '로그인한 계정의 기록을 API 에서 받아요.'}
          </small>
        </Field>

        <Field>
          <label htmlFor="recap-dev-step">현재 단계 이동</label>
          <select
            id="recap-dev-step"
            onChange={(event) => props.onJump(Number(event.target.value))}
            value={props.stepIndex}
          >
            {props.stepIds.map((id, index) => (
              <option key={id} value={index}>
                {index + 1}. {STEP_LABEL[id]}
              </option>
            ))}
          </select>
        </Field>

        <Buttons>
          <button onClick={props.onReload} type="button">
            로딩 다시 보기
          </button>
          <button
            onClick={() => {
              props.onForceError(true);
              props.onClose();
            }}
            type="button"
          >
            오류 상태 보기
          </button>
          <button
            onClick={() => {
              props.onForceError(false);
              props.onRestart();
              props.onClose();
            }}
            type="button"
          >
            처음부터 다시 시작
          </button>
        </Buttons>
        {props.forceError && <Hint>오류 상태예요. 화면의 &lsquo;다시 시도하기&rsquo;는 계속 실패해요. 해제하려면 위의 &lsquo;처음부터 다시 시작&rsquo;을 눌러 주세요.</Hint>}

        <Field>
          <label htmlFor="recap-dev-type">특정 러너 유형 미리보기</label>
          <select
            disabled={!stats}
            id="recap-dev-type"
            onChange={(event) =>
              props.onPreviewType(event.target.value ? (event.target.value as CardId) : null)
            }
            value={props.previewTypeId ?? ''}
          >
            <option value="">내 데이터로 판정된 카드</option>
            {ALL_CARD_IDS.map((id) => (
              <option key={id} value={id}>
                {getCardName(id)}
              </option>
            ))}
          </select>
          <small>선택하면 현재 사용자의 수치로 해당 유형 카드를 공개 화면에서 확인해요.</small>
        </Field>

        {stats && (
          <Group>
            <legend>개별 수치 변경</legend>
            <NumberGrid>
              {NUMERIC_FIELDS.map(({ key, label }) => (
                <label key={key}>
                  <span>{label}</span>
                  <input
                    inputMode="numeric"
                    min={0}
                    onChange={(event) => {
                      const next = Math.max(0, Math.floor(Number(event.target.value) || 0));
                      props.onOverride({ [key]: next } as Partial<Stats>);
                    }}
                    type="number"
                    value={stats[key]}
                  />
                </label>
              ))}
            </NumberGrid>
            <Buttons>
              <button onClick={props.onResetOverrides} type="button">
                수치 초기화
              </button>
            </Buttons>
          </Group>
        )}

        {stats && global && (
          <Gallery>
            <summary>전체 유형 카드 보기</summary>
            <GalleryGrid>
              {ALL_CARD_IDS.map((id) => (
                <figure key={id}>
                  <CardCanvas card={buildCard(id, stats, global)} scale={0.2} />
                  <figcaption>{getCardName(id)}</figcaption>
                </figure>
              ))}
            </GalleryGrid>
          </Gallery>
        )}
      </Sheet>
    </Overlay>
  );
};

const Overlay = styled.div({
  position: 'absolute',
  inset: 0,
  zIndex: 20,
  letterSpacing: 0,
  display: 'flex',
  alignItems: 'flex-end',
  background: 'rgba(11, 21, 48, 0.55)',
});

const Sheet = styled.div(({ theme }) => ({
  width: '100%',
  maxHeight: '88%',
  overflowY: 'auto',
  boxSizing: 'border-box',
  padding: theme.spacing['2xl'],
  border: 'none',
  borderBottom: 0,
  background: RECAP_COLOR.solid,
  color: RECAP_COLOR.ink,
  fontFamily: RECAP_FONT,
  fontSize: theme.pxToRem(14),
  display: 'grid',
  gap: theme.spacing.xl,
  '& select, & input[type="number"]': {
    width: '100%',
    boxSizing: 'border-box',
    minHeight: theme.pxToRem(40),
    padding: `0 ${theme.spacing.md}`,
    border: 'none',
    background: RECAP_COLOR.solid,
    color: RECAP_COLOR.navy,
    fontSize: theme.pxToRem(14),
  },
  '& button': {
    minHeight: theme.pxToRem(40),
    padding: `0 ${theme.spacing.lg}`,
    border: 'none',
    background: RECAP_COLOR.lightBlue,
    color: RECAP_COLOR.navy,
    fontWeight: 700,
    cursor: 'pointer',
  },
  '& :focus-visible': { outline: `3px solid ${RECAP_COLOR.cyan}`, outlineOffset: 2 },
}));

const Top = styled.div({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  '& h2': { margin: 0, fontSize: 18 },
});

const Close = styled.button({});

const Hint = styled.p({ margin: 0, color: RECAP_COLOR.muted, fontSize: 13, fontWeight: 700 });

const Field = styled.div({
  display: 'grid',
  gap: 6,
  '& label': { fontWeight: 700 },
  '& small': { color: RECAP_COLOR.muted },
});

const Buttons = styled.div({ display: 'flex', flexWrap: 'wrap', gap: 8 });

const Group = styled.fieldset({
  display: 'grid',
  gap: 12,
  margin: 0,
  padding: 12,
  border: `2px dashed ${RECAP_COLOR.navy}`,
  '& legend': { fontWeight: 700, padding: '0 6px' },
});

const NumberGrid = styled.div({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: 10,
  '& label': { display: 'grid', gap: 4, fontWeight: 700, fontSize: 12 },
});

const Gallery = styled.details({
  '& summary': { fontWeight: 700, cursor: 'pointer', minHeight: 40, display: 'flex', alignItems: 'center' },
});

const GalleryGrid = styled.div({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, 1fr)',
  gap: 8,
  '& figure': { margin: 0, display: 'grid', gap: 4 },
  '& figcaption': { fontSize: 11, fontWeight: 700, textAlign: 'center' },
});
