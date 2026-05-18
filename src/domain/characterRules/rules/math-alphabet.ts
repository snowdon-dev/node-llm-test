import { TextMutationRule } from "../interfaces.js";

type MathStyle = "script" | "fraktur" | "bold";

const BASES: Record<MathStyle, { upper: number; lower: number }> = {
  script: { upper: 0x1d49c, lower: 0x1d4b6 },
  fraktur: { upper: 0x1d504, lower: 0x1d51e },
  bold: { upper: 0x1d400, lower: 0x1d41a },
};

const SCRIPT_MAP: Record<string, string> = {
  B: "ℬ",
  E: "ℰ",
  F: "ℱ",
  H: "ℋ",
  I: "ℐ",
  L: "ℒ",
  M: "ℳ",
  R: "ℛ",
  e: "ℯ",
  g: "ℊ",
  o: "ℴ",
};

export class MathAlphabetRule implements TextMutationRule {
  constructor(private readonly style: "script" | "fraktur" | "bold") {}

  apply(input: string): string {
    return input.replace(/[A-Za-z]/g, (c) => {
      if (this.style === "script" && SCRIPT_MAP[c]) {
        return SCRIPT_MAP[c];
      }

      const code = c.charCodeAt(0);
      const isUpper = code >= 65 && code <= 90;
      const base = BASES[this.style];

      const offset = isUpper ? code - 65 : code - 97;
      const startPoint = isUpper ? base.upper : base.lower;

      return String.fromCodePoint(startPoint + offset);
    });
  }
}
