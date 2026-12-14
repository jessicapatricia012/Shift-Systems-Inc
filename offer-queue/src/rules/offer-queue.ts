import { clipToWeek, elapsedHours, getWeekBounds, parseWallClock } from './time';
import { getReasons } from './eligibility';
import { compareEligible, sortIneligible } from './ranking';
import type {
  Fixture,
  IneligibleEmployee,
  OfferQueueResult,
  RankedEligibleEmployee,
} from './types';

interface EligibleCandidate extends RankedEligibleEmployee {
  weeklyHoursAfter: number;
}

function weeklyHoursBefore(
  employee: Fixture['employees'][number],
  fixture: Fixture,
  week: ReturnType<typeof getWeekBounds>,
): number {
  return employee.shifts.reduce((total, shift) => {
    const interval = {
      start: parseWallClock(shift.start, fixture.timezone),
      end: parseWallClock(shift.end, fixture.timezone),
    };
    const clipped = clipToWeek(interval, week);

    return clipped === null ? total : total + elapsedHours(clipped.start, clipped.end);
  }, 0);
}

export function computeOfferQueue(fixture: Fixture): OfferQueueResult {
  const { openShift, timezone } = fixture;
  const openShiftStart = parseWallClock(openShift.start, timezone);
  const openShiftEnd = parseWallClock(openShift.end, timezone);
  const week = getWeekBounds(openShiftStart);
  const clippedOpenShift = clipToWeek({ start: openShiftStart, end: openShiftEnd }, week);
  const shiftHours = elapsedHours(openShiftStart, openShiftEnd);
  const openShiftHoursInWeek =
    clippedOpenShift === null ? 0 : elapsedHours(clippedOpenShift.start, clippedOpenShift.end);
  const eligibleCandidates: EligibleCandidate[] = [];
  const ineligible: IneligibleEmployee[] = [];

  for (const employee of fixture.employees) {
    const reasons = getReasons(employee, fixture);

    if (reasons.length > 0) {
      ineligible.push({ employeeId: employee.id, reasons });
      continue;
    }

    const before = weeklyHoursBefore(employee, fixture, week);
    const after = before + openShiftHoursInWeek;

    eligibleCandidates.push({
      employeeId: employee.id,
      seniorityDate: employee.seniorityDate,
      weeklyHoursBefore: before,
      weeklyHoursAfter: after,
      overtime: after > fixture.overtimeThresholdHours,
    });
  }

  eligibleCandidates.sort(compareEligible);

  return {
    shiftId: openShift.id,
    shiftHours,
    eligible: eligibleCandidates.map((candidate, index) => ({
      rank: index + 1,
      employeeId: candidate.employeeId,
      weeklyHoursAfter: candidate.weeklyHoursAfter,
      overtime: candidate.overtime,
    })),
    ineligible: sortIneligible(ineligible),
  };
}
