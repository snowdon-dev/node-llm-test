import { LevelsType } from "../domain/levels.js";

export interface IAppConfig {
  maxCycleDepth: number;
  level: LevelsType;
  pangrams: readonly string[];
  seed: number | null;
  intensity: number;
}

export type AppConfig = Readonly<IAppConfig>;
