import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";

import type { ButtonLevel, ButtonStatus } from "../Button";

/** 필드의 필수/선택 여부. 지정하면 스크린리더가 라벨보다 먼저 읽어준다. */
export type InputRequirement = "required" | "optional";

export type InputFieldOwnProps = {
  label: string;
  helperText?: ReactNode;
  errorText?: ReactNode;
  /** errorText 없이 에러 스타일(테두리/라벨)만 적용할 때 사용 */
  error?: boolean;
  maxLength?: number;
  requirement?: InputRequirement;
};

type NativeInputProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "aria-describedby" | "aria-invalid" | "children" | "id"
>;

export type InputProps = InputFieldOwnProps &
  NativeInputProps & {
    clearable?: boolean;
    clearLabel?: string;
    onClear?: () => void;
    trailing?: ReactNode;
    className?: string;
    describedById?: string;
    controlRef?: Ref<HTMLInputElement>;
  };

type NativeTextareaProps = Omit<
  ComponentPropsWithoutRef<"textarea">,
  "aria-describedby" | "aria-invalid" | "children" | "id"
>;

export type TextareaProps = InputFieldOwnProps &
  NativeTextareaProps & {
    className?: string;
    controlRef?: Ref<HTMLTextAreaElement>;
  };

export type TimerInputProps = Omit<InputProps, "trailing"> & {
  timerText?: string;
  timerLabel?: string;
  confirmLabel?: string;
  confirmLevel?: ButtonLevel;
  confirmStatus?: ButtonStatus;
  onConfirm?: () => void;
  confirmDisabled?: boolean;
};

export type TimeValue = {
  hours: string;
  minutes: string;
  seconds: string;
};

export type TimeInputProps = {
  label: string;
  helperText?: ReactNode;
  /** 세 칸 모두에 해당하는 오류 메시지 */
  errorText?: ReactNode;
  /** 해당 칸에만 연결되는 오류 메시지 */
  segmentErrors?: Partial<Record<keyof TimeValue, string>>;
  value?: TimeValue;
  defaultValue?: TimeValue;
  onChange?: (value: TimeValue) => void;
  className?: string;
  requirement?: InputRequirement;
};
