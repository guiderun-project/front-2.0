import { useNavigate } from 'react-router-dom';
import { mockDb } from '@/mocks/fixtures';
import { APP_PATH } from '@/router/path';
import { ActivitySummaryCard } from './ActivitySummaryCard';
import { toActivityWeek, type ActivityWeek } from '../activityWeeks';

// MSW 모임 일정에 맞춘 고정 52주. BE 연동 시 미리보기 제거.
export default function ActivityPreview({ scenario }: { scenario: string }) {
  const navigate = useNavigate();
  const joinedWeeks = scenario === 'new' ? 0 : scenario === 'quarter' ? 13 : 52;
  const start = Date.UTC(2025, 6, 14);
  const day = 86400000;
  const weeks = Array.from({ length: 52 }, (_, index): ActivityWeek | null => {
    if (index < 52 - joinedWeeks) return null;
    return toActivityWeek({
      weekStartDate: new Date(start + index * 7 * day)
        .toISOString()
        .slice(0, 10),
      count: 0,
    });
  });
  let competitionCount = 0;
  let trainingCount = 0;
  for (const event of mockDb.events) {
    const { date, dateText } = event.schedule;
    const week = weeks[Math.floor((Date.parse(date) - start) / (7 * day))];
    if (!week || event.deleted) continue;
    week.count++;
    (week.events ??= []).push({
      id: event.eventId,
      name: event.name,
      type: event.eventType,
      date,
      dateText,
    });
    if (event.eventType === 'COMPETITION') competitionCount++;
    else trainingCount++;
  }
  const totalCount = trainingCount + competitionCount;
  return (
    <ActivitySummaryCard
      participation={{ totalCount, competitionCount, trainingCount }}
      weeks={weeks}
      onViewActivity={() =>
        navigate(totalCount ? APP_PATH.MY_EVENTS : APP_PATH.EVENTS)
      }
    />
  );
}
