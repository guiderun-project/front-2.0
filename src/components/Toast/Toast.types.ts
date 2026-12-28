import type { IconName } from '@/components/Icon';

export type ToastType = 'success' | 'error';

export type ShowToastOptions = {
  type: ToastType;
  icon: IconName;
  content: string;
  announce?: boolean;
  /** 기본은 상단. 'bottom' 은 화면 아래 버튼 영역 위에 띄운다. */
  placement?: 'top' | 'bottom';
  /** 화면이 다크 토큰을 덮어쓴 곳에서도 밝은 토스트를 쓸 때. 고대비에서는 무시한다. */
  surface?: 'light';
  /** 사라지기 시작할 때까지의 시간(ms). 생략하면 기본값을 쓴다. */
  duration?: number;
};

export type ToastPhase = 'visible' | 'closing';

export type ToastItem = ShowToastOptions & {
  id: number;
  phase: ToastPhase;
};

export type ToastContextValue = {
  toast: ToastItem | null;
  showToast: (options: ShowToastOptions) => void;
};
