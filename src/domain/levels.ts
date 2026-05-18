// Define features using bit flags
export enum Feature {
  // Increases the number of total words by ~ words in the domain * 2.
  CHAOS_WORDS = 1 << 0,
  MULTIZE_TOKENS = 1 << 1,
  EXCLUDE_MAPPING_INFO = 1 << 2,
  MULTIZE_I_TOKENS = 1 << 3,
  PARTIAL_REASINING = 1 << 4,

  // tokens are ran through a function, which is shown the the AI
  // ROT13(symbolised) etc...
  INDIRECT_SYMBOLS = 1 << 5,

  EXCLUDE_SENTENCE_SPACES = 1 << 6,

  INSTRUCTION_ORDER = 1 << 7,

  // exlcude the shift details to require frequency analysis step before
  // getting the instructions
  OUTPUT_SHIFT = 1 << 8,
  OUTPUT_SHIFT_EXLCUDE_DETAILS = 1 << 9,

  MAPPING_INFO_PUZZLE = 1 << 10,

  POOR_CODING_STANDARDS = 1 << 11,

  EXTRA_WORDS = 1 << 12,

  ENCODE_INSTRUCTIONS = 1 << 13,

  HARD_SCHEMA = 1 << 14,

  ANSWER_INCEPTION = 1 << 15,

  REASNING_MODE = 1 << 16,

  MAPPING_DEPTH = 1 << 17,

  MULTIZE_PLACEMENT = 1 << 18,

  MAPPING_SPLIT = 1 << 19,

  MAPPING_REDUNDANT = 1 << 20,

  // being able to answer don't know makes an answer easier to score higher,
  // this removes any ability to consider this. An answer of 'I do not know' is
  // always wrong.
  EXCLUDE_DONT_KNOW = 1 << 21,

  CODING_MADNESS = 1 << 22,

  CHARACTER_ASSOCIATIVITY = 1 << 23,
}

export const levelMax = Object.values(Feature)
  .filter((v) => typeof v === "number")
  .reduce((ac, cur) => ac | cur, 0);

export function hasFeature(level: number, feature: Feature): boolean {
  return (level & feature) !== 0;
}

export type LevelsType = Readonly<Record<keyof typeof Feature, boolean>>;

export function enumFlagsToBooleans<E extends Record<string, number | string>>(
  enumType: E,
  bitmask: number,
): Record<Extract<keyof E, string>, boolean> {
  const result = {} as Record<Extract<keyof E, string>, boolean>;

  for (const key of Object.keys(enumType)) {
    const value = enumType[key as keyof E];
    if (typeof value === "number") {
      result[key as Extract<keyof E, string>] = (bitmask & value) === value;
    }
  }

  return result;
}
