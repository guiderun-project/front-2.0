import { keyframes } from '@emotion/react';
import { useEffect, useState } from 'react';

export const useReducedMotion = (): boolean => {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduced;
};

/** 0 → value 로 올라가는 값. 모션 감소 환경에서는 최종 값을 바로 반환한다. */
export const useCountUp = (value: number, durationMs = 1100): number => {
  const reduced = useReducedMotion();
  const [state, setState] = useState({ target: value, shown: 0 });

  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - (1 - progress) ** 3;
      setState({ target: value, shown: Math.round(value * eased) });
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs, reduced]);

  if (reduced) return value;
  return state.target === value ? state.shown : 0;
};

export const floatY = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
`;

export const drift = keyframes`
  from { transform: translate(0, 0) scale(1); }
  to { transform: translate(40px, 50px) scale(1.15); }
`;

export const twinkle = keyframes`
  0%, 100% { opacity: 0.25; transform: scale(0.8); }
  50% { opacity: 1; transform: scale(1.1); }
`;

export const popIn = keyframes`
  from { opacity: 0; transform: translateY(14px) scale(0.96); }
  to { opacity: 1; transform: translateY(0) scale(1); }
`;

export const fillIn = keyframes`
  from { opacity: 0; transform: scale(0.2); }
  to { opacity: 1; transform: scale(1); }
`;

/** 터지기 전(지연 시간)에는 보이지 않는다. */
export const firework = keyframes`
  0% { opacity: 0; transform: translate(0, 0) scale(1); }
  8% { opacity: 1; }
  70% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(0.4); }
`;

export const bob = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
`;
