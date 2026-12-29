import { useId, useState } from 'react';
import styled from '@emotion/styled';
import type { MyActivityEventsResponse } from '@/api/types';
import { BottomSheet, QueryBoundary, Text } from '@/components';
import { highContrastBoundary } from '@/styles/highContrastStyles';
import { useContrastMode } from '@/styles/useContrastMode';
import type { ActivityWeek } from '../activityWeeks';
import { MyActivityEventCard } from '../events/components/MyActivityEventCard';
import { useWeekEvents } from '../hooks/useWeekEvents';

const levels = ['0회', '1회', '2회', '3회 이상'];

type WeeklyActivityProps = {
  weeks: (ActivityWeek | null)[];
  onSelectWeek?: (week: ActivityWeek) => void;
};

export function WeeklyActivity({ weeks, onSelectWeek }: WeeklyActivityProps) {
  const [week, select] = useState<ActivityWeek | null>(null);
  const { contrastMode } = useContrastMode();
  const hasBefore = weeks.includes(null);
  return (
    <Panel>
      <Heading>
        <Text font="body-m-sb" color="text.primary">
          최근 1년
        </Text>
        <Help />
      </Heading>
      <Grid>
        {weeks.map((item, index) => {
          if (!item) return <Dot key={index} aria-hidden />;
          const { count } = item;
          return (
            <Cell
              type="button"
              key={item.startDate}
              aria-label={item.label + ', 참여 ' + count + '회'}
              onClick={() => {
                select(item);
                onSelectWeek?.(item);
              }}
            >
              <Tile data-level={Math.min(count, 3)}>
                {contrastMode === 'high' ? count : null}
              </Tile>
            </Cell>
          );
        })}
      </Grid>
      {contrastMode !== 'high' && (
        <Legend>
          {hasBefore && (
            <span>
              <Dot />
              가입 전
            </span>
          )}
          {levels.map((label, index) => (
            <span key={label}>
              <Tile data-level={index} />
              {label}
            </span>
          ))}
        </Legend>
      )}
      <BottomSheet
        open={!!week}
        onClose={() => select(null)}
        heading={{ title: week?.label ?? '주간 활동' }}
      >
        {week && <WeekContent week={week} />}
      </BottomSheet>
    </Panel>
  );
}

function WeekContent({ week }: { week: ActivityWeek }) {
  if (week.count === 0) return <EventList events={[]} />;
  if (week.events) return <EventList events={week.events} />;
  return (
    <QueryBoundary
      key={week.startDate}
      loadingMessage="참여한 모임을 불러오는 중이에요."
      errorMessage="참여한 모임을 불러오지 못했어요."
      completionMessage="참여한 모임을 불러왔어요."
    >
      <WeekEvents week={week} />
    </QueryBoundary>
  );
}

function WeekEvents({ week }: { week: ActivityWeek }) {
  const { data } = useWeekEvents(week.startDate, week.endDate);
  return <EventList events={data} />;
}

function EventList({ events }: { events: MyActivityEventsResponse['items'] }) {
  if (events.length === 0) {
    return (
      <Empty>
        <Text font="body-m-m" color="text.secondary">
          이 주에는 참여한 모임이 없어요.
        </Text>
      </Empty>
    );
  }
  return (
    <List>
      {events.map((event) => (
        <MyActivityEventCard key={event.id} event={event} />
      ))}
    </List>
  );
}

function Help() {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <HelpButton
      type="button"
      aria-label="러닝 잔디 안내"
      aria-describedby={shown ? id : undefined}
      aria-expanded={shown}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setShown(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setShown(false);
      }}
      onClick={(e) =>
        setShown(
          e.detail === 0 || !window.matchMedia('(hover: hover)').matches
            ? !shown
            : true,
        )
      }
      onBlur={() => setShown(false)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setShown(false);
      }}
    >
      <svg aria-hidden width="18" height="18" viewBox="0 0 20 20" fill="none">
        <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="10" cy="6.3" r="1.1" fill="currentColor" />
        <path
          d="M10 9v5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
      {shown && (
        <Tip id={id} role="tooltip">
          한 칸은 한 주를 나타내요.
          <br />
          칸을 눌러 참여한 모임을 확인하세요.
        </Tip>
      )}
    </HelpButton>
  );
}

const Panel = styled.div(({ theme: t }) => ({
  width: '100%',
  borderTop: '1px solid ' + t.color.border.subtle,
  paddingTop: t.spacing.lg,
  display: 'grid',
  gap: t.spacing.md,
}));
const Heading = styled.div({
  display: 'flex',
  alignItems: 'center',
  position: 'relative',
});
const HelpButton = styled.button(({ theme: t }) => ({
  display: 'grid',
  placeItems: 'center',
  width: t.spacing['4xl'],
  height: t.spacing['4xl'],
  background: 'transparent',
  border: 0,
  padding: 0,
  color: t.color.icon.secondary,
  cursor: 'pointer',
}));
const Tip = styled.span(({ theme: t }) => ({
  ...t.typography['body-s-m'],
  textAlign: 'left',
  position: 'absolute',
  bottom: '100%',
  left: 0,
  width: 'max-content',
  maxWidth: '100%',
  padding: t.spacing.lg,
  borderRadius: t.radius.md,
  background: t.color.text.primary,
  color: t.color.text.inverse,
}));
const Grid = styled.div({
  display: 'grid',
  gridAutoFlow: 'column',
  gridTemplateRows: 'repeat(4,auto)',
  gridTemplateColumns: 'repeat(13,minmax(0,1fr))',
});
const Cell = styled.button(({ theme: t }) => ({
  cursor: 'pointer',
  padding: t.spacing.xs,
  border: 0,
  background: 'transparent',
  display: 'grid',
  placeItems: 'center',
}));
const Dot = styled.i(({ theme: t }) => ({
  placeSelf: 'center',
  width: t.spacing.s,
  height: t.spacing.s,
  borderRadius: t.radius.full,
  background: t.color.icon.tertiary,
}));
const Tile = styled.span(({ theme: t }) => ({
  ...t.typography['detail-m-r'],
  display: 'grid',
  placeItems: 'center',
  width: '100%',
  aspectRatio: '1',
  borderRadius: t.radius.xxs,
  background: t.color.bg.default,
  color: t.color.text.primary,
  '&[data-level="0"]': highContrastBoundary(t),
  '&[data-level="1"]': {
    background: t.color.bg['brand-soft2'],
    ...highContrastBoundary(t),
  },
  '&[data-level="2"]': {
    background: t.color.bg['brand-primary'],
    color: t.color.text.inverse,
  },
  '&[data-level="3"]': {
    background: t.color.bg['brand-surface'],
    color: t.color.text.inverse,
  },
}));
const Legend = styled.div(({ theme: t }) => ({
  ...t.typography['detail-m-r'],
  color: t.color.text.secondary,
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'flex-end',
  gap: t.spacing.lg,
  '& > span': { display: 'flex', alignItems: 'center', gap: t.spacing.s },
  '& [data-level]': { width: t.spacing.lg },
}));
const List = styled.ul({ padding: 0, margin: 0 });
const Empty = styled.div(({ theme }) => ({
  padding: theme.spacing['2xl'],
  textAlign: 'center',
}));
