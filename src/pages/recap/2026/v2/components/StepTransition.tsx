import { AnimatePresence, motion } from 'framer-motion';
import type { ReactElement, ReactNode } from 'react';

import { useReducedMotion } from './motion';

// 이동은 살짝만. 크면 화면이 아래에서 올라오는 것처럼 보인다.
const OFFSET_Y = 6;
const EASE = [0.22, 1, 0.36, 1] as const;

type StepTransitionProps = {
  stepKey: string;
  /** 이전 화면이 모두 사라진 뒤, 다음 화면이 붙기 직전 */
  onExited: () => void;
  children: ReactNode;
};

/** 본문 전환: 이전 내용은 살짝 내려가며 옅어지고, 다음 내용은 살짝 올라오며 나타난다. */
export const StepTransition = ({ stepKey, onExited, children }: StepTransitionProps): ReactElement => {
  const reduced = useReducedMotion();
  const y = reduced ? 0 : OFFSET_Y;

  return (
    <AnimatePresence initial={false} mode="wait" onExitComplete={onExited}>
      <motion.div
        animate={{ opacity: 1, y: 0, transition: { duration: reduced ? 0 : 0.36, ease: EASE } }}
        exit={{ opacity: 0, y, pointerEvents: 'none', transition: { duration: reduced ? 0 : 0.18, ease: 'easeOut' } }}
        initial={{ opacity: 0, y }}
        key={stepKey}
        style={{ display: 'flex', flexDirection: 'column', flex: '1 0 auto' }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};
