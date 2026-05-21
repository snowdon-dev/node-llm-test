import { IRandom } from "../IRandom.js";
import {
  IAssociativityLevel,
  IAssociativityLevelFactory,
  IAssociativityLevelFactoryOptions,
  TextMutationRule,
} from "./interfaces.js";
import { generateRotNShift } from "../characters.js";
import { AssociativityLevel } from "./associativity-level.js";
import {
  AllTypes,
  ASSOCIATIVITY_LEVEL_TYPES,
  AssociativityLevelType,
  AssociativityLevelExtraType,
} from "./types.js";
import { ChaosGlyphRule } from "./rules/chaos-glyph.js";
import { ZalgoRule } from "./rules/zalgo.js";
import { MathAlphabetRule } from "./rules/math-alphabet.js";
import { SmallCapsRule } from "./rules/small-caps.js";
import { RotN } from "./rules/rotn.js";

export class AssociativityLevelFactory implements IAssociativityLevelFactory {
  private readonly startRules: TextMutationRule[] = [];
  private readonly rotNShift: number | null = null;

  constructor(
    private readonly options: IAssociativityLevelFactoryOptions = {
      intensity: 1,
    },
    startRuleTypes: AssociativityLevelExtraType[],
    private readonly random: IRandom,
  ) {
    for (let i = 0; i < startRuleTypes.length; i++) {
      if (startRuleTypes[i] === "ROTN") {
        this.rotNShift = generateRotNShift(() => this.random.rand(25));
        this.startRules.push(new RotN(this.rotNShift));
      }
    }
  }

  create(type: AllTypes, random: IRandom): IAssociativityLevel {
    // TODO: levels should not always mutate all characters
    // const mutatePercent = this.random(100);
    switch (type) {
      case "NONE":
        return new AssociativityLevel(type, [...this.startRules]);
      case "GLYPH_CHAOS":
        return new AssociativityLevel(type, [
          ...this.startRules,
          new ChaosGlyphRule(random),
        ]);
      case "ZALGO":
        return new AssociativityLevel(type, [
          ...this.startRules,
          new ZalgoRule(random, this.options.intensity),
        ]);
      case "SCRIPT_DRIFT":
        return new AssociativityLevel(type, [
          ...this.startRules,
          new MathAlphabetRule("script"),
        ]);
      case "SMALL_CAPS":
        return new AssociativityLevel(type, [
          ...this.startRules,
          new SmallCapsRule(),
        ]);
      default:
        throw new Error("Level not defined");
    }
  }

  getActiveTypes(): readonly AssociativityLevelType[] {
    return ASSOCIATIVITY_LEVEL_TYPES.filter((t) => t !== "NONE");
  }

  getRotNShift(): number | null {
    return this.rotNShift;
  }
}
