import {
  afterGiveUp,
  afterGuess,
  EndlessStatRow,
  NO_STREAK,
  randomAnswer,
  resumeStreak,
  streakFromRow,
  summarizeEndless,
} from './endless';

describe('randomAnswer', () => {
  const items = ['a', 'b', 'c'].map((id) => ({ id }));

  it('picks using the random number', () => {
    expect(randomAnswer(items, null, () => 0)?.id).toBe('a');
    expect(randomAnswer(items, null, () => 0.99)?.id).toBe('c');
  });

  it('never repeats the last answer', () => {
    for (const r of [0, 0.5, 0.99]) expect(randomAnswer(items, 'a', () => r)?.id).not.toBe('a');
  });

  it('repeats when there is only one item', () => {
    expect(randomAnswer([{ id: 'a' }], 'a', () => 0)?.id).toBe('a');
  });

  it('returns undefined for an empty pool', () => {
    expect(randomAnswer([], null)).toBeUndefined();
  });
});

describe('Endless streak', () => {
  it('counts solved rounds and raises the best', () => {
    const once = afterGuess(NO_STREAK, true);
    expect(afterGuess(once, true)).toEqual({ current: 2, best: 2, open: false });
  });

  it('keeps the round open after a wrong guess', () => {
    expect(afterGuess({ current: 3, best: 5, open: false }, false)).toEqual({
      current: 3,
      best: 5,
      open: true,
    });
  });

  it('does not lower the best when the current streak is shorter', () => {
    expect(afterGuess({ current: 1, best: 5, open: true }, true)).toEqual({
      current: 2,
      best: 5,
      open: false,
    });
  });

  it('drops to 0 after giving up, but keeps the best', () => {
    expect(afterGiveUp({ current: 4, best: 4, open: true })).toEqual({
      current: 0,
      best: 4,
      open: false,
    });
  });

  it('counts a round left open as given up when the page opens again', () => {
    expect(resumeStreak({ current: 4, best: 6, open: true })).toEqual({
      current: 0,
      best: 6,
      open: false,
    });
  });

  it('keeps the streak when the last round was finished', () => {
    const streak = { current: 4, best: 6, open: false };
    expect(resumeStreak(streak)).toBe(streak);
  });
});

describe('summarizeEndless', () => {
  const row = (mode: EndlessStatRow['mode'], solved: number, guesses: number, best: number) => ({
    mode,
    rounds_solved: solved,
    total_guesses: guesses,
    current_streak: 0,
    best_streak: best,
  });

  it('gives every mode a summary, in menu order', () => {
    expect(summarizeEndless([]).map((s) => s.mode)).toEqual(['character', 'map', 'rig', 'amp']);
  });

  it('works out the average to one decimal and keeps the best streak', () => {
    expect(summarizeEndless([row('rig', 3, 10, 2)])[2]).toEqual({
      mode: 'rig',
      solved: 3,
      averageGuesses: 3.3,
      bestStreak: 2,
    });
  });

  it('has no average for a mode with no solved rounds', () => {
    expect(summarizeEndless([])[0]).toEqual({
      mode: 'character',
      solved: 0,
      averageGuesses: null,
      bestStreak: 0,
    });
  });
});

describe('streakFromRow', () => {
  it('uses the saved current and best streak', () => {
    expect(
      streakFromRow({
        mode: 'map',
        rounds_solved: 5,
        total_guesses: 20,
        current_streak: 2,
        best_streak: 4,
      }),
    ).toEqual({ current: 2, best: 4, open: false });
  });

  it('is no streak when nothing was saved', () => {
    expect(streakFromRow(null)).toEqual(NO_STREAK);
  });
});
