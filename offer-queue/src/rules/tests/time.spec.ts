import { clipToWeek, elapsedHours, getWeekBounds, parseWallClock, type TimeRange } from '../time';

const timezone = 'America/Toronto';

function wallClock(value: string) {
  return parseWallClock(value, timezone);
}

function range(start: string, end: string): TimeRange {
  return {
    start: wallClock(start),
    end: wallClock(end),
  };
}

describe('time utilities', () => {
  it('counts the repeated DST hour as real elapsed time', () => {
    expect(elapsedHours(wallClock('2026-10-31 22:00'), wallClock('2026-11-01 06:00'))).toBe(9);
  });

  it('counts seven elapsed hours across the spring DST change', () => {
    expect(elapsedHours(wallClock('2026-03-07 22:00'), wallClock('2026-03-08 06:00'))).toBe(7);
  });

  it('counts an ordinary eight-hour shift as eight elapsed hours', () => {
    expect(elapsedHours(wallClock('2026-10-26 08:00'), wallClock('2026-10-26 16:00'))).toBe(8);
  });

  it('returns the local Monday-to-Monday week containing the open shift start', () => {
    const week = getWeekBounds(wallClock('2026-10-31 22:00'));

    expect(week.start.toFormat('yyyy-MM-dd HH:mm')).toBe('2026-10-26 00:00');
    expect(week.end.toFormat('yyyy-MM-dd HH:mm')).toBe('2026-11-02 00:00');
    expect(elapsedHours(week.start, week.end)).toBe(169);
  });

  it('returns a 167-hour local week across the spring DST change', () => {
    const week = getWeekBounds(wallClock('2026-03-07 22:00'));

    expect(week.start.toFormat('yyyy-MM-dd HH:mm')).toBe('2026-03-02 00:00');
    expect(week.end.toFormat('yyyy-MM-dd HH:mm')).toBe('2026-03-09 00:00');
    expect(elapsedHours(week.start, week.end)).toBe(167);
  });

  it('clips an interval that starts before the week', () => {
    const week = getWeekBounds(wallClock('2026-10-31 22:00'));
    const clipped = clipToWeek(range('2026-10-25 20:00', '2026-10-26 04:00'), week);

    expect(clipped).not.toBeNull();
    if (clipped === null) {
      throw new Error('Expected the interval to intersect the week');
    }
    expect(clipped.start.toFormat('yyyy-MM-dd HH:mm')).toBe('2026-10-26 00:00');
    expect(elapsedHours(clipped.start, clipped.end)).toBe(4);
  });

  it('clips an interval that ends after the week', () => {
    const week = getWeekBounds(wallClock('2026-10-31 22:00'));
    const clipped = clipToWeek(range('2026-11-01 22:00', '2026-11-02 06:00'), week);

    expect(clipped).not.toBeNull();
    if (clipped === null) {
      throw new Error('Expected the interval to intersect the week');
    }
    expect(clipped.end.toFormat('yyyy-MM-dd HH:mm')).toBe('2026-11-02 00:00');
    expect(elapsedHours(clipped.start, clipped.end)).toBe(2);
  });

  it('represents an interval entirely outside the week as no intersection', () => {
    const week = getWeekBounds(wallClock('2026-10-31 22:00'));

    // The signature represents zero clipped hours with null.
    expect(clipToWeek(range('2026-10-25 08:00', '2026-10-25 10:00'), week)).toBeNull();
  });
});
