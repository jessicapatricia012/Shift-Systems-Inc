import { computeOfferQueue } from '../offer-queue';
import type { Employee, Fixture, Shift } from '../types';
import fixtureData from '../../../public/fixture.json';

const fixture = fixtureData as Fixture;

function employeeForHours(id: string, seniorityDate: string, shifts: Shift[]): Employee {
  return {
    id,
    name: id,
    roles: ['forklift'],
    seniorityDate,
    maxWeeklyHours: 48,
    availability: [{ start: '2026-10-31 18:00', end: '2026-11-01 12:00' }],
    shifts,
  };
}

function thirtyNineWeeklyHours(): Shift[] {
  return [
    { start: '2026-10-26 08:00', end: '2026-10-26 16:00' },
    { start: '2026-10-27 08:00', end: '2026-10-27 16:00' },
    { start: '2026-10-28 08:00', end: '2026-10-28 16:00' },
    { start: '2026-10-29 08:00', end: '2026-10-29 16:00' },
    { start: '2026-10-30 08:00', end: '2026-10-30 15:00' },
  ];
}

describe('offer queue integration', () => {
  it('returns the hand-traced result for the supplied fixture', () => {
    expect(computeOfferQueue(fixture)).toEqual({
      shiftId: 'S-100',
      shiftHours: 9,
      eligible: [
        {
          rank: 1,
          employeeId: 'E5',
          weeklyHoursAfter: 25,
          overtime: false,
        },
        {
          rank: 2,
          employeeId: 'E2',
          weeklyHoursAfter: 33,
          overtime: false,
        },
        {
          rank: 3,
          employeeId: 'E7',
          weeklyHoursAfter: 25,
          overtime: false,
        },
        {
          rank: 4,
          employeeId: 'E1',
          weeklyHoursAfter: 41,
          overtime: true,
        },
      ],
      ineligible: [
        { employeeId: 'E3', reasons: ['INSUFFICIENT_REST'] },
        { employeeId: 'E4', reasons: ['NOT_QUALIFIED', 'UNAVAILABLE'] },
        { employeeId: 'E6', reasons: ['OVER_MAX_HOURS'] },
        { employeeId: 'E8', reasons: ['OVERLAP'] },
      ],
    });
  });

  it('uses the seven-hour spring DST shift for weekly hours and eligibility', () => {
    const shifts = [
      { start: '2026-03-02 08:00', end: '2026-03-02 16:00' },
      { start: '2026-03-03 08:00', end: '2026-03-03 16:00' },
      { start: '2026-03-04 08:00', end: '2026-03-04 16:00' },
      { start: '2026-03-05 08:00', end: '2026-03-05 16:00' },
    ];
    const availability = [{ start: '2026-03-07 22:00', end: '2026-03-08 06:00' }];
    const springFixture: Fixture = {
      ...fixture,
      openShift: {
        id: 'S-SPRING',
        role: 'forklift',
        start: '2026-03-07 22:00',
        end: '2026-03-08 06:00',
      },
      employees: [
        { ...employeeForHours('E39', '2020-01-01', shifts), maxWeeklyHours: 39, availability },
        { ...employeeForHours('E38', '2020-01-01', shifts), maxWeeklyHours: 38, availability },
      ],
    };

    expect(computeOfferQueue(springFixture)).toEqual({
      shiftId: 'S-SPRING',
      shiftHours: 7,
      eligible: [{ rank: 1, employeeId: 'E39', weeklyHoursAfter: 39, overtime: false }],
      ineligible: [{ employeeId: 'E38', reasons: ['OVER_MAX_HOURS'] }],
    });
  });

  it('marks exactly 40 weekly hours as non-overtime and 41 as overtime', () => {
    const fixtureAtOvertimeBoundary: Fixture = {
      ...fixture,
      employees: [
        employeeForHours('E40', '2025-01-01', [
          { start: '2026-10-26 08:00', end: '2026-10-26 16:00' },
          { start: '2026-10-27 08:00', end: '2026-10-27 16:00' },
          { start: '2026-10-28 08:00', end: '2026-10-28 16:00' },
          { start: '2026-10-29 08:00', end: '2026-10-29 15:00' },
        ]),
        employeeForHours('E41', '2010-01-01', [
          { start: '2026-10-26 08:00', end: '2026-10-26 16:00' },
          { start: '2026-10-27 08:00', end: '2026-10-27 16:00' },
          { start: '2026-10-28 08:00', end: '2026-10-28 16:00' },
          { start: '2026-10-29 08:00', end: '2026-10-29 16:00' },
        ]),
      ],
    };

    expect(computeOfferQueue(fixtureAtOvertimeBoundary).eligible).toEqual([
      {
        rank: 1,
        employeeId: 'E40',
        weeklyHoursAfter: 40,
        overtime: false,
      },
      {
        rank: 2,
        employeeId: 'E41',
        weeklyHoursAfter: 41,
        overtime: true,
      },
    ]);
  });

  it('counts only the open-shift portion inside its start week for weekly hours', () => {
    const openShift = {
      id: 'S-NEXT-WEEK',
      role: 'forklift',
      start: '2026-11-01 22:00',
      end: '2026-11-02 06:00',
    };
    const availability = [{ start: '2026-11-01 18:00', end: '2026-11-02 06:00' }];
    const fixtureWithCrossWeekShift: Fixture = {
      ...fixture,
      openShift,
      employees: [
        {
          ...employeeForHours('E48', '2020-01-01', thirtyNineWeeklyHours()),
          availability,
        },
        {
          ...employeeForHours('E40', '2020-01-01', thirtyNineWeeklyHours()),
          availability,
          maxWeeklyHours: 40,
        },
      ],
    };

    expect(computeOfferQueue(fixtureWithCrossWeekShift)).toEqual({
      shiftId: 'S-NEXT-WEEK',
      shiftHours: 8,
      eligible: [
        {
          rank: 1,
          employeeId: 'E48',
          weeklyHoursAfter: 41,
          overtime: true,
        },
      ],
      ineligible: [{ employeeId: 'E40', reasons: ['OVER_MAX_HOURS'] }],
    });
  });

  it('returns empty eligible and ineligible lists when there are no employees', () => {
    expect(computeOfferQueue({ ...fixture, employees: [] })).toEqual({
      shiftId: 'S-100',
      shiftHours: 9,
      eligible: [],
      ineligible: [],
    });
  });

  it('returns no weekly hours before the open shift for an employee with no shifts', () => {
    expect(
      computeOfferQueue({
        ...fixture,
        employees: [employeeForHours('E0', '2020-01-01', [])],
      }).eligible,
    ).toEqual([
      {
        rank: 1,
        employeeId: 'E0',
        weeklyHoursAfter: 9,
        overtime: false,
      },
    ]);
  });

  it('returns an empty eligible list when every employee is ineligible', () => {
    const unqualifiedEmployee = {
      ...employeeForHours('E0', '2020-01-01', []),
      roles: ['picker'],
    };

    expect(computeOfferQueue({ ...fixture, employees: [unqualifiedEmployee] })).toEqual({
      shiftId: 'S-100',
      shiftHours: 9,
      eligible: [],
      ineligible: [{ employeeId: 'E0', reasons: ['NOT_QUALIFIED'] }],
    });
  });
});
