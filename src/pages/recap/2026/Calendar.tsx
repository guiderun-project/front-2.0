import styled from '@emotion/styled';
import { keyframes } from '@emotion/react';
import { HIGH_CONTRAST_SELECTOR } from '@/styles/highContrastStyles';
import { season, weekday, type RecapUser } from './aggregate';
import { seasonIcons } from './pixels';

const days = Array.from({ length: 12 }, (_, index) => {
  const start = new Date(Date.UTC(2026, index, 1)).toISOString().slice(0, 10);
  return {
    offset: (weekday(start) + 6) % 7,
    dates: Array.from(
      { length: new Date(Date.UTC(2026, index + 1, 0)).getUTCDate() },
      (_, i) => start.slice(0, -2) + String(i + 1).padStart(2, '0'),
    ),
  };
});
const seasons = ['봄', '여름', '가을', '겨울'];
export function Calendar({
  user,
  events,
}: {
  user: RecapUser;
  events: string[];
}) {
  const attended = new Set(user.participationDates),
    held = new Set(events);
  return (
    <Board>
      <Grid aria-hidden="true">
        {days.map(({ offset, dates }, i) => (
          <div key={i}>
            <b>{i + 1}월</b>
            <div>
              {dates.map((date, j) => (
                <i
                  key={date}
                  data-kind={
                    attended.has(date)
                      ? 'me'
                      : held.has(date)
                        ? 'event'
                        : 'none'
                  }
                  style={{
                    gridColumnStart: j === 0 ? offset + 1 : undefined,
                    animationDelay: i * 45 + 'ms',
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </Grid>
      <Legend>
        <span>
          <i data-kind="me" />내 참여
        </span>
        <span>
          <i data-kind="event" />
          GrP 모임
        </span>
        <span>
          <i data-kind="none" />
          모임 없음
        </span>
      </Legend>
      <SeasonRow>
        참여한 계절{' '}
        {seasons.map(
          (name, i) =>
            user.participationSeasons.includes(name) && (
              <span key={name}>
                <img src={seasonIcons[i]} alt="" />
                {name}
              </span>
            ),
        )}
      </SeasonRow>
      <details>
        <summary>날짜별 기록을 글로 보기</summary>
        {days.map(({ dates }, i) => {
          const list = (group: Set<string>) =>
            dates
              .filter((d) => group.has(d))
              .map((d) => Number(d.slice(-2)) + '일')
              .join(', ') || '없음';
          return (
            <section key={i}>
              <b>
                {i + 1}월 · {season(i + 1)} · {user.months[i].length}회 참여
              </b>
              <p>내 참여 {list(attended)}</p>
              <p>전체 모임 {list(held)}</p>
            </section>
          );
        })}
      </details>
    </Board>
  );
}
const fill = keyframes({
  from: { transform: 'scale(.3)' },
  to: { transform: 'scale(1)' },
});
const Board = styled.div(({ theme }) => ({
  width: '100%',
  background: 'var(--paper)',
  border: '2px solid',
  borderRadius: theme.radius.lg,
  padding: theme.spacing.lg,
  i: {
    display: 'block',
    aspectRatio: '1',
    borderRadius: '1px',
  },
  'i[data-kind=none]': {
    background: '#71869c',
    transform: 'scale(.48)',
    borderRadius: theme.radius.full,
  },
  'i[data-kind=me]': {
    background: 'var(--accent)',
    animation: `${fill} .25s ease-out backwards`,
  },
  'i[data-kind=event]': {
    background: 'var(--paper)',
    border: '1.5px solid var(--ink)',
  },
  [HIGH_CONTRAST_SELECTOR]: {
    'i[data-kind=none]': { background: 'var(--ink)' },
  },
  'summary, section': { fontSize: theme.pxToRem(15) },
  summary: {
    cursor: 'pointer',
    paddingBlock: theme.spacing.md,
    fontWeight: 700,
    textDecoration: 'underline',
  },
  section: {
    textAlign: 'left',
    paddingBlock: theme.spacing.md,
    wordBreak: 'normal',
    p: { fontSize: 'inherit' },
  },
}));
const Grid = styled.div(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: 'repeat(4,1fr)',
  gap: theme.spacing.lg,
  '> div': {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing.s,
    fontSize: theme.pxToRem(13),
  },
  '> div > div': {
    display: 'grid',
    gridTemplateColumns: 'repeat(7,1fr)',
    gap: '2px',
  },
  '@media(max-width:359px)': { gridTemplateColumns: 'repeat(3,1fr)' },
}));
const Legend = styled.div(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing.lg,
  justifyContent: 'center',
  flexWrap: 'wrap',
  marginBlock: theme.spacing.lg,
  fontSize: theme.pxToRem(14),
  fontWeight: 600,
  span: { display: 'flex', alignItems: 'center', gap: theme.spacing.s },
  i: { width: theme.pxToRem(11) },
}));
const SeasonRow = styled(Legend)(({ theme }) => ({
  marginBottom: 0,
  paddingTop: theme.spacing.md,
  borderTop: '2px dashed var(--rule)',
  img: { width: theme.pxToRem(20) },
}));
