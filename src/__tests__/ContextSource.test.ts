import { Context } from "node:vm";
import { ContextSource } from "../domain/reader/ContextSource";
import { SymbolMutable } from "../domain/reader/interface";

const sentence = "the the one";
const sentenceWords = <readonly string[]>sentence.split(" ");

const createContext = () => {
  return {
    chosen: sentenceWords,
    active: [],
    otherWords: [],
    totalWordsBuckets: [sentenceWords],
    totallen: sentenceWords.length,
    minCount: sentenceWords.length,
    totalWords: Array.from(new Set(sentenceWords)),
  };
};

const createContextThreeWords = () => {
  const sentence = "the the one two";
  const sentenceWords = <readonly string[]>sentence.split(" ");
  return {
    chosen: sentenceWords,
    active: [],
    otherWords: [],
    totalWordsBuckets: [sentenceWords],
    totallen: sentenceWords.length,
    minCount: sentenceWords.length,
    totalWords: Array.from(new Set(sentenceWords)),
  };
};

const createMultiBucketContext = () => {
  const sentence = "one";
  const sentenceWords = sentence.split(" ");
  return {
    chosen: sentenceWords,
    active: ["two"],
    otherWords: [],
    totalWordsBuckets: [sentenceWords],
    totallen: sentenceWords.length,
    minCount: sentenceWords.length,
    totalWords: Array.from(new Set(sentenceWords)),
  };
};

describe("ContextSource", () => {
  describe("rand not", () => {
    let source: ContextSource;

    const createSixWordContext = () => ({
      chosen: ["a", "b", "c"] as readonly string[],
      active: [] as readonly string[],
      otherWords: ["d", "e", "f"] as readonly string[],
      totalWordsBuckets: [
        ["d", "e", "f"],
        ["a", "b", "c"],
      ],
      minCount: 3,
      totalWords: ["a", "b", "c", "d", "e", "f"],
    });

    it("works", () => {
      source = new ContextSource(createContext());
      const res = source.randNot(0, ["the"]);
      expect(res).toBe("one");
    });

    it("returns excluded word when 4 of 6 excluded (exploit)", () => {
      const ctx = createSixWordContext();
      source = new ContextSource(ctx);
      const excludes = ["a", "b", "c", "d"];
      const res = source.randNot(0, excludes);
      expect(excludes.includes(res)).toBe(true);
    });

    it("returns non-excluded word with 2 excluded out of 6 (valid)", () => {
      const ctx = createSixWordContext();
      source = new ContextSource(ctx);
      const excludes = ["a", "b"];
      const res = source.randNot(0, excludes);
      expect(excludes.includes(res)).toBe(false);
    });

    it("finds third word", () => {
      const ctx = createContextThreeWords();
      source = new ContextSource(ctx);
      const excludes = ["the", "one"];
      const res = source.randNot(0, excludes);
      expect(excludes.includes(res)).toBe(false);
    });
  });

  describe("basic reads", () => {
    let source: ContextSource;

    beforeEach(() => {
      source = new ContextSource(createContext());
    });

    it.skip("test peek", () => {});

    it("reads toalwords", () => {
      expect(source.atAll(0)).toBe("the");
      expect(source.atAll(1)).toBe("one");
      expect(source.all()).toStrictEqual(["the", "one"]);
    });

    it("reads one", () => {
      expect(source.isBucket("chosen")).toBe(true);
      let res = source.read(1);
      expect(res.length === 1).toBe(true);
      expect(res[0]).toBe("the");

      expect(source.next(res.length)).toBe(true);
      res = source.read(1);
      expect(res.length === 1).toBe(true);
      expect(res[0]).toBe("the");

      expect(source.next(res.length)).toBe(true);
      res = source.read(1);
      expect(res.length === 1).toBe(true);
      expect(res[0]).toBe("one");

      expect(source.next(res.length)).toBe(false);
      expect(source.isBucket("chosen")).toBe(false);

      expect(() => source.read(1)).toThrow();
    });

    it("reads all", () => {
      let res: SymbolMutable;
      const words: string[] = [];
      do {
        res = source.read(1);
        words.push(...res);
      } while (source.next(res.length));
      expect(words.join(" ")).toBe(sentence);
    });

    it("reads two", () => {
      let res = source.read(2);
      expect(res.length === 2);
      expect(res).toStrictEqual(["the", "the"]);

      expect(source.next(res.length)).toBe(true);
      res = source.read(2);
      expect(res).toStrictEqual(["one"]);

      expect(source.next(res.length)).toBe(false);
    });
  });

  describe("bucket reads", () => {
    let source: ContextSource;
    beforeEach(() => {
      source = new ContextSource(createMultiBucketContext());
    });
    it("reads one", () => {
      let res = source.read(1);
      expect(res).toStrictEqual(["two"]);
      expect(source.next(1)).toBe(false);
      res = source.read(1);
      expect(res).toStrictEqual(["one"]);
      expect(source.next(1)).toBe(false);
    });
  });
});

describe("ContextSource - read exceeds 2", () => {
  it("throws when read length exceeds 2", () => {
    const ctx = {
      chosen: ["a", "b", "c"] as readonly string[],
      active: [] as readonly string[],
      otherWords: [] as readonly string[],
      totalWordsBuckets: [["a", "b", "c"]],
      totalWords: ["a", "b", "c"],
      minCount: 3,
    };
    const source = new ContextSource(ctx as any);
    expect(() => source.read(3)).toThrow("Read length exceeded");
  });
});

describe("ContextSource - peek with null bucket", () => {
  it("returns null when no current bucket", () => {
    const ctx = {
      chosen: [] as readonly string[],
      active: [] as readonly string[],
      otherWords: [] as readonly string[],
      totalWordsBuckets: [],
      totalWords: [],
      minCount: 0,
    };
    const source = new ContextSource(ctx as any);
    expect(source.peek(0)).toBeNull();
  });
});
