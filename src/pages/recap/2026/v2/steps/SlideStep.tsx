import styled from '@emotion/styled';
import type { ReactElement } from 'react';

import { FactList } from '../components/FactList';
import { MonthChart } from '../components/MonthChart';
import { CalendarScene, ClockScene, LinkScene, SeasonScene } from '../components/PixelScene';
import { PanelNumber, RecapPanel } from '../components/RecapPanel';
import { PixelArt } from '../components/PixelArt';
import { CountUp, StatPair, StepContent, StepFooter, StepNav } from '../components/ui';
import type { SlideArt } from '../types';
import type { StepProps } from './types';

const artOf = (art: SlideArt): ReactElement => {
  // 카드 안에서는 러너 한 명만, 다른 장표의 그림과 비슷한 크기로 보여준다.
  if (art === 'pair') return <PixelArt animated name="runner" width={125} />;
  if (art === 'calendar') return <CalendarScene />;
  if (art === 'link') return <LinkScene />;
  if (art === 'clock') return <ClockScene />;
  return <SeasonScene season={art} />;
};

/** 모든 데이터 장표의 공통 틀: 제목 → 인트로 → 큰 숫자나 그래프 → 하단 지표 */
export const SlideStep = ({ slide, onPrev, onNext }: StepProps): ReactElement => {
  if (!slide) return <></>;
  const { number, note, chart, timeline, bottom, bottomStyle } = slide;

  return (
    <>
      <StepContent>
        <RecapPanel
          title={slide.title}
          label={slide.intro}
          heading={slide.heading}
          art={artOf(slide.art)}
          chart={chart !== undefined}
          after={
            bottom.length > 0 &&
            (bottomStyle === 'list' ? <FactList items={bottom} /> : <StatPair items={bottom} />)
          }
        >
          {number && !timeline && (
            // 1,000 이상의 긴 값은 한 단계 작게
            <PanelNumber data-long={number.value >= 1000 || undefined}>
              <CountUp suffix={number.suffix} value={number.value} />
            </PanelNumber>
          )}
          {note && <Note>{note}</Note>}
          {chart && <MonthChart {...chart} />}
          {/* 연도·월 막대가 있으면 큰 숫자를 막대 바로 위에 붙인다 */}
          {timeline && (
            <Tenure>
              {number && (
                // 1,000 이상의 긴 값은 한 단계 작게
                <PanelNumber data-long={number.value >= 1000 || undefined}>
                  <CountUp suffix={number.suffix} value={number.value} />
                </PanelNumber>
              )}
              <Timeline>
                {timeline.map(({ label, filled }) => (
                  <li aria-label={`${label}${label.length === 4 ? '년' : '월'} ${filled ? '참여' : '쉼'}`} data-filled={filled || undefined} key={label}>
                    <span aria-hidden="true">{label}</span>
                  </li>
                ))}
              </Timeline>
            </Tenure>
          )}
        </RecapPanel>
      </StepContent>
      <StepFooter>
        <StepNav onNext={onNext} onPrev={onPrev} />
      </StepFooter>
    </>
  );
};

// 글꼴 아래 여백이 약 4px 있어, 20px 을 더하면 눈에는 24px 간격이 된다.
const Tenure = styled.div(({ theme }) => ({ display: 'grid', gap: theme.pxToRem(20) }));

const Note = styled.p(({ theme }) => ({
  margin: 0,
  fontSize: theme.pxToRem(14),
  lineHeight: 1.4,
  wordBreak: 'keep-all',
}));

// 참여한 칸만 채우고, 쉰 칸은 점선으로 비워 색 없이도 구분한다.
const Timeline = styled.ol(({ theme }) => ({
  display: 'grid',
  gridAutoFlow: 'column',
  gridAutoColumns: '1fr',
  gap: theme.pxToRem(3),
  margin: 0,
  padding: 0,
  listStyle: 'none',
  fontSize: theme.pxToRem(12),
  textAlign: 'center',
  '& li': { borderTop: '6px dotted currentColor', paddingTop: theme.pxToRem(4) },
  '& li[data-filled]': { borderTopStyle: 'solid', fontWeight: 700 },
}));
