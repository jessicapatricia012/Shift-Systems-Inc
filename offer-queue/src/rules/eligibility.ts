import type {
  AvailabilityWindow,
  Employee,
  EligibilityReason,
  Fixture,
  OpenShift,
  Shift,
} from './types';
import type { TimeRange } from './time';
import { clipToWeek, elapsedHours, getWeekBounds, parseWallClock } from './time';

function parseShift(shift: Shift, timezone: string) {
  return {
    start: parseWallClock(shift.start, timezone),
    end: parseWallClock(shift.end, timezone),
  };
}

export function weeklyHoursBefore(employee: Employee, fixture: Fixture, week: TimeRange): number {
  return employee.shifts.reduce((total, shift) => {
    const clipped = clipToWeek(parseShift(shift, fixture.timezone), week);

    return clipped === null ? total : total + elapsedHours(clipped.start, clipped.end);
  }, 0);
}

export function overlaps(first: Shift, second: Shift, timezone: string): boolean {
  const firstRange = parseShift(first, timezone);
  const secondRange = parseShift(second, timezone);

  return (
    firstRange.start.toMillis() < secondRange.end.toMillis() &&
    secondRange.start.toMillis() < firstRange.end.toMillis()
  );
}

export function hasInsufficientRest(
  existingShifts: Shift[],
  openShift: OpenShift,
  minRestHours: number,
  timezone: string,
): boolean {
  const openRange = parseShift(openShift, timezone);

  for (const existingShift of existingShifts) {
    if (overlaps(existingShift, openShift, timezone)) {
      continue;
    }

    const existingRange = parseShift(existingShift, timezone);
    const existingEnd = existingRange.end.toMillis();
    const existingStart = existingRange.start.toMillis();
    const openStart = openRange.start.toMillis();
    const openEnd = openRange.end.toMillis();

    if (
      existingEnd <= openStart &&
      elapsedHours(existingRange.end, openRange.start) < minRestHours
    ) {
      return true;
    }

    if (
      existingStart >= openEnd &&
      elapsedHours(openRange.end, existingRange.start) < minRestHours
    ) {
      return true;
    }
  }

  return false;
}

export function isCovered(
  availability: AvailabilityWindow[],
  shift: OpenShift,
  timezone: string,
): boolean {
  const shiftRange = parseShift(shift, timezone);
  const shiftStart = shiftRange.start.toMillis();
  const shiftEnd = shiftRange.end.toMillis();

  return availability.some((window) => {
    const windowRange = parseShift(window, timezone);

    return windowRange.start.toMillis() <= shiftStart && windowRange.end.toMillis() >= shiftEnd;
  });
}

export function getReasons(employee: Employee, fixture: Fixture): EligibilityReason[] {
  const { openShift, timezone, minRestHours } = fixture;
  const reasons: EligibilityReason[] = [];

  if (!employee.roles.includes(openShift.role)) {
    reasons.push('NOT_QUALIFIED');
  }

  if (!isCovered(employee.availability, openShift, timezone)) {
    reasons.push('UNAVAILABLE');
  }

  if (employee.shifts.some((shift) => overlaps(shift, openShift, timezone))) {
    reasons.push('OVERLAP');
  }

  if (hasInsufficientRest(employee.shifts, openShift, minRestHours, timezone)) {
    reasons.push('INSUFFICIENT_REST');
  }

  const openStart = parseWallClock(openShift.start, timezone);
  const week = getWeekBounds(openStart);
  const hoursBefore = weeklyHoursBefore(employee, fixture, week);
  const clippedOpenShift = clipToWeek(parseShift(openShift, timezone), week);
  const weeklyHoursAfter =
    hoursBefore +
    (clippedOpenShift === null ? 0 : elapsedHours(clippedOpenShift.start, clippedOpenShift.end));

  if (weeklyHoursAfter > employee.maxWeeklyHours) {
    reasons.push('OVER_MAX_HOURS');
  }

  return reasons;
}
