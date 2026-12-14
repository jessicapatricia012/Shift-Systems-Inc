import type {
  AvailabilityWindow,
  Employee,
  EligibilityReason,
  Fixture,
  OpenShift,
  Shift,
} from './types';

export function overlaps(
  first: Shift,
  second: Shift,
  timezone: string,
): boolean {
  throw new Error('not implemented');
}

export function hasInsufficientRest(
  existingShifts: Shift[],
  openShift: OpenShift,
  minRestHours: number,
  timezone: string,
): boolean {
  throw new Error('not implemented');
}

export function isCovered(
  availability: AvailabilityWindow[],
  shift: OpenShift,
  timezone: string,
): boolean {
  throw new Error('not implemented');
}

export function getReasons(
  employee: Employee,
  fixture: Fixture,
): EligibilityReason[] {
  throw new Error('not implemented');
}
