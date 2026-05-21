import { hasFeature, Feature } from "../domain/levels";

describe("levels - hasFeature", () => {
  it("returns true when feature bit is set", () => {
    const result = hasFeature(Feature.CHAOS_WORDS, Feature.CHAOS_WORDS);
    expect(result).toBe(true);
  });

  it("returns false when feature bit is not set", () => {
    const result = hasFeature(0, Feature.CHAOS_WORDS);
    expect(result).toBe(false);
  });

  it("returns true for multiple features", () => {
    const level = Feature.CHAOS_WORDS | Feature.MULTIZE_TOKENS;
    expect(hasFeature(level, Feature.CHAOS_WORDS)).toBe(true);
    expect(hasFeature(level, Feature.MULTIZE_TOKENS)).toBe(true);
    expect(hasFeature(level, Feature.INDIRECT_SYMBOLS)).toBe(false);
  });
});
