import { plural, ResultRow, shownStreak, summarizeByMode, guessDistribution } from './stats';

describe('shownStreak', () => {
  it('shows the streak when the last solve was today', () => {
    expect(shownStreak(5, '2026-12-14', '2026-12-14')).toBe(5);
  });
  it('shows the streak when the last solve was yesterday', () => {
    expect(shownStreak(5, '2026-12-13', '2026-12-14')).toBe(5);
  });
  it('shows 0 when the last solve was 2 days ago', () => {
    expect(shownStreak(5, '2026-12-12', '2026-12-14')).toBe(0);
  });
  it('shows 0 when nothing was ever solved', () => {
    expect(shownStreak(0, null, '2026-12-14')).toBe(0);
  });
  it('works across a month end', () => {
    expect(shownStreak(3, '2026-11-30', '2026-12-01')).toBe(3);
  });
});

describe('summarizeByMode', () => {
  const row = (mode: ResultRow['mode'], guesses: number, solved = true): ResultRow => ({
    mode,
    puzzle_date: '2026-12-14',
    guesses,
    solved,
  });

  it('gives every mode a summary, in menu order', () => {
    expect(summarizeByMode([]).map((s) => s.mode)).toEqual(['character', 'map', 'rig', 'amp']);
  });

  it('counts solved puzzles, average and best guesses per mode', () => {
    const [character, , rig] = summarizeByMode([
      row('character', 3),
      row('character', 4),
      row('rig', 7),
    ]);
    expect(character).toEqual({
      mode: 'character',
      solved: 2,
      averageGuesses: 3.5,
      bestGuesses: 3,
    });
    expect(rig).toEqual({ mode: 'rig', solved: 1, averageGuesses: 7, bestGuesses: 7 });
  });

  it('leaves out unsolved rows and shows no average for a mode with none', () => {
    const [character] = summarizeByMode([row('character', 9, false)]);
    expect(character).toEqual({
      mode: 'character',
      solved: 0,
      averageGuesses: null,
      bestGuesses: null,
    });
  });

  it('rounds the average to one decimal', () => {
    const [character] = summarizeByMode([
      row('character', 1),
      row('character', 1),
      row('character', 2),
    ]);
    expect(character.averageGuesses).toBe(1.3);
  });
});

describe('plural', () => {
  it('uses the singular only for 1', () => {
    expect(plural(1, 'day', 'days')).toBe('1 day');
    expect(plural(0, 'day', 'days')).toBe('0 days');
    expect(plural(3, 'day', 'days')).toBe('3 days');
  });
});

describe('guessDistribution', () => {
  const solvedIn = (guesses: number, solved = true) => ({
    mode: 'rig' as const,
    puzzle_date: '2026-12-14',
    guesses,
    solved,
  });

  it('has a bar for 1 to 9 guesses, and one for 10 or more', () => {
    const labels = guessDistribution([]).map((b) => b.label);
    expect(labels).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10+']);
  });

  it('counts solved puzzles with their share, grouping long ones in 10+', () => {
    const bars = guessDistribution([1, 3, 3, 9, 10, 27].map((g) => solvedIn(g)));
    expect(bars.map((b) => b.count)).toEqual([1, 0, 2, 0, 0, 0, 0, 0, 1, 2]);
    expect(bars[2].percent).toBe(33);
  });

  it('leaves out unsolved rows, and gives 0% when nothing is solved', () => {
    expect(guessDistribution([solvedIn(2, false)])[1]).toEqual({
      label: '2',
      count: 0,
      percent: 0,
    });
  });
});
