import type { DateTime } from 'luxon';

export interface TimeRange {
  start: DateTime;
  end: DateTime;
}

export function parseWallClock(value: string, timezone: string): DateTime {
  throw new Error('not implemented');
}

export function elapsedHours(start: DateTime, end: DateTime): number {
  throw new Error('not implemented');
}

export function getWeekBounds(openShiftStart: DateTime): TimeRange {
  throw new Error('not implemented');
}

export function clipToWeek(
  interval: TimeRange,
  week: TimeRange,
): TimeRange | null {
  throw new Error('not implemented');
}
