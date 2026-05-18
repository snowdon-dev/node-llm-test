export const ASSOCIATIVITY_LEVEL_TYPES = [
  "NONE",
  "GLYPH_CHAOS",
  "ZALGO",
  "SCRIPT_DRIFT",
  "SMALL_CAPS",
] as const;

export const ASSOCIATIVITY_LEVEL_EXTRA_TYPES = ["ROTN"] as const;
export type AssociativityLevelExtraType =
  (typeof ASSOCIATIVITY_LEVEL_EXTRA_TYPES)[number];

export type AssociativityLevelType = (typeof ASSOCIATIVITY_LEVEL_TYPES)[number];

export type AllTypes =
  | AssociativityLevelType
  | (typeof ASSOCIATIVITY_LEVEL_EXTRA_TYPES)[number];
