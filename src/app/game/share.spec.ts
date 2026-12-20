import { TileView } from './attribute-types';
import { resultText } from './share';

const tile = (state: 'correct' | 'partial' | 'wrong'): TileView => ({
  label: 'x',
  text: 'secret',
  verdict: { state },
});

describe('resultText', () => {
  it('shows one row of squares per guess, oldest first', () => {
    const text = resultText('Rig', '2026-12-20', [
      [tile('wrong'), tile('partial')],
      [tile('correct'), tile('correct')],
    ]);
    expect(text).toBe(
      'Outlastle Rig 20.12.2026\nSolved in 2 guesses\n🟥 🟨\n🟩 🟩\nhttps://outlastle.netlify.app/',
    );
  });

  it('never includes the tile text', () => {
    expect(resultText('Rig', '2026-12-20', [[tile('correct')]])).not.toContain('secret');
  });

  it('says "1 guess" for a first-try win', () => {
    expect(resultText('Amp', '2026-12-20', [[tile('correct')]])).toContain('Solved in 1 guess\n');
  });

  it('says when a hint was used', () => {
    expect(resultText('Map', '2026-12-20', [[tile('correct')]], true)).toContain(
      'Solved in 1 guess with a hint\n',
    );
  });
});
