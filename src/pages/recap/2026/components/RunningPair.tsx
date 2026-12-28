import type { ReactElement } from 'react';

import { PixelArt } from './PixelArt';

/** 가이드 끈을 잡고 함께 달리는 두 러너. */
export const RunningPair = ({ animated = true }: { animated?: boolean }): ReactElement => (
  <PixelArt animated={animated} name="pair" width={128} />
);
