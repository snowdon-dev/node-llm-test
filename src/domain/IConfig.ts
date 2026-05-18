import { LevelsType } from "./levels.js";

export interface IConfig {
  readonly maxCycleDepth: number;
  readonly level: Readonly<LevelsType>;
}
