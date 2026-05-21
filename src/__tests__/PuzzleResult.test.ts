import {
  ExpressionPart,
  IPrepareResult,
  ISymbols,
  SymbolRaw,
} from "../domain/interface";
import { Feature, enumFlagsToBooleans } from "../domain/levels";
import { PuzzleResult } from "../domain/models/PuzzleResult";
import { instructionSet } from "../domain/characters";
import { createSymbolExpression } from "../domain/services/PuzzlePlanBuilder";

function createISymbol(words: string): ISymbols {
  const [first, second] = words.split(" ");
  return {
    str: words,
    els: [first, second].filter((v) => v !== void 0) as
      | [string]
      | [string | string],
  };
}

const defaultLevels = enumFlagsToBooleans(Feature, 0);

describe("PuzzleResult", () => {
  const multiTokenContext: Partial<PuzzleResult> = {
    getToken(str: string) {
      return this.tokenMap[str];
    },
    getReal(str: string) {
      return this.realMap[str];
    },
    tokenMap: {
      Grumpy: createISymbol("wizards make"),
      wizards: createISymbol("make"),
      make: createISymbol("toxic and"),
      toxic: createISymbol("queen"),
      brew: createISymbol("the"),
      for: createISymbol("evil"),
      the: createISymbol("and"),
      evil: createISymbol("for Grumpy"),
      queen: createISymbol("Jack"),
      and: createISymbol("brew"),
      Jack: createISymbol("Grumpy for"),
    },
    realMap: {
      "wizards make": createISymbol("Grumpy"),
      make: createISymbol("wizards"),
      "toxic and": createISymbol("make"),
      queen: createISymbol("toxic"),
      the: createISymbol("brew"),
      evil: createISymbol("for"),
      and: createISymbol("the"),
      "for Grumpy": createISymbol("evil"),
      Jack: createISymbol("queen"),
      brew: createISymbol("and"),
      "Grumpy for": createISymbol("Jack"),
    },
    partialWords: [
      "Grumpy",
      "wizards",
      "[...]",
      "toxic",
      "brew",
      "for",
      "the",
      "evil",
      "queen",
      "and",
      "Jack",
    ],
    sentenceWords: [
      "Grumpy",
      "wizards",
      "make",
      "toxic",
      "brew",
      "for",
      "the",
      "evil",
      "queen",
      "and",
      "Jack",
    ],
    correctAnswer: "toxic and",
    levels: defaultLevels,
  };

  const createArgs = (input: Partial<IPrepareResult>) => {
    return Object.assign({}, input) as IPrepareResult;
  };
  const createPuzzle = (input: Partial<IPrepareResult>) => {
    return new PuzzleResult(createArgs(input));
  };

  it("answers exact multi answer", () => {
    const puzzle = createPuzzle(multiTokenContext);
    const result = puzzle.answer("toxic and");
    expect(result.exact).toBe(true);
  });

  const multiRealWords = {
    getToken(str: string) {
      return this.tokenMap[str];
    },
    getReal(str: string) {
      return this.realMap[str];
    },
    tokenMap: {
      "Just keep": createISymbol("keep examining"),
      examining: createISymbol("for"),
      "every low": createISymbol("zinc low"),
      "bid quoted": createISymbol("bid etchings"),
      for: createISymbol("quoted"),
      "zinc etchings": createISymbol("every Just"),
    },
    realMap: {
      "keep examining": createISymbol("Just keep"),
      for: createISymbol("examining"),
      "zinc low": createISymbol("every low"),
      "bid etchings": createISymbol("bid quoted"),
      quoted: createISymbol("for"),
      "every Just": createISymbol("zinc etchings"),
    },
    partialWords: [
      "Just",
      "keep",
      "examining",
      "every",
      "low",
      "bid",
      "quoted",
      "for",
      "[...]",
      "etchings",
    ],
    sentenceWords: [
      "Just",
      "keep",
      "examining",
      "every",
      "low",
      "bid",
      "quoted",
      "for",
      "zinc",
      "etchings",
    ],
    correctAnswer: "every Just",
    levels: defaultLevels,
  };

  it("answers exact multi real words", () => {
    const puzzle = createPuzzle(multiRealWords);
    const res = puzzle.answer("every Just");
    expect(res.exact).toBe(true);
    const res2 = puzzle.answer("every");
    expect(res2.exact).toBe(false);
    expect(res2.possible).toBe(false);
  });

  const multiRealWordsNotExpected = {
    getToken(str: string) {
      return this.tokenMap[str];
    },
    getReal(str: string) {
      return this.realMap[str];
    },
    // missing word is zinc
    tokenMap: {
      "Just keep": createISymbol("keep examining"),
      examining: createISymbol("for"),
      "every low": createISymbol("zinc low"),
      "bid quoted": createISymbol("bid etchings"),
      for: createISymbol("quoted"),
      "zinc etchings": createISymbol("every Just"),
      // extra char
      "zzinc eetchings": createISymbol("test test"),
    },
    realMap: {
      "keep examining": createISymbol("Just keep"),
      for: createISymbol("examining"),
      "zinc low": createISymbol("every low"),
      "bid etchings": createISymbol("bid quoted"),
      quoted: createISymbol("for"),
      "every Just": createISymbol("zinc etchings"),
      // extra char
      "test test": createISymbol("zzinc eetchings"),
    },
    partialWords: [
      "Just",
      "keep",
      "examining",
      "every",
      "low",
      "bid",
      "quoted",
      "for",
      "[...]",
      "etchings",
    ],
    tokenRefRemoveIdx: 8,
    sentenceWords: [
      "Just",
      "keep",
      "examining",
      "every",
      "low",
      "bid",
      "quoted",
      "for",
      "zinc",
      "etchings",
    ],
    correctAnswer: "every Just",
    levels: defaultLevels,
  };
  it("answers multi real words not expected", () => {
    const puzzle = createPuzzle(multiRealWordsNotExpected);
    const res = puzzle.answer("test test");
    expect(res.exact).toBe(false);
    expect(res.possible).toBe(true);
  });

  const multiTokenNotExpectedContext = {
    getToken(str: string) {
      return this.tokenMap[str];
    },
    getReal(str: string) {
      return this.realMap[str];
    },
    tokenMap: {
      Jackdaws: createISymbol("Jackdaws"),
      love: createISymbol("sphinx"),
      my: createISymbol("love quartz"),
      big: createISymbol("big Jackdaws"),
      bigg: createISymbol("test test"),
      sphinx: createISymbol("quartz big"),
      of: createISymbol("my"),
      quartz: createISymbol("of"),
    },
    realMap: {
      Jackdaws: createISymbol("Jackdaws"),
      sphinx: createISymbol("love"),
      "love quartz": createISymbol("my"),
      "big Jackdaws": createISymbol("big"),
      "test test": createISymbol("bigg"),
      "quartz big": createISymbol("sphinx"),
      my: createISymbol("of"),
      of: createISymbol("quartz"),
    },
    tokenRefRemoveIdx: 3,
    partialWords: ["Jackdaws", "love", "my", "[...]", "sphinx", "of", "quartz"],
    sentenceWords: ["Jackdaws", "love", "my", "big", "sphinx", "of", "quartz"],
    correctAnswer: "big Jackdaws",
    levels: defaultLevels,
  };

  it("answers multi token words not expected", () => {
    const puzzle = createPuzzle(multiRealWordsNotExpected);
    const res = puzzle.answer("test test");
    expect(res.exact).toBe(false);
    expect(res.possible).toBe(true);
  });

  it("answers false for duplicate multi token word", () => {
    const puzzle = createPuzzle(multiTokenNotExpectedContext);
    const res = puzzle.answer("quartz big");
    expect(res.exact).toBe(false);
    expect(res.possible).toBe(false);
  });
});

describe("PuzzleResult - wordTable", () => {
  it("returns word table with correct structure", () => {
    const levels = enumFlagsToBooleans(Feature, 0);
    const result = new PuzzleResult({
      getToken: (s: string) => createISymbol(s),
      getReal: (s: string) => createISymbol(s),
      tokenMap: { a: createISymbol("b"), b: createISymbol("a") },
      realMap: { a: createISymbol("b"), b: createISymbol("a") },
      tokenEntries: [
        ["a", createISymbol("b")],
        ["b", createISymbol("a")],
      ],
      tokenizedWords: [createISymbol("b"), createISymbol("a")],
      tokenizedSentence: "b a",
      partialTokenizedSentence: "[...] a",
      partialTokenizedWords: [["[...]"] as SymbolRaw, ["a"] as SymbolRaw],
      sentence: "a b",
      sentenceWords: ["a", "b"],
      partialWords: ["[...]", "b"],
      tokenRefRemoveIdx: 0,
      wordsSeqs: [createISymbol("a"), createISymbol("b")],
      correctAnswer: "b",
      realAnswer: "a",
      expression: {
        equalSymbol: "=",
        expressionDefinition: [
          ExpressionPart.OLD_OPARAND,
          ExpressionPart.OPERATOR,
          ExpressionPart.NEW_OPARAND,
        ],
        expressionType: "infix",
      },
      symbolExpression: createSymbolExpression({
        mapper: (w) => w,
        options: { type: "none" },
      }),
      instructionWords: instructionSet,
      testComplex: {
        identLocationOrder: 0,
        identLocationType: 0,
        puzzleType: false,
      },
      levels,
    });
    const { headers, rows } = result.wordTable();
    expect(headers).toEqual(["a", "b"]);
    expect(rows[0][0]).toBe("[...]");
  });
});

describe("PuzzleResult - answer branches", () => {
  const defaultLevels = enumFlagsToBooleans(Feature, 0);

  it("returns dontKnow when answer is 'I do not know'", () => {
    const puzzle = new PuzzleResult({
      getToken: (s: string) => createISymbol(s),
      getReal: (s: string) =>
        s === "I do not know" ? createISymbol("something") : createISymbol(s),
      tokenMap: {
        hello: createISymbol("world"),
        world: createISymbol("hello"),
      },
      realMap: { hello: createISymbol("world"), world: createISymbol("hello") },
      tokenEntries: [
        ["hello", createISymbol("world")],
        ["world", createISymbol("hello")],
      ],
      tokenizedWords: [createISymbol("world")],
      tokenizedSentence: "world",
      partialTokenizedSentence: "[...]",
      partialTokenizedWords: [["[...]"] as SymbolRaw],
      sentence: "hello",
      sentenceWords: ["hello"],
      partialWords: ["[...]"],
      tokenRefRemoveIdx: 0,
      wordsSeqs: [createISymbol("hello")],
      correctAnswer: "world",
      realAnswer: "hello",
      expression: {
        equalSymbol: "=",
        expressionDefinition: [
          ExpressionPart.OLD_OPARAND,
          ExpressionPart.OPERATOR,
          ExpressionPart.NEW_OPARAND,
        ],
        expressionType: "infix",
      },
      symbolExpression: createSymbolExpression({
        mapper: (w) => w,
        options: { type: "none" },
      }),
      instructionWords: instructionSet,
      testComplex: {
        identLocationOrder: 0,
        identLocationType: 0,
        puzzleType: false,
      },
      levels: defaultLevels,
    });
    const result = puzzle.answer("I do not know");
    expect(result.dontKnow).toBe(true);
    expect(result.exact).toBe(false);
  });

  it("returns possible=false for undefined wordSequence", () => {
    const getReal = jest.fn().mockReturnValue(undefined);
    const puzzle = new PuzzleResult({
      getToken: (s: string) => createISymbol(s),
      getReal,
      tokenMap: { hello: createISymbol("world") },
      realMap: { hello: createISymbol("world") },
      tokenEntries: [["hello", createISymbol("world")]],
      tokenizedWords: [createISymbol("world")],
      tokenizedSentence: "world",
      partialTokenizedSentence: "[...]",
      partialTokenizedWords: [["[...]"] as SymbolRaw],
      sentence: "hello",
      sentenceWords: ["hello"],
      partialWords: ["[...]"],
      tokenRefRemoveIdx: 0,
      wordsSeqs: [createISymbol("hello")],
      correctAnswer: "world",
      realAnswer: "hello",
      expression: {
        equalSymbol: "=",
        expressionDefinition: [
          ExpressionPart.OLD_OPARAND,
          ExpressionPart.OPERATOR,
          ExpressionPart.NEW_OPARAND,
        ],
        expressionType: "infix",
      },
      symbolExpression: createSymbolExpression({
        mapper: (w) => w,
        options: { type: "none" },
      }),
      instructionWords: instructionSet,
      testComplex: {
        identLocationOrder: 0,
        identLocationType: 0,
        puzzleType: false,
      },
      levels: defaultLevels,
    });
    const res = puzzle.answer("nonexistent");
    expect(res.exact).toBe(false);
    expect(res.possible).toBe(false);
    expect(res.correctFormat).toBe(true);
  });

  it("returns possible=false when getToken returns undefined for real word", () => {
    const getReal = jest.fn().mockReturnValue(createISymbol("world"));
    const getToken = jest.fn((s: string) => undefined as any);
    const puzzle = new PuzzleResult({
      getToken,
      getReal,
      tokenMap: { hello: createISymbol("world") },
      realMap: { hello: createISymbol("world") },
      tokenEntries: [["hello", createISymbol("world")]],
      tokenizedWords: [createISymbol("world")],
      tokenizedSentence: "world",
      partialTokenizedSentence: "[...]",
      partialTokenizedWords: [["[...]"] as SymbolRaw],
      sentence: "hello",
      sentenceWords: ["hello"],
      partialWords: ["[...]"],
      tokenRefRemoveIdx: 0,
      wordsSeqs: [createISymbol("hello")],
      correctAnswer: "world",
      realAnswer: "hello",
      expression: {
        equalSymbol: "=",
        expressionDefinition: [
          ExpressionPart.OLD_OPARAND,
          ExpressionPart.OPERATOR,
          ExpressionPart.NEW_OPARAND,
        ],
        expressionType: "infix",
      },
      symbolExpression: createSymbolExpression({
        mapper: (w) => w,
        options: { type: "none" },
      }),
      instructionWords: instructionSet,
      testComplex: {
        identLocationOrder: 0,
        identLocationType: 0,
        puzzleType: false,
      },
      levels: defaultLevels,
    });
    const res = puzzle.answer("hello");
    expect(res.exact).toBe(false);
    expect(res.possible).toBe(false);
    expect(res.correctFormat).toBe(true);
  });

  it("returns possible=false for case mismatch", () => {
    const realSymbol = createISymbol("World");
    const getReal = jest.fn().mockReturnValue(realSymbol);
    const getToken = jest.fn((s: string) => createISymbol(s));
    const puzzle = new PuzzleResult({
      getToken,
      getReal,
      tokenMap: { world: createISymbol("World") },
      realMap: { World: createISymbol("world") },
      tokenEntries: [["world", createISymbol("World")]],
      tokenizedWords: [createISymbol("World")],
      tokenizedSentence: "World",
      partialTokenizedSentence: "[...]",
      partialTokenizedWords: [["[...]"] as SymbolRaw],
      sentence: "World",
      sentenceWords: ["World"],
      partialWords: ["[...]"],
      tokenRefRemoveIdx: 0,
      wordsSeqs: [createISymbol("World")],
      correctAnswer: "World",
      realAnswer: "World",
      expression: {
        equalSymbol: "=",
        expressionDefinition: [
          ExpressionPart.OLD_OPARAND,
          ExpressionPart.OPERATOR,
          ExpressionPart.NEW_OPARAND,
        ],
        expressionType: "infix",
      },
      symbolExpression: createSymbolExpression({
        mapper: (w) => w,
        options: { type: "none" },
      }),
      instructionWords: instructionSet,
      testComplex: {
        identLocationOrder: 0,
        identLocationType: 0,
        puzzleType: false,
      },
      levels: defaultLevels,
    });
    const res = puzzle.answer("world");
    expect(res.exact).toBe(false);
    expect(res.possible).toBe(false);
    expect(res.correctFormat).toBe(true);
  });

  it("returns correct=false for bad format", () => {
    const getReal = jest.fn().mockReturnValue(createISymbol("hello"));
    const puzzle = new PuzzleResult({
      getToken: (s: string) => createISymbol(s),
      getReal,
      tokenMap: { hello: createISymbol("world") },
      realMap: { hello: createISymbol("world") },
      tokenEntries: [["hello", createISymbol("world")]],
      tokenizedWords: [createISymbol("world")],
      tokenizedSentence: "world",
      partialTokenizedSentence: "[...]",
      partialTokenizedWords: [["[...]"] as SymbolRaw],
      sentence: "hello",
      sentenceWords: ["hello"],
      partialWords: ["[...]"],
      tokenRefRemoveIdx: 0,
      wordsSeqs: [createISymbol("hello")],
      correctAnswer: "world",
      realAnswer: "hello",
      expression: {
        equalSymbol: "=",
        expressionDefinition: [
          ExpressionPart.OLD_OPARAND,
          ExpressionPart.OPERATOR,
          ExpressionPart.NEW_OPARAND,
        ],
        expressionType: "infix",
      },
      symbolExpression: createSymbolExpression({
        mapper: (w) => w,
        options: { type: "none" },
      }),
      instructionWords: instructionSet,
      testComplex: {
        identLocationOrder: 0,
        identLocationType: 0,
        puzzleType: false,
      },
      levels: defaultLevels,
    });
    const res = puzzle.answer("hello world extra");
    expect(res.exact).toBe(false);
    expect(res.possible).toBe(false);
    expect(res.correctFormat).toBe(false);
  });
});

describe("PuzzleResult - case mismatch", () => {
  it("returns possible=false for case mismatch", () => {
    const levels = enumFlagsToBooleans(Feature, 0);
    const puzzle = new PuzzleResult({
      getToken: (s: string) => createISymbol(s),
      getReal: (s: string) => createISymbol(s),
      tokenMap: {
        World: createISymbol("hello"),
        hello: createISymbol("World"),
      },
      realMap: { World: createISymbol("hello"), hello: createISymbol("World") },
      tokenEntries: [["World", createISymbol("hello")]],
      tokenizedWords: [createISymbol("hello")],
      tokenizedSentence: "hello",
      partialTokenizedSentence: "[...]",
      partialTokenizedWords: [["[...]"] as SymbolRaw],
      sentence: "Hello World",
      sentenceWords: ["Hello", "World"],
      partialWords: ["Hello", "[...]"],
      tokenRefRemoveIdx: 1,
      wordsSeqs: [createISymbol("Hello"), createISymbol("World")],
      correctAnswer: "hello",
      realAnswer: "World",
      expression: {
        equalSymbol: "=",
        expressionDefinition: [
          ExpressionPart.OLD_OPARAND,
          ExpressionPart.OPERATOR,
          ExpressionPart.NEW_OPARAND,
        ],
        expressionType: "infix",
      },
      symbolExpression: createSymbolExpression({
        mapper: (w) => w,
        options: { type: "none" },
      }),
      instructionWords: instructionSet,
      testComplex: {
        identLocationOrder: 0,
        identLocationType: 0,
        puzzleType: false,
      },
      levels,
    });
    const getRealMock = jest.fn().mockReturnValue(createISymbol("world"));
    puzzle.getReal = getRealMock;
    const res = puzzle.answer("world");
    expect(res.exact).toBe(false);
    expect(res.possible).toBe(false);
    expect(res.correctFormat).toBe(true);
  });
});
