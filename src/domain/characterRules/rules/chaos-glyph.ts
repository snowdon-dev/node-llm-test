import { IRandom } from "../../IRandom.js";
import { TextMutationRule } from "../interfaces.js";

const GLYPHS: Record<string, string[]> = {
  A: ["Α", "А"],
  B: ["Β", "В"],
  C: ["С"],
  E: ["Ε", "Е"],
  H: ["Η", "Н"],
  O: ["Ο", "О"],
  P: ["Ρ", "Р"],
  X: ["Χ", "Х"],
  Y: ["Υ", "У"],
  a: ["а"],
  e: ["е"],
  o: ["ο", "о"],
  p: ["р"],
  x: ["х"],
  y: ["у"],
};

export class ChaosGlyphRule implements TextMutationRule {
  constructor(private readonly random: IRandom) {}

  apply(input: string): string {
    return input
      .split("")
      .map((char) => {
        const options = GLYPHS[char];
        return options
          ? options[Math.floor(this.random.next() * options.length)]
          : char;
      })
      .join("");
  }
}
