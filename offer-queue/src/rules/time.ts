import { DateTime } from 'luxon';

export interface TimeRange {
  start: DateTime;
  end: DateTime;
}

export function parseWallClock(value: string, timezone: string): DateTime {
  const parsed = DateTime.fromFormat(value, 'yyyy-MM-dd HH:mm', { zone: timezone });

  if (!parsed.isValid) {
    throw new Error(`Invalid wall-clock time "${value}" in timezone "${timezone}".`);
  }

  return parsed;
}

export function elapsedHours(start: DateTime, end: DateTime): number {
  return end.diff(start, 'hours').hours;
}

export function getWeekBounds(openShiftStart: DateTime): TimeRange {
  const start = openShiftStart.startOf('week');

  return {
    start,
    end: start.plus({ days: 7 }),
  };
}

export function clipToWeek(interval: TimeRange, week: TimeRange): TimeRange | null {
  const start = interval.start.toMillis() > week.start.toMillis() ? interval.start : week.start;
  const end = interval.end.toMillis() < week.end.toMillis() ? interval.end : week.end;

  if (start.toMillis() >= end.toMillis()) {
    return null;
  }

  return { start, end };
}
