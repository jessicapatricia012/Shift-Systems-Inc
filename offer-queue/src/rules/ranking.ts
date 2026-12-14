import type {
  IneligibleEmployee,
  RankedEligibleEmployee,
} from './types';

export function compareEligible(
  first: RankedEligibleEmployee,
  second: RankedEligibleEmployee,
): number {
  throw new Error('not implemented');
}

export function sortIneligible<T extends IneligibleEmployee>(employees: T[]): T[] {
  throw new Error('not implemented');
}
