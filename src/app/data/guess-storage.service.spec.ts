import { TestBed } from '@angular/core/testing';
import { GuessStorageService } from './guess-storage.service';

const TODAY = '2026-12-20';
const KEY = `outlastle:${TODAY}:rig`;

describe('GuessStorageService', () => {
  let storage: GuessStorageService;

  beforeEach(() => {
    localStorage.clear();
    storage = TestBed.inject(GuessStorageService);
  });
  afterEach(() => vi.restoreAllMocks());

  it('keeps guesses in order, apart for each mode and day', () => {
    storage.save('rig', TODAY, ['a', 'b']);
    expect(storage.load('rig', TODAY)).toEqual(['a', 'b']);
    expect(storage.load('amp', TODAY)).toEqual([]);
    expect(storage.load('rig', '2026-12-21')).toEqual([]);
  });

  it('ignores broken values', () => {
    localStorage.setItem(KEY, '{not json');
    expect(storage.load('rig', TODAY)).toEqual([]);
    localStorage.setItem(KEY, '{"a":1}');
    expect(storage.load('rig', TODAY)).toEqual([]);
    localStorage.setItem(KEY, '["a", 5, null, "b"]');
    expect(storage.load('rig', TODAY)).toEqual(['a', 'b']);
  });

  it('remembers the win and the hint separately', () => {
    storage.markSolved('rig', TODAY);
    expect(storage.isSolved('rig', TODAY)).toBe(true);
    expect(storage.isHintShown('rig', TODAY)).toBe(false);
    storage.markHintShown('rig', TODAY);
    expect(storage.isHintShown('rig', TODAY)).toBe(true);
    expect(storage.isSolved('rig', '2026-12-21')).toBe(false);
  });

  it('does not crash when the browser blocks storage', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    storage.save('rig', TODAY, ['a']);
    storage.markSolved('rig', TODAY);
    storage.markHintShown('rig', TODAY);
    expect(storage.load('rig', TODAY)).toEqual([]);
    expect(storage.isSolved('rig', TODAY)).toBe(false);
    expect(storage.isHintShown('rig', TODAY)).toBe(false);
  });

  it('keeps accounts sharing a browser apart', () => {
    storage.save('rig', TODAY, ['a'], 'u1');
    storage.markSolved('rig', TODAY, 'u1');
    storage.markHintShown('rig', TODAY, 'u1');
    for (const other of ['u2', undefined]) {
      expect(storage.load('rig', TODAY, other)).toEqual([]);
      expect(storage.isSolved('rig', TODAY, other)).toBe(false);
      expect(storage.isHintShown('rig', TODAY, other)).toBe(false);
    }
  });

  it('gives guest games to the first account that logs in, and nobody after it', () => {
    storage.save('rig', TODAY, ['a', 'b']);
    storage.markSolved('rig', TODAY);
    storage.markHintShown('rig', TODAY);
    storage.claimGuestGames('u1');
    storage.claimGuestGames('u2');
    expect(storage.load('rig', TODAY, 'u1')).toEqual(['a', 'b']);
    expect(storage.isSolved('rig', TODAY, 'u1')).toBe(true);
    expect(storage.isHintShown('rig', TODAY, 'u1')).toBe(true);
    expect(storage.load('rig', TODAY, 'u2')).toEqual([]);
    expect(storage.load('rig', TODAY)).toEqual([]);
  });

  it("does not replace the account's own game with a guest's, or touch other settings", () => {
    localStorage.setItem('outlastle_fx', 'off');
    localStorage.setItem('outlastle:endless:rig', '{}');
    storage.save('rig', TODAY, ['mine'], 'u1');
    storage.save('rig', TODAY, ['guest']);
    storage.markSolved('rig', TODAY);
    storage.claimGuestGames('u1');
    expect(storage.load('rig', TODAY, 'u1')).toEqual(['mine']);
    expect(storage.isSolved('rig', TODAY, 'u1')).toBe(false);
    expect(localStorage.getItem('outlastle_fx')).toBe('off');
    expect(localStorage.getItem('outlastle:endless:rig')).toBe('{}');
  });
});
