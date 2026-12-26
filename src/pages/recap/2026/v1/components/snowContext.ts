import { createContext } from 'react';

/** 진행도에 따른 눈 높이. level 은 0(첫 화면)~1(마지막), from 은 직전 화면의 값 */
export const SnowContext = createContext({ level: 0, from: 0 });
