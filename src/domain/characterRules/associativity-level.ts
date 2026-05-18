import { IAssociativityLevel } from "./interfaces.js";
import { TextMutationRule } from "./interfaces.js";

export class AssociativityLevel implements IAssociativityLevel {
  constructor(
    public readonly id: string,
    private readonly rules: TextMutationRule[],
  ) {}

  mutate(input: string): string {
    return this.rules.reduce((text, rule) => rule.apply(text), input);
  }
}
