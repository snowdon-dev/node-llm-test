import { enumFlagsToBooleans, Feature } from "../domain/levels";
import { createConfig } from "../infra/create";

describe("createConfig - default maxCycleDepth", () => {
  it("uses default maxCycleDepth when not provided", () => {
    const level = enumFlagsToBooleans(Feature, 0);
    const config = createConfig(level, ["a b"], null);
    expect(config.maxCycleDepth).toBe(2);
  });

  it("accepts custom maxCycleDepth", () => {
    const level = enumFlagsToBooleans(Feature, 0);
    const config = createConfig(level, ["a b"], null, 5);
    expect(config.maxCycleDepth).toBe(5);
  });
});
