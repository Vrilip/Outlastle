import { AttrDef } from './attribute-types';
import {
  compareNumberLists,
  compareRig,
  compareValues,
  evaluateGuess,
  parseNumberList,
} from './compare';

describe('compareValues', () => {
  describe('exact', () => {
    it('is correct when equal', () => {
      expect(compareValues('exact', 'Reagent', 'Reagent')).toEqual({ state: 'correct' });
    });
    it('is wrong otherwise, with no arrow', () => {
      expect(compareValues('exact', 'Reagent', 'Prime Asset')).toEqual({ state: 'wrong' });
    });
  });

  describe('partial', () => {
    it('is correct when the lists hold the same items, in any order', () => {
      expect(compareValues('partial', ['A', 'B'], ['B', 'A'])).toEqual({ state: 'correct' });
    });
    it('is partial when they share some items', () => {
      expect(compareValues('partial', ['A', 'B'], ['B', 'C'])).toEqual({ state: 'partial' });
    });
    it('is partial when one list holds all of the other and more', () => {
      expect(compareValues('partial', ['A'], ['A', 'B'])).toEqual({ state: 'partial' });
    });
    it('is wrong when they share nothing', () => {
      expect(compareValues('partial', ['A'], ['B'])).toEqual({ state: 'wrong' });
    });
  });

  describe('numeric', () => {
    it('is correct when equal', () => {
      expect(compareValues('numeric', 30, 30)).toEqual({ state: 'correct' });
    });
    it('points up when the answer is higher', () => {
      expect(compareValues('numeric', 30, 45)).toEqual({ state: 'wrong', arrow: 'up' });
    });
    it('points down when the answer is lower', () => {
      expect(compareValues('numeric', 45, 30)).toEqual({ state: 'wrong', arrow: 'down' });
    });
  });

  describe('ordered', () => {
    const order = ['small', 'medium', 'large'];
    it('is correct when equal', () => {
      expect(compareValues('ordered', 'medium', 'medium', order)).toEqual({ state: 'correct' });
    });
    it('points toward the answer by position, not alphabet', () => {
      // Alphabetically "large" < "medium", but in `order` large is higher.
      expect(compareValues('ordered', 'medium', 'large', order)).toEqual({
        state: 'wrong',
        arrow: 'up',
      });
      expect(compareValues('ordered', 'large', 'small', order)).toEqual({
        state: 'wrong',
        arrow: 'down',
      });
    });
    it('gives no arrow for a value missing from the order', () => {
      expect(compareValues('ordered', 'huge', 'small', order)).toEqual({ state: 'wrong' });
    });
  });

  it('treats a missing value (null) as matching only another missing value', () => {
    expect(compareValues('exact', null, null)).toEqual({ state: 'correct' });
    expect(compareValues('numeric', null, 3)).toEqual({ state: 'wrong' });
  });
});

describe('text matching', () => {
  it('ignores case and surrounding spaces for exact values', () => {
    expect(compareValues('exact', 'Murkoff', 'murkoff ')).toEqual({ state: 'correct' });
  });
  it('ignores case for list items', () => {
    expect(compareValues('partial', ['reagent', 'Doctor'], ['Reagent', 'doctor'])).toEqual({
      state: 'correct',
    });
    expect(compareValues('partial', ['REAGENT'], ['Reagent', 'Doctor'])).toEqual({
      state: 'partial',
    });
  });
});

describe('compareNumberLists', () => {
  it('is correct when every number matches', () => {
    expect(compareNumberLists([72, 3.5], [72, 3.5])).toEqual({ state: 'correct' });
  });
  it('is partial when the first number matches but the rest do not', () => {
    expect(compareNumberLists([72, 3.5], [72, 2.5])).toEqual({ state: 'partial' });
    expect(compareNumberLists([180], [180, 30])).toEqual({ state: 'partial' });
  });
  it('points toward the answer when the first number differs', () => {
    expect(compareNumberLists([90, 3.5], [72, 2.5])).toEqual({ state: 'wrong', arrow: 'down' });
    expect(compareNumberLists([60], [90, 3.5])).toEqual({ state: 'wrong', arrow: 'up' });
  });
});

describe('parseNumberList', () => {
  it('reads one or two numbers', () => {
    expect(parseNumberList('15')).toEqual([15]);
    expect(parseNumberList('2.25, 1.5')).toEqual([2.25, 1.5]);
  });
});

describe('compareRig', () => {
  const stunT4 = { rigId: 'stun', tier: 4 };
  it('is correct for the same Rig and tier', () => {
    expect(compareRig(stunT4, { rigId: 'stun', tier: 4 })).toEqual({ state: 'correct' });
  });
  it('is partial for the right Rig at the wrong tier', () => {
    expect(compareRig({ rigId: 'stun', tier: 2 }, stunT4)).toEqual({ state: 'partial' });
  });
  it('is wrong for another Rig, even at the same tier', () => {
    expect(compareRig({ rigId: 'blind', tier: 4 }, stunT4)).toEqual({ state: 'wrong' });
  });
});

describe('evaluateGuess', () => {
  interface Thing {
    id: string;
    name: string;
    kind: string;
    tags: string[];
    size: number;
  }
  const attrs: AttrDef<Thing>[] = [
    { key: 'kind', label: 'Kind', type: 'exact' },
    { key: 'tags', label: 'Tags', type: 'partial' },
    { key: 'size', label: 'Size', type: 'numeric', format: (v) => `${v} m` },
  ];
  const answer: Thing = { id: 'a', name: 'A', kind: 'x', tags: ['p', 'q'], size: 5 };
  const guess: Thing = { id: 'b', name: 'B', kind: 'x', tags: ['q'], size: 9 };

  it('gives one tile per attribute, with formatted text', () => {
    expect(evaluateGuess(attrs, guess, answer)).toEqual([
      { label: 'Kind', text: 'x', verdict: { state: 'correct' } },
      { label: 'Tags', text: 'q', verdict: { state: 'partial' } },
      { label: 'Size', text: '9 m', verdict: { state: 'wrong', arrow: 'down' } },
    ]);
  });
});
