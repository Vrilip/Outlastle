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
});
