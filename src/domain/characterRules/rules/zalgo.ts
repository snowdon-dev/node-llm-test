import { IRandom } from "../../IRandom.js";
import { TextMutationRule } from "../interfaces.js";

const COMBINING = [
  "\u0300",
  "\u0301",
  "\u0302",
  "\u0334",
  "\u0335",
  "\u0336",
  "\u0342",
];

export class ZalgoRule implements TextMutationRule {
  constructor(
    private readonly random: IRandom,
    private readonly intensity: number,
  ) {}

  apply(input: string): string {
    return input.replace(/\S/g, (char) => {
      let out = char;
      for (let i = 0; i < this.intensity; i++) {
        out += COMBINING[Math.floor(this.random.next() * COMBINING.length)];
      }
      return out;
    });
  }
}
