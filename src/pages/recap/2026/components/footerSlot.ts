import { createContext, type CSSProperties } from 'react';

/** 하단 버튼 영역이 그려지는 자리. 화면 전환 모션 바깥에 있어 버튼은 움직이지 않는다. */
export const FooterSlotContext = createContext<{ element: HTMLElement; fontStyle: CSSProperties } | null>(null);
