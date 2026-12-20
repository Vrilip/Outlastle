// Comparison engine: turns a guess and the answer into one verdict per attribute.
import { AttrDef, AttrType, AttrValue, TileView, Verdict } from './attribute-types';

/** Compares two values by the rule for `type`. */
export function compareValues(
  type: AttrType,
  guess: AttrValue,
  answer: AttrValue,
  order: readonly string[] = [],
): Verdict {
  if (guess === null || answer === null) return { state: guess === answer ? 'correct' : 'wrong' };

  switch (type) {
    case 'exact':
      return { state: sameText(guess, answer) ? 'correct' : 'wrong' };

    case 'partial': {
      const g = new Set(toList(guess).map(normalize));
      const a = new Set(toList(answer).map(normalize));
      const shared = [...g].filter((v) => a.has(v)).length;
      if (shared === g.size && shared === a.size) return { state: 'correct' };
      return { state: shared > 0 ? 'partial' : 'wrong' };
    }

    case 'numeric':
      return arrowVerdict(Number(guess), Number(answer));

    case 'ordered': {
      const g = order.indexOf(String(guess));
      const a = order.indexOf(String(answer));
      // A value missing from `order` can still match exactly, but gets no arrow.
      if (g === -1 || a === -1) return { state: guess === answer ? 'correct' : 'wrong' };
      return arrowVerdict(g, a);
    }
  }
}

function arrowVerdict(guess: number, answer: number): Verdict {
  if (guess === answer) return { state: 'correct' };
  return { state: 'wrong', arrow: answer > guess ? 'up' : 'down' };
}

/** Text matches ignore case and surrounding spaces: 'Murkoff' equals 'murkoff '. */
function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function sameText(guess: AttrValue, answer: AttrValue): boolean {
  if (typeof guess === 'string' && typeof answer === 'string')
    return normalize(guess) === normalize(answer);
  return guess === answer;
}

function toList(value: AttrValue): readonly string[] {
  return Array.isArray(value) ? value : [String(value)];
}

/** Compares one attribute of a guess against the answer, using the attribute's own rule if it has one. */
export function compareAttr<T>(def: AttrDef<T>, guess: T, answer: T): Verdict {
  if (def.compare) return def.compare(guess, answer);
  return compareValues(
    def.type,
    guess[def.key] as AttrValue,
    answer[def.key] as AttrValue,
    def.order,
  );
}

/** A full guess row: one tile (heading, text, verdict) per attribute. */
export function evaluateGuess<T>(attrs: readonly AttrDef<T>[], guess: T, answer: T): TileView[] {
  return attrs.map((def) => ({
    label: def.label,
    text: def.format ? def.format(guess[def.key]) : formatValue(guess[def.key] as AttrValue),
    verdict: compareAttr(def, guess, answer),
  }));
}

export function formatValue(value: AttrValue): string {
  if (value === null || value === '') return '—';
  if (Array.isArray(value)) return value.length ? value.join(', ') : '—';
  return String(value);
}

/**
 * Compares lists of numbers such as Barricade's cooldown '90, 3.5' (cooldown, install time).
 * All equal → correct. First number differs → wrong, with an arrow toward the answer's first
 * number. First number equal but the rest differ → partial (no arrow).
 */
export function compareNumberLists(guess: readonly number[], answer: readonly number[]): Verdict {
  const same = guess.length === answer.length && guess.every((v, i) => v === answer[i]);
  if (same) return { state: 'correct' };
  if (guess[0] === answer[0]) return { state: 'partial' };
  return { state: 'wrong', arrow: answer[0] > guess[0] ? 'up' : 'down' };
}

/** Parses the database's 'a' or 'a, b' text into numbers. */
export function parseNumberList(text: string): number[] {
  return text.split(',').map((part) => Number.parseFloat(part));
}

/** Shows a number list with a unit after each value, e.g. '90 s, 3.5 s'. */
export function formatNumberList(values: readonly number[], unit: string): string {
  return values.map((v) => `${v} ${unit}`).join(', ');
}

/**
 * Rig special case. Every (Rig, tier) pair is a separate answer, so for the Rig name:
 * same Rig and tier → correct; right Rig at the wrong tier → partial; another Rig → wrong.
 * (The other columns need no special case: each guess already carries its own tier's values.)
 */
export function compareRig(
  guess: { rigId: string; tier: number },
  answer: { rigId: string; tier: number },
): Verdict {
  if (guess.rigId !== answer.rigId) return { state: 'wrong' };
  return { state: guess.tier === answer.tier ? 'correct' : 'partial' };
}
