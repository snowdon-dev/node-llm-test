import { ExpressionPart, ISymbols } from "../domain/interface";
import { IPrepareResult } from "../domain/interface";
import { levelMax, Feature, enumFlagsToBooleans } from "../domain/levels";
import { instructionSet, pangramsDefault } from "../domain/characters";
import { PuzzleResult } from "../domain/models/PuzzleResult";
import { RandomSource } from "../infra/random";
import { Puzzle, PuzzleBuilder } from "../infra/api";
import { createSymbolExpression } from "../domain/services/PuzzlePlanBuilder";
import { IAssociativityLevelFactory } from "../domain/characterRules/interfaces";

function createISymbol(words: string): ISymbols {
  const [first, second] = words.split(" ");
  return {
    str: words,
    els: [first, second].filter((v) => v !== void 0) as
      | [string]
      | [string | string],
  };
}

describe("prepare", () => {
  const prepareArgs = [];

  function prepare(
    inputWords?: string[],
    seed: number = 1,
    pangrams: readonly string[] = pangramsDefault,
    level: number = 0,
  ) {
    const puzzle = new PuzzleBuilder()
      .withLevel(level)
      .withSeed(seed)
      .withInputWords(inputWords ?? [])
      .withPangrams(pangrams)
      .build();
    return puzzle.result();
  }

  describe("should return an object with the correct properties", () => {
    function testResult(result: IPrepareResult) {
      expect(result).toHaveProperty("tokenMap");
      expect(result).toHaveProperty("realMap");

      expect(result).toHaveProperty("tokenizedWords");
      expect(result).toHaveProperty("tokenizedSentence");
      expect(result).toHaveProperty("partialTokenizedSentence");

      expect(result).toHaveProperty("sentence");
      expect(result).toHaveProperty("sentenceWords");
      expect(result).toHaveProperty("partialWords");

      expect(result).toHaveProperty("correctAnswer");
      expect(result).toHaveProperty("realAnswer");

      expect(result).toHaveProperty("expression");
    }

    it("throws invalid seed", () => {
      expect(() => prepare([], 2 ** 31)).toThrow();
      expect(() => prepare([], -(2 ** 31) - 1)).toThrow();
    });

    it("allows valid seed including negative", () => {
      expect(() => prepare([], -1)).not.toThrow();
      expect(() => prepare([], -(2 ** 31) + 1)).not.toThrow();
    });

    it("throws invalid panagrams", () => {
      expect(() => prepare([], 1, [])).toThrow();
    });

    it("throws invalid level", () => {
      expect(() => prepare([], 1, void 0, levelMax + 1)).toThrow();
      expect(() => prepare([], 1, void 0, -1)).toThrow();
    });

    it("with blank inputWords", () => {
      const result = prepare(prepareArgs);
      testResult(result);
    });

    it("with inputWords", () => {
      const result = prepare(["anotherasdkjnfsdfj"]);
      testResult(result);
    });

    it("with inputWords and chaosWords", () => {
      const result = prepare(["anotherasdkjnfsdfj"], 1, void 0, 1);
      testResult(result);
    });

    it("with a seed", () => {
      testResult(prepare(prepareArgs, 1));
    });

    it("with a math random", () => {
      testResult(prepare(prepareArgs, undefined));
    });

    it("with input pangrams", () => {
      testResult(prepare(prepareArgs, undefined, ["one two three"]));
    });

    //Array(levelMax - 1)
    //  .fill(0)
    //  .map((_, i) => i + 1)
    //  .forEach((l) => {
    //    it("with only inputWords, + level " + l, () => {
    //      const result = prepare(prepareArgs, undefined, undefined, l);
    //      testResult(result);
    //    });

    //    it("with a seed, + level " + l, () => {
    //      testResult(prepare(prepareArgs, 1, undefined, l));
    //    });

    //    it("with input pangrams, + level " + l, () => {
    //      testResult(prepare(prepareArgs, undefined, ["one two three"], l));
    //    });
    //  });
  });

  it("should generate a tokenMap", () => {
    const result = prepare([]);
    expect(Object.keys(result.tokenMap).length).toBeGreaterThan(0);
  });

  it("should generate a tokenizedSentence", () => {
    const result = prepare([]);
    expect(result.tokenizedSentence.length).toBeGreaterThan(0);
  });

  it("should generate a partialTokenizedSentence with a placeholder", () => {
    const result = prepare([]);
    expect(result.partialTokenizedSentence).toContain("[...]");
  });

  it("should return the correct answer", () => {
    const result = prepare([]);
    const removedWord = result.realAnswer;
    const tokenizedRemovedWord = result.getToken(removedWord);
    expect(result.getToken(result.realAnswer).str).toBe(result.correctAnswer);
    expect(result.correctAnswer).toBe(tokenizedRemovedWord.str);
  });
});

const createArgs = (input: Partial<IPrepareResult>) => {
  return Object.assign({}, input) as IPrepareResult;
};

const createPuzzle = (input: Partial<IPrepareResult>) => {
  return new PuzzleResult(createArgs(input));
};

describe("print", () => {
  it("should call the output function", () => {
    const output = jest.fn();
    const mockPartialTokenizedSentence =
      "The [...] brown fox jumps over the lazy dog";
    const mockTokenMap = {
      The: createISymbol("abc"),
      quick: createISymbol("def"),
      brown: createISymbol("ghi"),
      fox: createISymbol("jkl"),
      jumps: createISymbol("mno"),
      over: createISymbol("pqr"),
      the: createISymbol("stu"),
      lazy: createISymbol("vwx"),
      dog: createISymbol("yzA"),
    };
    const mockExpression = {
      equalSymbol: "=",
      expressionDefinition: [
        ExpressionPart.OLD_OPARAND,
        ExpressionPart.OPERATOR,
        ExpressionPart.NEW_OPARAND,
      ] as [ExpressionPart, ExpressionPart, ExpressionPart],
      expressionType: "infix",
    };

    const mockSymbolExpression = createSymbolExpression({
      mapper: (w) => w,
      options: { type: "none" },
    });

    const result = createPuzzle({
      symbolExpression: mockSymbolExpression,
      tokenEntries: Object.entries(mockTokenMap),
      expression: mockExpression,
      tokenMap: mockTokenMap,
      partialTokenizedSentence: mockPartialTokenizedSentence,
      instructionWords: instructionSet,
      testComplex: {
        identLocationOrder: 0,
        identLocationType: 0,
        puzzleType: false,
      },
    });

    const puzzle = new PuzzleBuilder()
      .withLevel(0)
      .withSeed(1)
      .withInputWords([])
      .withPangrams(["just pass validation"])
      .build();
    puzzle.print(result, output);

    expect(output).toHaveBeenCalled();
    expect(output).toHaveBeenCalledTimes(9);
  });
});

describe("Puzzle.Builder", () => {
  it("creates puzzle with default seed", () => {
    const puzzle = new Puzzle.Builder().build();
    const result = puzzle.result();
    expect(result.correctAnswer).toBeDefined();
  });

  it("creates puzzle with custom seed", () => {
    const puzzle = new Puzzle.Builder().withSeed(12345).build();
    const result = puzzle.result();
    expect(result.correctAnswer).toBeDefined();
  });

  it("creates puzzle with custom IRandom", () => {
    const customRandom = RandomSource.New(
      RandomSource.TYPES.small,
      12345,
    ).source;
    const puzzle = new Puzzle.Builder().withRandom(customRandom).build();
    const result = puzzle.result();
    expect(result.correctAnswer).toBeDefined();
  });

  it("creates puzzle with level", () => {
    const puzzle = new Puzzle.Builder().withLevel(2).build();
    const result = puzzle.result();
    expect(result.correctAnswer).toBeDefined();
  });

  it("chains builder methods", () => {
    const puzzle = new Puzzle.Builder()
      .withSeed(12345)
      .withLevel(1)
      .withInputWords(["customword"])
      .withPangrams(["complete pangram here"])
      .build();
    const result = puzzle.result();
    expect(result.correctAnswer).toBeDefined();
  });
});

describe("PuzzleBuilder", () => {
  it("creates puzzle with default settings", () => {
    const puzzle = new PuzzleBuilder().build();
    const result = puzzle.result();
    expect(result.correctAnswer).toBeDefined();
  });

  it("creates puzzle with maxCycleDepth", () => {
    const puzzle = new PuzzleBuilder().withMaxCycleDepth(3).build();
    const result = puzzle.result();
    expect(result.correctAnswer).toBeDefined();
  });

  it("creates puzzle with custom random", () => {
    const customRandom = RandomSource.New(
      RandomSource.TYPES.small,
      12345,
    ).source;
    const puzzle = new PuzzleBuilder().withRandom(customRandom).build();
    const result = puzzle.result();
    expect(result.correctAnswer).toBeDefined();
  });
});

describe("PuzzleBuilder - edge cases", () => {
  it("withLevel accepts LevelsType object", () => {
    const levelObj = enumFlagsToBooleans(Feature, Feature.CHAOS_WORDS);
    const puzzle = new PuzzleBuilder().withLevel(levelObj).build();
    expect(puzzle.result().correctAnswer).toBeDefined();
  });

  it("withSeed rejects non-integer seed", () => {
    expect(() => new PuzzleBuilder().withSeed(1.5)).toThrow(TypeError);
  });

  it("withSeed rejects Infinity", () => {
    expect(() => new PuzzleBuilder().withSeed(Infinity)).toThrow(TypeError);
  });

  it("withMaxCycleDepth rejects out-of-range", () => {
    expect(() => new PuzzleBuilder().withMaxCycleDepth(0)).toThrow(TypeError);
    expect(() => new PuzzleBuilder().withMaxCycleDepth(11)).toThrow(TypeError);
  });

  it("withPangrams rejects empty list", () => {
    expect(() => new PuzzleBuilder().withPangrams([])).toThrow(TypeError);
  });

  it("withAssociativityLevelFactory uses custom factory", () => {
    const mockFactory: IAssociativityLevelFactory = {
      create: jest
        .fn()
        .mockReturnValue({ id: "NONE", mutate: (s: string) => s }),
      getActiveTypes: jest.fn().mockReturnValue(["GLYPH_CHAOS"]),
      getRotNShift: jest.fn().mockReturnValue(null),
    };
    const puzzle = new PuzzleBuilder()
      .withRandom(RandomSource.SimpleSource(0))
      .withAssociativityLevelFactory(mockFactory)
      .build();
    const result = puzzle.result();
    const output = jest.fn();
    puzzle.print(result, output);
    expect(mockFactory.getRotNShift).toHaveBeenCalled();
    expect(mockFactory.getActiveTypes).toHaveBeenCalled();
  });

  it("withRandom uses custom random", () => {
    const customRandom = RandomSource.New(RandomSource.TYPES.small, 999).source;
    const puzzle = new PuzzleBuilder()
      .withRandom(customRandom)
      .withSeed(null)
      .build();
    const seed = puzzle.getSeed();
    expect(seed).toBeUndefined();
    const result = puzzle.result();
    expect(result.correctAnswer).toBeDefined();
  });
});

describe("Puzzle - instance methods", () => {
  let puzzle: Puzzle;

  beforeEach(() => {
    puzzle = new PuzzleBuilder().withSeed(42).withLevel(0).build();
  });

  it("run calls output function", () => {
    const output = jest.fn();
    const result = puzzle.run(output);
    expect(result.correctAnswer).toBeDefined();
    expect(output).toHaveBeenCalled();
  });

  it("printAsString returns string", () => {
    const str = puzzle.printAsString();
    expect(typeof str).toBe("string");
    expect(str.length).toBeGreaterThan(0);
  });

  it("answer validates input", () => {
    const result = puzzle.result();
    const res = puzzle.answer(result, result.correctAnswer);
    expect(res).toBeDefined();
  });

  it("printWork returns work table", () => {
    const work = puzzle.printWork();
    expect(typeof work).toBe("string");
    expect(work.length).toBeGreaterThan(0);
  });

  it("getSeed returns container seed", () => {
    const seed = puzzle.getSeed();
    expect(seed).toBe(42);
  });

  it("getSeed without container returns undefined", () => {
    const customRandom = RandomSource.New(RandomSource.TYPES.none).source;
    const p = new PuzzleBuilder().withRandom(customRandom).build();
    expect(p.getSeed()).toBeUndefined();
  });
});

describe("PuzzleBuilder - ascii table", () => {
  it("handles answer with correct seed", () => {
    const puzzle = new PuzzleBuilder().withSeed(1).withLevel(0).build();
    const result = puzzle.result();
    const output = jest.fn();
    puzzle.print(result, output);
    expect(output).toHaveBeenCalled();
  });

  it("printAsString with result parameter", () => {
    const puzzle = new PuzzleBuilder().withSeed(1).build();
    const result = puzzle.result();
    const str = puzzle.printAsString(result);
    expect(str.length).toBeGreaterThan(0);
  });

  it("answer with result parameter", () => {
    const puzzle = new PuzzleBuilder().withSeed(1).build();
    const result = puzzle.result();
    const ans = puzzle.answer(result, "nonexistent");
    expect(ans).toEqual({
      exact: false,
      possible: false,
      correctFormat: true,
    });
  });
});

describe("MessageTransformer integration - level features", () => {
  function testWithLevels(label: string, levelFlags: number, seed: number = 1) {
    it(label, () => {
      const puzzle = new PuzzleBuilder()
        .withSeed(seed)
        .withLevel(levelFlags)
        .build();
      const output = jest.fn();
      const result = puzzle.result();
      puzzle.print(result, output);
      expect(output).toHaveBeenCalled();
    });
  }

  testWithLevels(
    "OUTPUT_SHIFT without exclude details",
    Feature.OUTPUT_SHIFT,
    1,
  );
  testWithLevels("REASNING_MODE", Feature.REASNING_MODE, 1);
  testWithLevels("ANSWER_INCEPTION", Feature.ANSWER_INCEPTION, 1);
  testWithLevels(
    "MAPPING_SPLIT without INSTRUCTION_ORDER",
    Feature.MAPPING_SPLIT,
    1,
  );
  testWithLevels("MAPPING_REDUNDANT", Feature.MAPPING_REDUNDANT, 1);
  testWithLevels("CHARACTER_ASSOCIATIVITY", Feature.CHARACTER_ASSOCIATIVITY, 1);
  testWithLevels("MAPPING_INFO_PUZZLE", Feature.MAPPING_INFO_PUZZLE, 1);
  testWithLevels(
    "OUTPUT_SHIFT with EXCLUDE_DONT_KNOW",
    Feature.OUTPUT_SHIFT | Feature.EXCLUDE_DONT_KNOW,
    1,
  );
  testWithLevels(
    "MAPPING_DEPTH and MULTIZE_PLACEMENT",
    Feature.MAPPING_DEPTH | Feature.MULTIZE_PLACEMENT | Feature.MULTIZE_TOKENS,
    1,
  );
  testWithLevels(
    "ENCODE_INSTRUCTIONS with MULTIZE_I_TOKENS",
    Feature.ENCODE_INSTRUCTIONS |
      Feature.MULTIZE_I_TOKENS |
      Feature.MULTIZE_TOKENS,
    2,
  );
  testWithLevels(
    "CODING_MADNESS with POOR_CODING_STANDARDS",
    Feature.CODING_MADNESS | Feature.POOR_CODING_STANDARDS,
    1,
  );
  testWithLevels(
    "PARTIAL_REASINING and MAPPING_SPLIT",
    Feature.PARTIAL_REASINING | Feature.MAPPING_SPLIT,
    3,
  );
  testWithLevels("EXCLUDE_MAPPING_INFO", Feature.EXCLUDE_MAPPING_INFO, 1);
  testWithLevels(
    "HARD_SCHEMA not set + MAPPING_SPLIT + INSTRUCTION_ORDER",
    Feature.MAPPING_SPLIT | Feature.INSTRUCTION_ORDER,
    1,
  );
  testWithLevels(
    "INDIRECT_SYMBOLS + INSTRUCTION_ORDER",
    Feature.INDIRECT_SYMBOLS | Feature.INSTRUCTION_ORDER,
    1,
  );
  testWithLevels(
    "EXTRA_WORDS with CHAOS_WORDS",
    Feature.EXTRA_WORDS | Feature.CHAOS_WORDS,
    1,
  );
  testWithLevels(
    "OUTPUT_SHIFT with EXCLUDE_SENTENCE_SPACES",
    Feature.OUTPUT_SHIFT | Feature.EXCLUDE_SENTENCE_SPACES,
    1,
  );
});

describe("Puzzle.New", () => {
  it("creates puzzle with all parameters", () => {
    const puzzle = Puzzle.New(12345, 1, ["test"], ["a b c"]);
    expect(puzzle.result().correctAnswer).toBeDefined();
  });

  it("creates puzzle with null seed", () => {
    const puzzle = Puzzle.New(null, 0, [], ["a b c"]);
    expect(puzzle.result().correctAnswer).toBeDefined();
  });

  it("exposes VERSION", () => {
    expect(Puzzle.VERSION).toBe("dev");
  });
});

describe("PuzzleBuilder - default parameter branches", () => {
  it("Puzzle.print uses default result", () => {
    const puzzle = new PuzzleBuilder().withSeed(1).build();
    const output = jest.fn();
    puzzle.print(undefined as any, output);
    expect(output).toHaveBeenCalled();
  });

  it("Puzzle.answer uses default result", () => {
    const puzzle = new PuzzleBuilder().withSeed(1).build();
    const res = puzzle.answer(undefined as any, "nonexistent");
    expect(res).toBeDefined();
  });
});

describe("MessageTransformer - ANSWER_INCEPTION + ENCODE_INSTRUCTIONS", () => {
  it("covers ENCODE_INSTRUCTIONS inside createAnswerInceptionPart", () => {
    const puzzle = new PuzzleBuilder()
      .withSeed(1)
      .withLevel(
        Feature.ANSWER_INCEPTION |
          Feature.ENCODE_INSTRUCTIONS |
          Feature.MULTIZE_I_TOKENS |
          Feature.MULTIZE_TOKENS,
      )
      .build();
    const output = jest.fn();
    const result = puzzle.result();
    puzzle.print(result, output);
    expect(output).toHaveBeenCalled();
  });
});

describe("Puzzle.New - default parameters", () => {
  it("works with no arguments", () => {
    const puzzle = Puzzle.New();
    expect(puzzle.result().correctAnswer).toBeDefined();
  });

  it("works with only seed", () => {
    const puzzle = Puzzle.New(42);
    expect(puzzle.getSeed()).toBe(42);
  });
});
