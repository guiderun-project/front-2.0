import { createContext } from 'react';

/** 그림이 놓인 면의 밝기. 밝은 면에는 어두운 선, 어두운 바탕에는 밝은 선의 모션을 쓴다. */
export const ArtToneContext = createContext<'onDark' | 'onLight'>('onDark');
