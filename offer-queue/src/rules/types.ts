export interface Shift {
  start: string;
  end: string;
}

export interface OpenShift extends Shift {
  id: string;
  role: string;
}

export interface AvailabilityWindow {
  start: string;
  end: string;
}

export interface Employee {
  id: string;
  name: string;
  roles: string[];
  seniorityDate: string;
  maxWeeklyHours: number;
  availability: AvailabilityWindow[];
  shifts: Shift[];
}

export interface Fixture {
  timezone: string;
  overtimeThresholdHours: number;
  minRestHours: number;
  openShift: OpenShift;
  employees: Employee[];
}

export type EligibilityReason =
  | 'NOT_QUALIFIED'
  | 'UNAVAILABLE'
  | 'OVERLAP'
  | 'INSUFFICIENT_REST'
  | 'OVER_MAX_HOURS';

export interface EligibleEmployee {
  rank: number;
  employeeId: string;
  weeklyHoursAfter: number;
  overtime: boolean;
}

export interface IneligibleEmployee {
  employeeId: string;
  reasons: EligibilityReason[];
}

export interface OfferQueueResult {
  shiftId: string;
  shiftHours: number;
  eligible: EligibleEmployee[];
  ineligible: IneligibleEmployee[];
}

export interface RankedEligibleEmployee {
  employeeId: string;
  seniorityDate: string;
  weeklyHoursBefore: number;
  overtime: boolean;
}
