import { getReasons, hasInsufficientRest, isCovered, overlaps } from '../eligibility';
import type { AvailabilityWindow, Employee, Fixture, OpenShift, Shift } from '../types';

const timezone = 'America/Toronto';

const openShift: OpenShift = {
  id: 'S-100',
  role: 'forklift',
  start: '2026-10-31 22:00',
  end: '2026-11-01 06:00',
};

const fullAvailability: AvailabilityWindow[] = [
  { start: '2026-10-31 18:00', end: '2026-11-01 12:00' },
];

function shift(start: string, end: string): Shift {
  return { start, end };
}

function employee(overrides: Partial<Employee> = {}): Employee {
  return {
    id: 'E0',
    name: 'Test Employee',
    roles: ['forklift'],
    seniorityDate: '2020-01-01',
    maxWeeklyHours: 48,
    availability: fullAvailability,
    shifts: [],
    ...overrides,
  };
}

function fixture(overrides: Partial<Fixture> = {}): Fixture {
  return {
    timezone,
    overtimeThresholdHours: 40,
    minRestHours: 8,
    openShift,
    employees: [],
    ...overrides,
  };
}

describe('eligibility rules', () => {
  it('does not count a shift ending exactly when the open shift starts as overlapping', () => {
    expect(overlaps(shift('2026-10-31 14:00', '2026-10-31 22:00'), openShift, timezone)).toBe(
      false,
    );
  });

  it('does not count a shift starting exactly when the open shift ends as overlapping', () => {
    expect(overlaps(shift('2026-11-01 06:00', '2026-11-01 14:00'), openShift, timezone)).toBe(
      false,
    );
  });

  it('detects overlap one minute inside either end of the open shift', () => {
    expect(overlaps(shift('2026-10-31 21:59', '2026-10-31 23:00'), openShift, timezone)).toBe(true);
    expect(overlaps(shift('2026-11-01 05:59', '2026-11-01 07:00'), openShift, timezone)).toBe(true);
  });

  it('returns false for an existing shift far from the open shift', () => {
    expect(overlaps(shift('2026-10-26 08:00', '2026-10-26 16:00'), openShift, timezone)).toBe(
      false,
    );
  });

  it('detects an existing shift that fully contains the open shift', () => {
    expect(overlaps(shift('2026-10-31 21:00', '2026-11-01 07:00'), openShift, timezone)).toBe(true);
  });

  it('allows exactly eight hours of rest before the open shift', () => {
    expect(
      hasInsufficientRest([shift('2026-10-31 06:00', '2026-10-31 14:00')], openShift, 8, timezone),
    ).toBe(false);
  });

  it('rejects one minute less than eight hours of rest before the open shift', () => {
    expect(
      hasInsufficientRest([shift('2026-10-31 06:01', '2026-10-31 14:01')], openShift, 8, timezone),
    ).toBe(true);
  });

  it('allows exactly eight hours of rest after the open shift', () => {
    expect(
      hasInsufficientRest([shift('2026-11-01 14:00', '2026-11-01 22:00')], openShift, 8, timezone),
    ).toBe(false);
  });

  it('rejects one minute less than eight hours of rest after the open shift', () => {
    expect(
      hasInsufficientRest([shift('2026-11-01 13:59', '2026-11-01 21:59')], openShift, 8, timezone),
    ).toBe(true);
  });

  it('measures a rest gap across the DST change as nine elapsed hours', () => {
    const openShiftAfterDst: OpenShift = {
      ...openShift,
      start: '2026-11-01 06:00',
      end: '2026-11-01 14:00',
    };

    expect(
      hasInsufficientRest(
        [shift('2026-10-31 14:00', '2026-10-31 22:00')],
        openShiftAfterDst,
        9,
        timezone,
      ),
    ).toBe(false);
  });

  it('checks the rest boundary using elapsed hours across the spring DST change', () => {
    const springOpenShift: OpenShift = {
      ...openShift,
      start: '2026-03-08 06:00',
      end: '2026-03-08 14:00',
    };

    expect(
      hasInsufficientRest(
        [shift('2026-03-07 14:00', '2026-03-07 22:00')],
        springOpenShift,
        7,
        timezone,
      ),
    ).toBe(false);
    expect(
      hasInsufficientRest(
        [shift('2026-03-07 14:01', '2026-03-07 22:01')],
        springOpenShift,
        7,
        timezone,
      ),
    ).toBe(true);
  });

  it('reports an overlapping shift without also reporting insufficient rest', () => {
    const employeeWithOverlap = employee({
      shifts: [shift('2026-10-31 21:00', '2026-10-31 23:00')],
    });

    expect(hasInsufficientRest(employeeWithOverlap.shifts, openShift, 8, timezone)).toBe(false);
    expect(getReasons(employeeWithOverlap, fixture())).toEqual(['OVERLAP']);
  });

  it('does not merge separate availability windows to cover a shift', () => {
    const availability: AvailabilityWindow[] = [
      { start: '2026-10-31 18:00', end: '2026-11-01 02:00' },
      { start: '2026-11-01 02:00', end: '2026-11-01 12:00' },
    ];

    expect(isCovered(availability, openShift, timezone)).toBe(false);
  });

  it('accepts a single availability window ending exactly at the shift end', () => {
    expect(
      isCovered([{ start: '2026-10-31 18:00', end: '2026-11-01 06:00' }], openShift, timezone),
    ).toBe(true);
  });

  it('rejects a window that starts after the open shift has started', () => {
    expect(
      isCovered([{ start: '2026-10-31 22:01', end: '2026-11-01 06:00' }], openShift, timezone),
    ).toBe(false);
  });

  it('returns no reasons for an employee with no eligibility issues', () => {
    expect(getReasons(employee(), fixture())).toEqual([]);
  });

  it('returns UNAVAILABLE for an employee with no availability windows', () => {
    expect(getReasons(employee({ availability: [] }), fixture())).toEqual(['UNAVAILABLE']);
  });

  it('qualifies an employee when one of multiple roles matches', () => {
    expect(getReasons(employee({ roles: ['picker', 'forklift'] }), fixture())).toEqual([]);
  });

  it('reports NOT_QUALIFIED when the employee lacks the open shift role', () => {
    expect(getReasons(employee({ roles: ['picker'] }), fixture())).toEqual(['NOT_QUALIFIED']);
  });

  it('allows weekly hours plus shift hours to equal the maximum', () => {
    const employeeAtMaximum = employee({
      maxWeeklyHours: 41,
      shifts: [
        shift('2026-10-26 08:00', '2026-10-26 16:00'),
        shift('2026-10-27 08:00', '2026-10-27 16:00'),
        shift('2026-10-28 08:00', '2026-10-28 16:00'),
        shift('2026-10-29 08:00', '2026-10-29 16:00'),
      ],
    });

    expect(getReasons(employeeAtMaximum, fixture())).not.toContain('OVER_MAX_HOURS');
  });

  it('reports OVER_MAX_HOURS when weekly hours plus shift hours exceed the maximum', () => {
    const fay = employee({
      id: 'E6',
      maxWeeklyHours: 40,
      shifts: [
        shift('2026-10-26 08:00', '2026-10-26 16:00'),
        shift('2026-10-27 08:00', '2026-10-27 16:00'),
        shift('2026-10-28 08:00', '2026-10-28 16:00'),
        shift('2026-10-29 08:00', '2026-10-29 16:00'),
      ],
    });

    expect(getReasons(fay, fixture())).toEqual(['OVER_MAX_HOURS']);
  });

  it('counts only the part of an existing shift inside the week', () => {
    const clippedShift = employee({
      maxWeeklyHours: 13,
      shifts: [shift('2026-10-25 20:00', '2026-10-26 04:00')],
    });

    expect(getReasons(clippedShift, fixture())).not.toContain('OVER_MAX_HOURS');
  });

  it('counts the repeated DST hour in an existing shift weekly total', () => {
    const openShiftAfterDst: OpenShift = {
      ...openShift,
      start: '2026-11-01 14:00',
      end: '2026-11-01 22:00',
    };
    const employeeWithDstShift = employee({
      maxWeeklyHours: 16,
      availability: [{ start: '2026-11-01 14:00', end: '2026-11-01 22:00' }],
      shifts: [shift('2026-11-01 00:00', '2026-11-01 08:00')],
    });

    expect(
      getReasons(employeeWithDstShift, fixture({ minRestHours: 5, openShift: openShiftAfterDst })),
    ).toEqual(['OVER_MAX_HOURS']);
  });

  it('returns the complete reason list in the specified order', () => {
    const employeeWithEveryReason = employee({
      roles: ['picker'],
      availability: [{ start: '2026-10-31 18:00', end: '2026-10-31 23:00' }],
      maxWeeklyHours: 0,
      shifts: [
        shift('2026-10-31 21:00', '2026-10-31 23:00'),
        shift('2026-10-31 06:01', '2026-10-31 14:01'),
      ],
    });

    expect(getReasons(employeeWithEveryReason, fixture())).toEqual([
      'NOT_QUALIFIED',
      'UNAVAILABLE',
      'OVERLAP',
      'INSUFFICIENT_REST',
      'OVER_MAX_HOURS',
    ]);
  });

  it('reports Dee as not qualified and unavailable', () => {
    const dee = employee({
      id: 'E4',
      roles: ['picker'],
      availability: [{ start: '2026-10-31 18:00', end: '2026-10-31 23:00' }],
    });

    expect(getReasons(dee, fixture())).toEqual(['NOT_QUALIFIED', 'UNAVAILABLE']);
  });
});
