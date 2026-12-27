import type { ReactElement } from 'react';

import type { Season } from '../types';
import { seasonPixelPath } from './seasonPixels';

export const SeasonPixel = ({ season, size = 64 }: { season: Season; size?: number }): ReactElement => (
  <svg
    aria-hidden="true"
    fill="currentColor"
    focusable="false"
    height={size}
    shapeRendering="crispEdges"
    viewBox="0 0 16 16"
    width={size}
  >
    <path d={seasonPixelPath(season)} />
  </svg>
);
