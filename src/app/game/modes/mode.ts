import { AttrDef, GameItem, TileView, AttrValue } from '../attribute-types';
import { evaluateGuess, formatValue } from '../compare';

export const MODE_KEYS = ['character', 'map', 'rig', 'amp'] as const;
export type ModeKey = (typeof MODE_KEYS)[number];

export function isModeKey(value: string): value is ModeKey {
  return (MODE_KEYS as readonly string[]).includes(value);
}

/** Everything that makes a mode a mode. Adding a mode = writing one of these. */
export interface ModeConfig<T extends GameItem> {
  key: ModeKey;
  /** Fixed seed for this mode's shuffle. Never change it: that would change every day's answer. */
  seed: number;
  /** Heading of the first column (the guessed item's name). */
  nameLabel: string;
  attrs: readonly AttrDef<T>[];
  /** The attribute the hint reveals (one of `attrs`), shown after enough wrong guesses. */
  hintKey: keyof T & string;
}

/**
 * A mode's pool once loaded, with its item type hidden, so the play page
 * can treat every mode the same way.
 */
export interface LoadedPool {
  key: ModeKey;
  seed: number;
  nameLabel: string;
  labels: readonly string[];
  items: readonly GameItem[];
  /** Tiles for a guess, compared against the answer. Both are ids from `items`. */
  evaluate(guessId: string, answerId: string): TileView[];
  /** The answer's hint attribute as label and display text, or null for an unknown id. */
  hint(answerId: string): { label: string; text: string } | null;
}

export function buildPool<T extends GameItem>(
  config: ModeConfig<T>,
  items: readonly T[],
): LoadedPool {
  const byId = new Map(items.map((item) => [item.id, item]));
  return {
    key: config.key,
    seed: config.seed,
    nameLabel: config.nameLabel,
    labels: config.attrs.map((a) => a.label),
    items,
    evaluate(guessId, answerId) {
      const guess = byId.get(guessId);
      const answer = byId.get(answerId);
      return guess && answer ? evaluateGuess(config.attrs, guess, answer) : [];
    },
    hint(answerId) {
      const answer = byId.get(answerId);
      const def = config.attrs.find((a) => a.key === config.hintKey);
      if (!answer || !def) return null;
      const value = answer[def.key];
      return {
        label: def.label,
        text: def.format ? def.format(value) : formatValue(value as AttrValue),
      };
    },
  };
}

/** The items not guessed yet: the only ones the guess box offers. */
export function unguessed(
  items: readonly GameItem[],
  guessIds: readonly string[],
): readonly GameItem[] {
  const guessed = new Set(guessIds);
  return items.filter((item) => !guessed.has(item.id));
}

/** What the play page and nav need to know about each mode before any data loads. */
export const MODES: Record<ModeKey, { title: string; noun: string; ready: boolean }> = {
  character: { title: 'Character', noun: 'character', ready: true },
  map: { title: 'Trials map', noun: 'map', ready: true },
  rig: { title: 'Rig', noun: 'Rig upgrade', ready: true },
  amp: { title: 'Amp', noun: 'Amp', ready: true },
};
