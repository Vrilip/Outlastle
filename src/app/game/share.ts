import { displayDate } from '../core/puzzle-day';
import { TileView, VerdictState } from './attribute-types';

const SQUARE: Record<VerdictState, string> = { correct: '🟩', partial: '🟨', wrong: '🟥' };

export function resultText(
  modeTitle: string,
  date: string,
  guesses: readonly (readonly TileView[])[],
  usedHint = false,
): string {
  const count = `${guesses.length} ${guesses.length === 1 ? 'guess' : 'guesses'}`;
  const grid = guesses
    .map((tiles) => tiles.map((t) => SQUARE[t.verdict.state]).join(' '))
    .join('\n');
  const hint = usedHint ? ' with a hint' : '';
  return `Outlastle ${modeTitle} ${displayDate(date)}\nSolved in ${count}${hint}\n${grid}\nhttps://outlastle.netlify.app/`;
}
