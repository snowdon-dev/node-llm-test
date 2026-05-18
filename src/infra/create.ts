import { LevelsType } from "../domain/levels.js";
import { IRandom } from "../domain/IRandom.js";
import * as config from "./config.js";
import { AppConfig } from "../app/interface.js";
import {
  IAssociativityLevelFactory,
  AssociativityLevelFactory,
} from "../domain/characterRules/index.js";
import { defaultIntensity } from "./config.js";

const { maxCycleDepth: defaultMaxCycleDepth, ...configDefaults } = config;

export function createConfig(
  level: LevelsType,
  pangrams: readonly string[],
  seed: number | null,
  maxCycleDepth: number = defaultMaxCycleDepth,
): AppConfig {
  return {
    ...configDefaults,
    level,
    pangrams,
    seed,
    maxCycleDepth,
    intensity: defaultIntensity,
  };
}

export function createDefaultFactory(
  random: IRandom,
  levelType: LevelsType,
): IAssociativityLevelFactory {
  return new AssociativityLevelFactory(
    { intensity: defaultIntensity },
    levelType.OUTPUT_SHIFT ? ["ROTN"] : [],
    random,
  );
}
