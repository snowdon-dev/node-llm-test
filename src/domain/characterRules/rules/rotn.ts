import { TextMutationRule } from "../interfaces.js";
import { rotN } from "../../characters.js";

export class RotN implements TextMutationRule {
  constructor(private readonly shift: number) {}

  getShift(): number {
    return this.shift;
  }

  apply(input: string): string {
    return rotN(input, this.shift);
  }
}
