import { IRandom } from "../IRandom.js";
import { AssociativityLevelType } from "./types.js";

export interface TextMutationRule {
  apply(input: string): string;
}

export interface IAssociativityLevel {
  readonly id: string;
  mutate(input: string): string;
}

export interface IAssociativityLevelFactory {
  create(type: AssociativityLevelType, random: IRandom): IAssociativityLevel;

  /** max number of types is currently 100 */
  getActiveTypes(): readonly AssociativityLevelType[];

  getRotNShift(): number | null;
}

export interface IAssociativityLevelFactoryOptions {
  intensity: number;
}
