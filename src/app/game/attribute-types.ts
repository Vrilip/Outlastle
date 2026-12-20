// The building blocks every game mode is described with.

/**
 * How an attribute is compared:
 * - exact:   equal → correct, else wrong (text ignores case and surrounding spaces)
 * - partial: lists; equal → correct, some overlap → partial, none → wrong (same text rule)
 * - numeric: equal → correct, else wrong with an arrow toward the answer
 * - ordered: like numeric, but uses each value's position in `order`
 */
export type AttrType = 'exact' | 'partial' | 'numeric' | 'ordered';

export type VerdictState = 'correct' | 'partial' | 'wrong';

/** `up` means the answer is higher (or later in `order`) than the guess. */
export interface Verdict {
  state: VerdictState;
  arrow?: 'up' | 'down';
}

/** Anything a player can guess: a stable id and the name shown in the guess list. */
export interface GameItem {
  readonly id: string;
  readonly name: string;
  readonly addedOn?: string;
}

export type AttrValue = string | number | readonly string[] | null;

/** One column of a mode: which field to compare, its heading, and how. */
export interface AttrDef<T> {
  key: keyof T & string;
  label: string;
  type: AttrType;
  /** For `ordered`: the values from lowest to highest. */
  order?: readonly string[];
  /** How to show the value in a tile. Default: lists joined with commas, numbers as-is. */
  format?: (value: T[keyof T]) => string;
  /** Overrides the rule from `type`, for special cases such as the Rig name. */
  compare?: (guess: T, answer: T) => Verdict;
}

/** One tile of a guess row, ready to render. */
export interface TileView {
  label: string;
  text: string;
  verdict: Verdict;
}
