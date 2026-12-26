import { useQuery } from '@tanstack/react-query';
import { Controller, type UseFormReturn } from 'react-hook-form';

import { programQueryKeys } from '@/api/queryKeys';
import { api } from '@/api/services';
import type { EventProgramSummary } from '@/api/types';
import { Button, Select, Text } from '@/components';
import { useAuth } from '@/contexts';

import type { EventFormValues } from '../schema';

const UNASSIGNED_PROGRAM = 'unassigned';

export const EventProgramField = ({
  form,
  currentProgram,
  disabled,
}: {
  form: UseFormReturn<EventFormValues>;
  currentProgram?: EventProgramSummary | null;
  disabled: boolean;
}) => {
  const { user } = useAuth();
  const programs = useQuery({
    queryKey: programQueryKeys.manageable(user?.userId),
    queryFn: api.program.manageableGet,
    enabled: user !== null,
  });

  if (programs.isError) {
    return (
      <div>
        <Text as="p" color="text.secondary" font="body-m-m" role="status">
          선택할 수 있는 프로그램을 불러오지 못했어요.
        </Text>
        <Button level="secondary" size="s" type="button" disabled={disabled || programs.isFetching} onClick={() => void programs.refetch()}>
          다시 불러오기
        </Button>
      </div>
    );
  }

  const items = programs.data?.items ?? [];
  if (items.length === 0) return null;

  const options = [
    { value: UNASSIGNED_PROGRAM, label: '지정 안 함' },
    ...items.map((item) => ({ value: String(item.programId), label: item.name })),
  ];

  if (currentProgram && !items.some((item) => item.programId === currentProgram.id)) {
    options.push({ value: String(currentProgram.id), label: currentProgram.name });
  }

  return (
    <Controller
      control={form.control}
      name="programId"
      render={({ field }) => (
        <Select
          disabled={disabled}
          label="프로그램"
          options={options}
          sheetTitle="프로그램 선택"
          triggerRef={field.ref}
          value={field.value === null ? UNASSIGNED_PROGRAM : String(field.value)}
          onChange={(value) => field.onChange(value === UNASSIGNED_PROGRAM ? null : Number(value))}
        />
      )}
    />
  );
};
