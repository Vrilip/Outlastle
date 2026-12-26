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
});
