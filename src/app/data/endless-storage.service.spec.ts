import { TestBed } from '@angular/core/testing';
import { NO_STREAK } from '../game/endless';
import { EndlessStorageService } from './endless-storage.service';

describe('EndlessStorageService', () => {
  let storage: EndlessStorageService;

  beforeEach(() => {
    localStorage.clear();
    storage = TestBed.inject(EndlessStorageService);
  });

  it('starts with no streak', () => {
    expect(storage.load('rig')).toEqual(NO_STREAK);
  });

  it('keeps a separate streak for each mode', () => {
    storage.save('rig', { current: 3, best: 5, open: false });
    expect(storage.load('rig')).toEqual({ current: 3, best: 5, open: false });
    expect(storage.load('map')).toEqual(NO_STREAK);
  });

  it('ignores broken or hand-edited values', () => {
    localStorage.setItem('outlastle:endless:rig', '{not json');
    expect(storage.load('rig')).toEqual(NO_STREAK);
    localStorage.setItem(
      'outlastle:endless:rig',
      JSON.stringify({ current: 9, best: 2, open: false }),
    );
    expect(storage.load('rig')).toEqual(NO_STREAK);
  });

  it('keeps accounts apart', () => {
    storage.save('rig', { current: 3, best: 5, open: true }, 'u1');
    expect(storage.load('rig', 'u1').current).toBe(3);
    expect(storage.load('rig', 'u2')).toEqual(NO_STREAK);
    expect(storage.load('rig')).toEqual(NO_STREAK);
  });

  it('ignores unsent rounds the database would refuse', () => {
    const good = { guesses: 2, solved: true };
    const bad = [
      { guesses: 0, solved: true },
      { guesses: 1001, solved: true },
      { solved: true },
      1,
    ];
    localStorage.setItem('outlastle:endless:rig:u1:unsent', JSON.stringify([...bad, good]));
    expect(storage.loadUnsent('rig', 'u1')).toEqual([good]);
    localStorage.setItem('outlastle:endless:rig:u1:unsent', 'not json');
    expect(storage.loadUnsent('rig', 'u1')).toEqual([]);
  });
});
