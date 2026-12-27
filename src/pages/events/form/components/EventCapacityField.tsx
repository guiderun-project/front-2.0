import { useEffect, useId, useRef, useState } from 'react';

import styled from '@emotion/styled';

import type { EventApplicantCounts, EventCapacityInput } from '@/api/types';
import { BottomSheet, Button, Icon, Input, Radio, Text } from '@/components';

import { eventCapacitySchema } from '../schema';

const MODES = [
  ['TOTAL', '전체 인원 제한'],
  ['BY_TYPE', '유형별 인원 제한'],
] as const;

const FIELDS = [
  { key: 'total', label: '전체 정원', count: 'totalCount', mode: 'TOTAL' },
  { key: 'vi', label: '시각장애러너', count: 'viCount', mode: 'BY_TYPE' },
  { key: 'guide', label: '가이드러너', count: 'guideCount', mode: 'BY_TYPE' },
] as const;

const REVEAL_DURATION = '240ms';
const SHORT_VIEWPORT = '@media (max-height: 600px)';

type LimitMode = typeof MODES[number][0];
type LimitKey = typeof FIELDS[number]['key'];
type LimitedCapacity = Exclude<EventCapacityInput, { mode: 'UNLIMITED' }>;
export type CapacityFieldError = { field?: string; message: string };

type Props = {
  value: EventCapacityInput;
  counts?: EventApplicantCounts;
  disabled: boolean;
  error?: CapacityFieldError;
  onApply: (value: EventCapacityInput) => void;
};

const getSummary = (value: LimitedCapacity) => value.mode === 'TOTAL'
  ? `전체 ${value.total}명`
  : `시각장애러너 ${value.vi}명 · 가이드러너 ${value.guide}명`;

export const EventCapacityField = ({ value, counts, disabled, error, onApply }: Props) => {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const limitButton = useRef<HTMLButtonElement>(null);
  const lastLimited = useRef<LimitedCapacity | undefined>(undefined);
  const controls = useRef<Partial<Record<LimitKey, HTMLInputElement | null>>>({});
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<LimitMode>('TOTAL');
  const [draft, setDraft] = useState({ total: '', vi: '', guide: '' });
  const [attempted, setAttempted] = useState(false);
  const [serverError, setServerError] = useState<CapacityFieldError>();
  const limited = value.mode !== 'UNLIMITED';

  useEffect(() => {
    if (error && !disabled && !open) (trigger.current ?? limitButton.current)?.focus();
  }, [error, disabled, open]);

  const activeFields = FIELDS.filter((field) => field.mode === mode);
  const getError = (key: LimitKey, current?: number) => {
    const raw = draft[key];
    const amount = Number(raw);
    if (!raw) return '정원을 입력해 주세요.';
    if (!/^\d+$/.test(raw) || amount < 1 || amount > 2_147_483_647) {
      return '정원은 1명 이상 2147483647명 이하의 정수로 입력해 주세요.';
    }
    if (current !== undefined && amount < current) {
      return `현재 ${current}명이 신청했어요. ${current}명 이상으로 설정해 주세요.`;
    }
  };
  const parsed = eventCapacitySchema.safeParse(
    mode === 'TOTAL' ? { mode, total: Number(draft.total) }
      : { mode, vi: Number(draft.vi), guide: Number(draft.guide) },
  );
  const invalidField = activeFields.find(({ key, count }) => getError(key, counts?.[count]));

  const showSheet = () => {
    const source = value.mode === 'UNLIMITED' ? lastLimited.current : value;
    setMode(source?.mode ?? 'TOTAL');
    setDraft({
      total: source?.mode === 'TOTAL' ? String(source.total) : '',
      vi: source?.mode === 'BY_TYPE' ? String(source.vi) : '',
      guide: source?.mode === 'BY_TYPE' ? String(source.guide) : '',
    });
    setAttempted(false);
    setServerError(error);
    setOpen(true);
  };

  const clear = () => {
    if (value.mode === 'UNLIMITED') return;
    lastLimited.current = value;
    onApply({ mode: 'UNLIMITED' });
  };

  const apply = () => {
    setAttempted(true);
    if (invalidField) {
      const { key } = invalidField;
      window.requestAnimationFrame(() => {
        controls.current[key]?.focus();
      });
      return;
    }
    if (!parsed.success) return;
    onApply(parsed.data);
    setOpen(false);
  };

  const generalError = serverError && !activeFields.some(({ key }) => serverError.field === `capacity.${key}`)
    ? serverError.message
    : attempted && !invalidField && !parsed.success ? parsed.error.issues[0]?.message : undefined;
  const total = parsed.success && !invalidField && parsed.data.mode === 'BY_TYPE'
    ? parsed.data.vi + parsed.data.guide : undefined;

  return (
    <>
      <Field role="group" aria-labelledby={`${id}-label`}>
        <Text as="span" id={`${id}-label`} color="text.secondary" font="detail-m-m">참여 인원 제한</Text>
        <Choices>
          <Button
            fullWidth
            level="line-type"
            size="m"
            type="button"
            aria-pressed={!limited}
            status={limited ? 'default' : 'selected'}
            leftIcon={limited ? undefined : { icon: 'check-thick-lined' }}
            disabled={disabled}
            onClick={clear}
          >
            제한 없음
          </Button>
          <Button
            ref={limitButton}
            fullWidth
            level="line-type"
            size="m"
            type="button"
            aria-pressed={limited}
            aria-haspopup="dialog"
            aria-describedby={error && !limited ? `${id}-error` : undefined}
            status={limited ? 'selected' : 'default'}
            leftIcon={limited ? { icon: 'check-thick-lined' } : undefined}
            disabled={disabled}
            onClick={showSheet}
          >
            제한 있음
          </Button>
        </Choices>
        {value.mode !== 'UNLIMITED' && (
          <Trigger
            ref={trigger}
            type="button"
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            disabled={disabled}
            onClick={showSheet}
          >
            <span>
              <Text as="span" color="text.secondary" font="detail-m-m">제한 인원</Text>
              <Summary as="span" font="body-l-m">{getSummary(value)}</Summary>
            </span>
            <Icon aria-hidden={true} icon="chevron-down-lined" size={24} />
          </Trigger>
        )}
        {error && <Text as="p" id={`${id}-error`} color="text.danger" font="detail-m-m">{error.message}</Text>}
      </Field>
      <BottomSheet
        open={open}
        topBarTitle="참여 인원 제한"
        onClose={() => setOpen(false)}
        footer={<Button fullWidth size="l" type="button" onClick={apply}>적용하기</Button>}
      >
        <SheetContent>
          <Options aria-label="제한 방식">
            {MODES.map(([option, label]) => {
              const selected = mode === option;

              return (
                <OptionCard key={option} data-selected={selected || undefined}>
                  <Option>
                    <Radio aria-label={label} name={`${id}-mode`} checked={selected} onChange={() => {
                      setMode(option);
                      setAttempted(false);
                      setServerError(undefined);
                    }} />
                    <Text as="span" aria-hidden={true} font="body-m-m">{label}</Text>
                  </Option>
                  <Reveal data-open={selected || undefined}>
                    <RevealClip>
                      <Limits>
                        {FIELDS.filter((field) => field.mode === option).map(({ key, label: fieldLabel, count }) => (
                          <Input
                            key={key}
                            controlRef={(input) => { controls.current[key] = input; }}
                            label={fieldLabel}
                            aria-required={true}
                            autoComplete="off"
                            inputMode="numeric"
                            value={draft[key]}
                            trailing={<Text as="span" font="body-m-m">명</Text>}
                            helperText={counts ? `현재 ${counts[count]}명 신청` : undefined}
                            errorText={!selected ? undefined
                              : serverError?.field === `capacity.${key}` ? serverError.message
                                : attempted ? getError(key, counts?.[count]) : undefined}
                            onChange={(event) => {
                              const nextValue = event.target.value;
                              if (!/^\d*$/.test(nextValue)) return;

                              setDraft((previous) => ({ ...previous, [key]: nextValue }));
                              setServerError(undefined);
                            }}
                          />
                        ))}
                        <Text as="p" color="text.secondary" font="detail-m-m">
                          {option === 'BY_TYPE' && total !== undefined
                            ? `주최자 포함 총 ${total}명까지 참여할 수 있어요.`
                            : '주최자 1명이 참여 인원에 포함돼요.'}
                        </Text>
                      </Limits>
                    </RevealClip>
                  </Reveal>
                </OptionCard>
              );
            })}
          </Options>
          {generalError && <Text as="p" role="alert" color="text.danger" font="detail-m-m">{generalError}</Text>}
        </SheetContent>
      </BottomSheet>
    </>
  );
};

const Field = styled.div(({ theme }) => ({
  display: 'grid', gap: theme.spacing.md, minWidth: 0,
  '& p': { margin: 0 },
}));

const Choices = styled.div(({ theme }) => ({
  display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: theme.spacing.md,
}));

const Trigger = styled.button(({ theme }) => ({
  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
  gap: theme.spacing.s, width: '100%', minHeight: theme.pxToRem(74),
  padding: theme.spacing.xl, borderRadius: theme.radius.md,
  border: `1px solid ${theme.color.border.default}`, background: theme.color.bg.default,
  color: theme.color.text.primary, textAlign: 'left', cursor: 'pointer',
  '&[aria-invalid="true"]': { borderColor: theme.color.border.danger },
  '&:focus-visible': { outline: `2px solid ${theme.color.border.focused}`, outlineOffset: theme.spacing.xs },
  '&:disabled': { opacity: 0.48, cursor: 'default' },
  '& svg': { flexShrink: 0 },
}));

const Summary = styled(Text)({ display: 'block', overflowWrap: 'anywhere' });

const SheetContent = styled.div(({ theme }) => ({
  display: 'grid', gap: theme.spacing.md,
  padding: `0 ${theme.spacing['2xl']} ${theme.spacing.xl}`,
  '& p': { margin: 0 },
  [SHORT_VIEWPORT]: { paddingBottom: theme.spacing.lg },
}));

const Options = styled.fieldset(({ theme }) => ({
  display: 'grid', gap: theme.spacing.md,
  border: 0, margin: 0, padding: 0, minWidth: 0,
}));

const OptionCard = styled.div(({ theme }) => ({
  minWidth: 0, borderRadius: theme.radius.md,
  border: `1px solid ${theme.color.border.default}`, backgroundColor: theme.color.bg.default,
  transition: 'border-color 120ms ease, box-shadow 120ms ease, background-color 120ms ease',
  '&[data-selected="true"]': {
    borderColor: theme.color.border.brand,
    boxShadow: `inset 0 0 0 1px ${theme.color.border.brand}`,
    backgroundColor: theme.color.bg['brand-soft'],
  },
  '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
}));

const Option = styled.label(({ theme }) => ({
  display: 'flex', alignItems: 'center', minHeight: theme.pxToRem(54),
  gap: theme.spacing.md, padding: `${theme.spacing.md} ${theme.spacing.xl}`, cursor: 'pointer',
  [SHORT_VIEWPORT]: { minHeight: theme.pxToRem(44) },
}));

const Reveal = styled.div({
  display: 'grid', gridTemplateRows: '0fr', visibility: 'hidden',
  transition: `grid-template-rows ${REVEAL_DURATION} cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear ${REVEAL_DURATION}`,
  '&[data-open="true"]': { gridTemplateRows: '1fr', visibility: 'visible', transitionDelay: '0s' },
  '&[data-open="true"] > div': { opacity: 1 },
  '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
});

const RevealClip = styled.div({
  minHeight: 0, overflow: 'hidden', opacity: 0,
  transition: 'opacity 160ms ease',
  '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
});

const Limits = styled.div(({ theme }) => ({
  display: 'grid', gap: theme.spacing.md,
  padding: `0 ${theme.spacing.xl} ${theme.spacing.xl}`,
  [SHORT_VIEWPORT]: { paddingBottom: theme.spacing.lg },
}));
