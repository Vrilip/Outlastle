import { dateToDay } from '../core/puzzle-day';
import { activityCalendar, weekdayIndex } from './activity';
import { ResultRow } from './stats';

const win = (puzzle_date: string, guesses: number, mode: ResultRow['mode'] = 'rig'): ResultRow => ({
  mode,
  puzzle_date,
  guesses,
  solved: true,
});

describe('weekdayIndex', () => {
  it('counts Monday as 0 and Sunday as 6', () => {
    expect(weekdayIndex(dateToDay('2026-12-21'))).toBe(0); // a Monday
    expect(weekdayIndex(dateToDay('2026-12-20'))).toBe(6); // a Sunday
  });
});

describe('activityCalendar', () => {
  it('has 53 Monday-to-Sunday weeks ending with this week, with no squares after today', () => {
    const cal = activityCalendar([], '2026-12-23'); // a Wednesday
    expect(cal.weeks.length).toBe(53);
    const last = cal.weeks[52];
    expect(last.start).toBe('2026-12-21');
    expect(last.days.map((d) => d?.date ?? null)).toEqual([
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
      null,
      null,
      null,
      null,
    ]);
    expect(cal.weeks[0].days.every((d) => d !== null)).toBe(true);
  });

  it('gets greener with each board solved that day', () => {
    const cal = activityCalendar(
      [
        win('2026-12-21', 3, 'character'),
        win('2026-12-21', 4, 'map'),
        win('2026-12-21', 2, 'rig'),
        win('2026-12-22', 5, 'amp'),
      ],
      '2026-12-22',
    );
    const [mon, tue] = cal.weeks[52].days;
    expect(mon).toMatchObject({ solved: 3, level: 3, gold: false });
    expect(mon?.label).toBe('21.12.2026: 3 boards solved');
    expect(tue).toMatchObject({ solved: 1, level: 1 });
    expect(cal).toMatchObject({ activeDays: 2, boardsSolved: 4, goldDays: 0 });
  });

  it('turns a day gold when any board was solved on the first guess', () => {
    const cal = activityCalendar([win('2026-12-21', 1), win('2026-12-21', 6, 'map')], '2026-12-21');
    const mon = cal.weeks[52].days[0];
    expect(mon).toMatchObject({ solved: 2, gold: true });
    expect(mon?.label).toBe('21.12.2026: 2 boards solved, one on the first try');
    expect(cal.goldDays).toBe(1);
  });

  it('ignores unsolved rows and results older than the calendar', () => {
    const cal = activityCalendar(
      [{ ...win('2026-12-21', 1), solved: false }, win('2020-01-01', 2)],
      '2026-12-21',
    );
    expect(cal).toMatchObject({ activeDays: 0, boardsSolved: 0, goldDays: 0 });
  });

  it('labels the weeks where a month starts', () => {
    const cal = activityCalendar([], '2026-12-21');
    const months = cal.weeks.map((w) => w.month).filter(Boolean);
    // The first week (22.12.2025) would say Dec, but January starts the week after,
    // so that label is dropped to keep the two from overlapping.
    expect(cal.weeks[0].month).toBe('');
    expect(months).toEqual([
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ]);
  });

  it('keeps the first month label when the next month is far enough away', () => {
    expect(activityCalendar([], '2026-12-07').weeks[0].month).toBe('Dec'); // starts 8.12.2025
  });
});
