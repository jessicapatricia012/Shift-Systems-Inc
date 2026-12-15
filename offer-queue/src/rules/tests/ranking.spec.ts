import { compareEligible, sortIneligible } from '../ranking';
import type { IneligibleEmployee, RankedEligibleEmployee } from '../types';

function candidate(overrides: Partial<RankedEligibleEmployee> = {}): RankedEligibleEmployee {
  return {
    employeeId: 'E1',
    seniorityDate: '2020-01-01',
    weeklyHoursBefore: 16,
    overtime: false,
    ...overrides,
  };
}

describe('ranking rules', () => {
  it('puts a non-overtime employee first even when they are more junior', () => {
    expect(
      compareEligible(
        candidate({
          employeeId: 'E1',
          seniorityDate: '2025-01-01',
          overtime: false,
        }),
        candidate({
          employeeId: 'E2',
          seniorityDate: '2010-01-01',
          overtime: true,
        }),
      ),
    ).toBeLessThan(0);
  });

  it('uses earlier seniority date when overtime status ties', () => {
    expect(
      compareEligible(
        candidate({
          employeeId: 'E1',
          seniorityDate: '2015-01-01',
          weeklyHoursBefore: 30,
        }),
        candidate({
          employeeId: 'E2',
          seniorityDate: '2020-01-01',
          weeklyHoursBefore: 10,
        }),
      ),
    ).toBeLessThan(0);
  });

  it('uses fewer weekly hours when overtime and seniority tie', () => {
    expect(
      compareEligible(
        candidate({
          employeeId: 'E1',
          seniorityDate: '2020-01-01',
          weeklyHoursBefore: 10,
        }),
        candidate({
          employeeId: 'E2',
          seniorityDate: '2020-01-01',
          weeklyHoursBefore: 20,
        }),
      ),
    ).toBeLessThan(0);
  });

  it('uses numeric-aware ascending employee id when all earlier keys tie', () => {
    expect(
      compareEligible(
        candidate({
          employeeId: 'E10',
          seniorityDate: '2020-01-01',
          weeklyHoursBefore: 16,
        }),
        candidate({
          employeeId: 'E2',
          seniorityDate: '2020-01-01',
          weeklyHoursBefore: 16,
        }),
      ),
    ).toBeGreaterThan(0);
  });

  it('sorts ineligible employees by numeric-aware id ascending', () => {
    const employees: IneligibleEmployee[] = [
      { employeeId: 'E8', reasons: ['OVERLAP'] },
      { employeeId: 'E10', reasons: ['INSUFFICIENT_REST'] },
      { employeeId: 'E2', reasons: ['NOT_QUALIFIED'] },
    ];

    expect(sortIneligible(employees).map(({ employeeId }) => employeeId)).toEqual([
      'E2',
      'E8',
      'E10',
    ]);
  });
});
