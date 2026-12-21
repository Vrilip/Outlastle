// The daily-activity calendar on the stats pages: one square per day, like GitHub's
// contribution graph. Pure, so it is easy to test.
import { dateToDay, dayToDate, displayDate } from '../core/puzzle-day';
import { plural, ResultRow } from './stats';

/** How many weeks the calendar shows, ending with this week (a year, like GitHub). */
export const ACTIVITY_WEEKS = 53;

/** 0 = nothing solved, 1–4 = boards solved that day (there are four modes). */
export type ActivityLevel = 0 | 1 | 2 | 3 | 4;

export interface ActivityDay {
  date: string;
  solved: number;
  level: ActivityLevel;
  /** A board was solved on the first guess that day. */
  gold: boolean;
  /** e.g. "21.12.2026: 3 boards solved, one on the first try". */
  label: string;
}

export interface ActivityWeek {
  /** The Monday that starts this week, "YYYY-MM-DD". */
  start: string;
  /** Short month name when this week holds the 1st of a month (or is the first week), else ''. */
  month: string;
  /** Monday to Sunday. null for days after today. */
  days: (ActivityDay | null)[];
}

export interface ActivityCalendar {
  weeks: ActivityWeek[];
  activeDays: number;
  boardsSolved: number;
  goldDays: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 0 for Monday … 6 for Sunday. Day 0 (1 January 1970) was a Thursday. */
export function weekdayIndex(day: number): number {
  return (((day + 3) % 7) + 7) % 7;
}

/** Builds the calendar for the weeks up to and including `today` ("YYYY-MM-DD", Skopje). */
export function activityCalendar(
  rows: readonly ResultRow[],
  today: string,
  weekCount = ACTIVITY_WEEKS,
): ActivityCalendar {
  const byDate = new Map<string, { solved: number; gold: boolean }>();
  for (const row of rows) {
    if (!row.solved) continue;
    const entry = byDate.get(row.puzzle_date) ?? { solved: 0, gold: false };
    entry.solved += 1;
    entry.gold ||= row.guesses === 1;
    byDate.set(row.puzzle_date, entry);
  }

  const todayDay = dateToDay(today);
  const firstDay = todayDay - weekdayIndex(todayDay) - (weekCount - 1) * 7;
  const weeks: ActivityWeek[] = [];
  let activeDays = 0;
  let boardsSolved = 0;
  let goldDays = 0;

  for (let w = 0; w < weekCount; w++) {
    const startDay = firstDay + w * 7;
    const days: (ActivityDay | null)[] = [];
    let month = '';
    for (let d = 0; d < 7; d++) {
      const day = startDay + d;
      const date = dayToDate(day);
      if (w === 0 && d === 0) month = MONTHS[Number(date.slice(5, 7)) - 1];
      if (date.endsWith('-01')) month = MONTHS[Number(date.slice(5, 7)) - 1];
      if (day > todayDay) {
        days.push(null);
        continue;
      }
      const entry = byDate.get(date);
      const solved = Math.min(entry?.solved ?? 0, 4);
      const gold = entry?.gold ?? false;
      if (solved > 0) activeDays += 1;
      if (gold) goldDays += 1;
      boardsSolved += solved;
      days.push({
        date,
        solved,
        level: solved as ActivityLevel,
        gold,
        label: dayLabel(date, solved, gold),
      });
    }
    weeks.push({ start: dayToDate(startDay), month, days });
  }
  // Like GitHub: drop the first week's month name when the next month starts right after it,
  // or the two names would run into each other.
  if (weeks.slice(1, 3).some((week) => week.month)) weeks[0].month = '';
  return { weeks, activeDays, boardsSolved, goldDays };
}

function dayLabel(date: string, solved: number, gold: boolean): string {
  const shown = displayDate(date);
  if (solved === 0) return `${shown}: no boards solved`;
  return `${shown}: ${plural(solved, 'board', 'boards')} solved${gold ? ', one on the first try' : ''}`;
}
