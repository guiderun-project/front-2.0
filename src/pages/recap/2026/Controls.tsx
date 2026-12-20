import { useRef, useState } from 'react';
import styled from '@emotion/styled';
import { Icon } from '@/components';
import { scenarios, normalize } from '@/mocks/recap2026';
import { useContrastMode } from '@/styles/useContrastMode';
import type { Settings } from './useRecap';
import { designs } from './types';

const fields = {
  years: '활동 연차',
  count: '모임 참여',
  races: '대회 참여',
  saturdays: '토요일 참여',
  partners: '고유 파트너',
  returning: '작년에도 함께한 파트너',
  newcomers: '첫 참여를 함께한 러너',
  favorite: '한 파트너와 매칭 횟수',
};

export function Controls({
  value,
  apply,
  titles,
}: {
  value: Settings;
  apply: (next: Settings) => void;
  titles: string[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(value);
  const { contrastMode, setContrastMode } = useContrastMode();
  function finish(next: Settings) {
    dialog.current?.close();
    apply({ ...next, profile: normalize(next.profile) });
  }
  const viewer = scenarios[draft.scenario].guest;
  return (
    <>
      <button
        aria-label="프로토타입 설정"
        aria-haspopup="dialog"
        onClick={() => {
          setDraft(value);
          dialog.current?.showModal();
        }}
      >
        <svg
          aria-hidden="true"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M3 7h4m4 0h10M3 17h10m4 0h4" />
          <circle cx="9" cy="7" r="2.5" />
          <circle cx="15" cy="17" r="2.5" />
        </svg>
      </button>
      <Panel ref={dialog} aria-label="프로토타입 설정">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            finish(draft);
          }}
        >
          <div>
            <b>프로토타입 설정</b>
            <button
              type="button"
              aria-label="설정 닫기"
              onClick={() => dialog.current?.close()}
            >
              <Icon icon="close-lined" />
            </button>
          </div>
          <label>
            Mock 사용자
            <select
              value={draft.scenario}
              onChange={(e) => {
                const scenario = Number(e.target.value);
                setDraft({
                  ...draft,
                  scenario,
                  profile: scenarios[scenario].values,
                  preview: '',
                  fail: false,
                });
              }}
            >
              {scenarios.map(({ label }, i) => (
                <option key={label} value={i}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            현재 단계
            <select
              value={draft.step}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  step: Number(e.target.value),
                  preview: '',
                  fail: false,
                })
              }
            >
              {titles.map((title, i) => (
                <option key={i} value={i}>
                  {i}. {title}
                </option>
              ))}
            </select>
          </label>
          {!viewer && draft.profile.count > 0 && (
            <label>
              카드 디자인 미리보기
              <select
                value={draft.preview}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    preview: e.target.value,
                    step: 7,
                    fail: false,
                  })
                }
              >
                <option value="">내가 획득한 카드만</option>
                {designs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <small>
            전체 조건은 첫 참여 연도에 따라 신규와 기존으로 나뉘어요. 디자인
            미리보기에서는 선정 조건과 관계없이 13장을 넘겨볼 수 있어요.
          </small>
          {!viewer && (
            <details>
              <summary>이름과 수치 변경</summary>
              <label>
                이름
                <input
                  value={draft.profile.name}
                  maxLength={60}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      profile: { ...draft.profile, name: e.target.value },
                    })
                  }
                />
              </label>
              {(Object.keys(fields) as (keyof typeof fields)[]).map((key) => (
                <label key={key}>
                  {fields[key]}
                  <input
                    type="number"
                    min={0}
                    value={draft.profile[key]}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        profile: {
                          ...draft.profile,
                          [key]: Number(e.target.value),
                        },
                      })
                    }
                  />
                </label>
              ))}
              <small>
                적용 시 모임 일정과 참여 횟수에 맞게 수치를 조정해요. 달력과
                연속 주차도 다시 계산해요.
              </small>
            </details>
          )}
          <label>
            <input
              type="checkbox"
              checked={contrastMode === 'high'}
              onChange={(e) =>
                setContrastMode(e.target.checked ? 'high' : 'normal')
              }
            />{' '}
            앱 고대비 모드
          </label>
          <div>
            <button
              type="button"
              onClick={() =>
                finish({ ...draft, step: 0, preview: '', fail: true })
              }
            >
              오류 재현
            </button>
            <button
              type="button"
              onClick={() =>
                finish({ ...draft, step: 0, preview: '', fail: false })
              }
            >
              처음부터 다시 시작
            </button>
          </div>
          <button type="submit" className="primary">
            적용하기
          </button>
        </form>
      </Panel>
    </>
  );
}
const Panel = styled.dialog(({ theme }) => ({
  width: 'min(92vw,25rem)',
  maxHeight: '88dvh',
  border: '2px solid',
  borderRadius: theme.radius.lg,
  padding: theme.spacing['2xl'],
  color: 'var(--ink)',
  background: 'var(--paper)',
  textAlign: 'left',
  '::backdrop': { background: theme.color.bg.overlay },
  'form,details[open]': { display: 'grid', gap: theme.spacing.lg },
  'div,label': {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing.sm,
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  'select,input:not([type=checkbox])': {
    width: '100%',
    color: 'inherit',
    background: 'var(--paper)',
    border: '1px solid',
    borderRadius: theme.radius.sm,
    padding: theme.spacing.md,
    minHeight: theme.pxToRem(44),
  },
  'input[type=number]': { maxWidth: '5rem' },
  'label:has(input[type=checkbox])': { justifyContent: 'flex-start' },
  'input[type=checkbox]': {
    width: theme.pxToRem(20),
    height: theme.pxToRem(20),
  },
  'summary,button,label': {
    cursor: 'pointer',
    fontWeight: 600,
    minHeight: theme.pxToRem(44),
  },
  'button[aria-label]': { minWidth: theme.pxToRem(44) },
  small: { fontSize: theme.pxToRem(14) },
  'div button': { textDecoration: 'underline' },
}));
