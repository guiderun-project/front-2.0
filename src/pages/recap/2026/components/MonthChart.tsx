import { keyframes } from '@emotion/react';
import styled from '@emotion/styled';
import type { ReactElement } from 'react';

import { HiddenText } from '@/components';

import { RECAP_FONT } from '../palette';
import type { Slide } from '../types';

const BAR_MAX = 72;
const STAGGER_MS = 90;

/** 12개월 막대그래프. 막대가 1월부터 차례로 올라온다. 강조할 달은 진하게 칠한다. */
export const MonthChart = ({ values, highlight, caption, unit }: NonNullable<Slide['chart']>): ReactElement => {
  const months = values.map((count, index) => ({ month: index + 1, count, isTop: highlight.includes(index + 1) }));
  const max = Math.max(1, ...values);

  return (
    <figure style={{ margin: 0 }}>
      {/* 카드 높이를 지키려고 화면에서는 숨기고 낭독에만 남긴다 */}
      <figcaption>
        <HiddenText>{caption}</HiddenText>
      </figcaption>
      <Chart>
        {months.map(({ month, count, isTop }) => (
          <Column key={month} data-top={isTop ? '' : undefined}>
            <HiddenText>
              {month}월 {count}
              {unit}
              {isTop ? ', 강조' : ''}
            </HiddenText>
            {/* 0인 달은 막대와 숫자를 비우고 월 이름만 둔다 */}
            {/* 횟수는 강조한 달에만 적는다. 나머지는 자리만 지켜 막대 높이를 맞춘다. */}
            <Count
              aria-hidden="true"
              style={{ animationDelay: `${month * STAGGER_MS + 300}ms`, visibility: isTop ? 'visible' : 'hidden' }}
            >
              {count || '\u00a0'}
            </Count>
            <Bar
              aria-hidden="true"
              style={{
                height: count && Math.max(3, Math.round((count / max) * BAR_MAX)),
                animationDelay: `${month * STAGGER_MS}ms`,
              }}
            />
            <Month aria-hidden="true">{month}</Month>
          </Column>
        ))}
      </Chart>
    </figure>
  );
};

const grow = keyframes`
  from { transform: scaleY(0); }
  to { transform: scaleY(1); }
`;

const appear = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const Chart = styled.ol({
  display: 'grid',
  gridTemplateColumns: 'repeat(12, 1fr)',
  alignItems: 'end',
  gap: 3,
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

const Column = styled.li({
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  minWidth: 0,
  '&:not([data-top]) > span[data-bar]': { opacity: 0.35 },
  '&[data-top] > span:last-of-type': { fontWeight: 700 },
});

const Count = styled.span({
  fontFamily: RECAP_FONT,
  fontSize: '0.75rem',
  lineHeight: 1.5,
  animation: `${appear} 300ms both`,
  '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
});

const Bar = styled((props: React.HTMLAttributes<HTMLSpanElement>) => <span data-bar="" {...props} />)({
  width: '100%',
  borderRadius: 3,
  background: 'currentColor',
  transformOrigin: 'bottom',
  animation: `${grow} 700ms cubic-bezier(0.2, 0.8, 0.2, 1) both`,
  '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
});

const Month = styled.span({ fontSize: '0.75rem', lineHeight: 1.8 });
