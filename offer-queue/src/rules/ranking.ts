import type { IneligibleEmployee, RankedEligibleEmployee } from './types';

const employeeIdCollator = new Intl.Collator('en', { numeric: true });

function compareEmployeeIds(first: string, second: string): number {
  return employeeIdCollator.compare(first, second);
}

export function compareEligible(
  first: RankedEligibleEmployee,
  second: RankedEligibleEmployee,
): number {
  if (first.overtime !== second.overtime) {
    return first.overtime ? 1 : -1;
  }

  if (first.seniorityDate !== second.seniorityDate) {
    return first.seniorityDate < second.seniorityDate ? -1 : 1;
  }

  if (first.weeklyHoursBefore !== second.weeklyHoursBefore) {
    return first.weeklyHoursBefore - second.weeklyHoursBefore;
  }

  if (first.employeeId !== second.employeeId) {
    return compareEmployeeIds(first.employeeId, second.employeeId);
  }

  return 0;
}

export function sortIneligible<T extends IneligibleEmployee>(employees: T[]): T[] {
  return [...employees].sort((first, second) => {
    if (first.employeeId === second.employeeId) {
      return 0;
    }

    return compareEmployeeIds(first.employeeId, second.employeeId);
  });
}
