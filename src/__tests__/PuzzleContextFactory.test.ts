import { OtherWordsService } from "../domain/services/OtherWordsService";
import { PuzzleContextFactory } from "../domain/PuzzleContextFactory";
import { RandomSource } from "../infra/random";
import { enumFlagsToBooleans, Feature } from "../domain/levels";

describe("PuzzleContextFactory - edge cases", () => {
  it("triggers minCount < 3 error with short pangram", () => {
    const otherFact = new OtherWordsService({
      chaosWords: false,
      extraWords: false,
    });
    const random = RandomSource.SimpleSource(0);
    const factory = new PuzzleContextFactory(
      otherFact,
      random,
      ["a b"],
      [],
      enumFlagsToBooleans(Feature, 0),
    );
    expect(() => factory.create()).toThrow(TypeError);
  });

  it("handles EXTRA_WORDS feature with pangrams", () => {
    const otherFact = new OtherWordsService({
      chaosWords: false,
      extraWords: false,
    });
    const random = RandomSource.SimpleSource(0);
    const factory = new PuzzleContextFactory(
      otherFact,
      random,
      ["one two three", "four five six"],
      [],
      enumFlagsToBooleans(Feature, Feature.EXTRA_WORDS),
    );
    const context = factory.create();
    expect(context.chosen.length).toBeGreaterThan(0);
  });
});
