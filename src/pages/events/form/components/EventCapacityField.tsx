import { useEffect, useId, useRef, useState } from 'react';

import styled from '@emotion/styled';

import type { EventApplicantCounts, EventCapacityInput } from '@/api/types';
import { BottomSheet, Button, Icon, Input, Radio, Text } from '@/components';

import { eventCapacitySchema } from '../schema';

const MODES = [
  ['UNLIMITED', '제한 없음'],
  ['TOTAL', '전체 인원 제한'],
  ['BY_TYPE', '유형별 인원 제한'],
] as const;

const FIELDS = [
  { key: 'total', label: '전체 정원', count: 'totalCount' },
  { key: 'vi', label: '시각장애러너', count: 'viCount' },
  { key: 'guide', label: '가이드러너', count: 'guideCount' },
] as const;

type LimitKey = typeof FIELDS[number]['key'];
export type CapacityFieldError = { field?: string; message: string };

type Props = {
  value: EventCapacityInput;
  counts?: EventApplicantCounts;
  disabled: boolean;
  error?: CapacityFieldError;
  onApply: (value: EventCapacityInput) => void;
};

const getSummary = (value: EventCapacityInput) => {
  switch (value.mode) {
    case 'UNLIMITED': return '제한 없음';
    case 'TOTAL': return `전체 ${value.total}명`;
    case 'BY_TYPE': return `시각장애러너 ${value.vi}명 · 가이드러너 ${value.guide}명`;
  }
};

export const EventCapacityField = ({ value, counts, disabled, error, onApply }: Props) => {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const controls = useRef<Partial<Record<LimitKey, HTMLInputElement | null>>>({});
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(value.mode);
  const [draft, setDraft] = useState({ total: '', vi: '', guide: '' });
  const [attempted, setAttempted] = useState(false);
  const [serverError, setServerError] = useState<CapacityFieldError>();

  useEffect(() => {
    if (error && !disabled && !open) trigger.current?.focus();
  }, [error, disabled, open]);

  const activeFields = FIELDS.filter(({ key }) =>
    mode === 'TOTAL' ? key === 'total' : mode === 'BY_TYPE' && key !== 'total',
  );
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
      : mode === 'BY_TYPE' ? { mode, vi: Number(draft.vi), guide: Number(draft.guide) }
        : { mode },
  );
  const invalidField = activeFields.find(({ key, count }) => getError(key, counts?.[count]));

  const showSheet = () => {
    setMode(value.mode);
    setDraft({
      total: value.mode === 'TOTAL' ? String(value.total) : '',
      vi: value.mode === 'BY_TYPE' ? String(value.vi) : '',
      guide: value.mode === 'BY_TYPE' ? String(value.guide) : '',
    });
    setAttempted(false);
    setServerError(error);
    setOpen(true);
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
          <Text as="span" color="text.secondary" font="detail-m-m">참여 인원 제한</Text>
          <Summary as="span" font="body-l-m">{getSummary(value)}</Summary>
        </span>
        <Icon aria-hidden={true} icon="chevron-down-lined" size={24} />
      </Trigger>
      {error && <Text as="p" id={`${id}-error`} color="text.danger" font="detail-m-m">{error.message}</Text>}
      <BottomSheet
        open={open}
        topBarTitle="참여 인원 제한"
        onClose={() => setOpen(false)}
        footer={<Button fullWidth size="l" type="button" onClick={apply}>적용하기</Button>}
      >
        <SheetContent>
          <Options aria-label="제한 방식">
            {MODES.map(([option, label]) => (
              <Option key={option}>
                <Radio aria-label={label} name={`${id}-mode`} checked={mode === option} onChange={() => {
                  setMode(option);
                  setAttempted(false);
                  setServerError(undefined);
                }} />
                <Text as="span" aria-hidden={true} font="body-m-m">{label}</Text>
              </Option>
            ))}
          </Options>
          <Limits>
            {activeFields.map(({ key, label, count }) => (
              <Input
                key={key}
                controlRef={(input) => { controls.current[key] = input; }}
                label={label}
                aria-required={true}
                autoComplete="off"
                inputMode="numeric"
                value={draft[key]}
                trailing={<Text as="span" font="body-m-m">명</Text>}
                helperText={counts ? `현재 ${counts[count]}명 신청` : undefined}
                errorText={serverError?.field === `capacity.${key}`
                  ? serverError.message
                  : attempted ? getError(key, counts?.[count]) : undefined}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  if (!/^\d*$/.test(nextValue)) return;

                  setDraft((previous) => ({ ...previous, [key]: nextValue }));
                  setServerError(undefined);
                }}
              />
            ))}
          </Limits>
          {generalError && <Text as="p" role="alert" color="text.danger" font="detail-m-m">{generalError}</Text>}
          {mode !== 'UNLIMITED' && (
            <Text as="p" color="text.secondary" font="detail-m-m">
              {total === undefined ? '주최자 1명이 참여 인원에 포함돼요.' : `주최자 포함 총 ${total}명까지 참여할 수 있어요.`}
            </Text>
          )}
        </SheetContent>
      </BottomSheet>
    </>
  );
};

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
}));

const Options = styled.fieldset({ border: 0, margin: 0, padding: 0, minWidth: 0 });

const Option = styled.label(({ theme }) => ({
  display: 'flex', alignItems: 'center', minHeight: theme.pxToRem(44),
  gap: theme.spacing.md, cursor: 'pointer',
}));

const Limits = styled.div(({ theme }) => ({
  display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 8.5rem), 1fr))',
  gap: theme.spacing.md,
  '&:empty': { display: 'none' },
}));
