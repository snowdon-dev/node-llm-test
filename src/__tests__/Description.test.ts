import { IRandom } from "../domain";
import { instructionSet } from "../domain/characters";
import { ExpressionPart } from "../domain/interface";
import { Description, insertPairs } from "../domain/models/Description";
import { createSymbolExpression } from "../domain/services/PuzzlePlanBuilder";
import { RandomSource } from "../infra/random";

describe("Description", () => {
  const types = [
    { type: "none" },
    { type: "rot", rotNNum: 0 },
    { type: "binaryrot", rotNNum: 0 },
    { type: "binary" },
  ] as const;

  let desc: Description;

  beforeEach(() => {
    desc = new Description(RandomSource.SimpleSource());
  });

  describe("insertPairs", () => {
    const makeRand = (...values: number[]) => {
      let idx = 0;
      return {
        rand: jest.fn(() => values[idx++]),
        next: jest.fn(),
        bool: jest.fn(),
        randOrder: jest.fn(),
      } as IRandom;
    };

    const assertBalanced = (str: string, open: string, close: string) => {
      const openCount = [...str].filter((c) => c === open).length;
      const closeCount = [...str].filter((c) => c === close).length;
      expect(openCount).toBe(closeCount);
      let depth = 0;
      for (const ch of str) {
        if (ch === open) depth++;
        if (ch === close) depth--;
        expect(depth).toBeGreaterThanOrEqual(0);
      }
      expect(depth).toBe(0);
    };

    it("wrapped result has balanced delimiters (count=1)", () => {
      const result = insertPairs("abc", 1, "[", "]", makeRand(0, 3));
      const after = `[${result}]`;
      expect(after).toBe("[][abc][]");
      assertBalanced(after, "[", "]");
    });

    it("wrapped result has balanced delimiters (count=0)", () => {
      const result = insertPairs("abc", 0, "[", "]", makeRand(0));
      const after = `[${result}]`;
      assertBalanced(after, "[", "]");
    });

    it("wrapped result has balanced delimiters (count=2)", () => {
      const result = insertPairs("ab", 2, "[", "]", makeRand(0, 2, 0));
      const after = `[${result}]`;
      assertBalanced(after, "[", "]");
    });

    it("wrapped result has balanced delimiters (different chars)", () => {
      const result = insertPairs("x", 1, "<", ">", makeRand(0, 0));
      const after = `<${result}>`;
      assertBalanced(after, "<", ">");
    });

    it("count=0 inserts closing then opening at same position", () => {
      const result = insertPairs("abc", 0, "[", "]", makeRand(0));
      expect(result).toBe("][abc");
    });

    it("count=0 inserts closing at end position", () => {
      const result = insertPairs("abc", 0, "[", "]", makeRand(3));
      expect(result).toBe("abc][");
    });

    it("count=1 produces balanced result when wrapped", () => {
      const result = insertPairs("ab", 1, "[", "]", makeRand(0, 2));
      expect(result).toBe("][ab][");
    });

    it("count=2 loop breaks early when pos exceeds length", () => {
      const result = insertPairs("ab", 2, "[", "]", makeRand(0, 2, 0));
      expect(result).toBe("][ab][");
    });

    it("different open/close chars", () => {
      const result = insertPairs("xy", 1, "<", ">", makeRand(1, 0));
      expect(result).toBe("x><><y");
    });

    it("empty string with count=1", () => {
      const result = insertPairs("", 1, "'", "'", makeRand(0, 0));
      expect(result).toBe("''");
    });

    it("count=5 with rand always 0", () => {
      const result = insertPairs("a", 5, "{", "}", makeRand(0, 0, 0, 0, 0, 0));
      expect(result).toBe("}{}{}{}{}{}{a");
    });

    it("loop breaks when pos at end for count=1", () => {
      const result = insertPairs("hi", 1, "_", "_", makeRand(2, 0));
      expect(result).toBe("hi__");
    });
  });

  describe("getInitialDescription", () => {
    // does not need all * 4 for coverage
    Array.from({ length: (1 << 3) * 4 }, (_, i) => i).forEach((level) => {
      const opts = {
        val1: Boolean(level & (1 << 0)),
        val2: Boolean(level & (1 << 1)),
        val3: Number(Boolean(level & (1 << 2))),
        typeNum: (level >> 3) % 4,
      };
      let res: string[];
      beforeEach(() => {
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
          options: types[opts.typeNum],
        });

        res = desc.getInitialDescription(
          mockExpression.equalSymbol,
          mockExpression.expressionDefinition,
          mockSymbolExpression,
          opts.val1,
          instructionSet,
          opts.val2,
          opts.val3,
        );
      });

      it("works", () => {
        expect(res).toBeTruthy();
      });
    });
  });

  describe.skip("getMappingMessage", () => {
    let message: string;
    beforeEach(() => {
      const mockExpression = {
        equalSymbol: "=",
        expressionDefinition: [
          ExpressionPart.OLD_OPARAND,
          ExpressionPart.OPERATOR,
          ExpressionPart.NEW_OPARAND,
        ] as [ExpressionPart, ExpressionPart, ExpressionPart],
        expressionType: "infix",
      };
      //message = desc.getMappingMessage(
      //  "one",
      //  "two",
      //  "=",
      //  mockExpression.expressionDefinition,
      //  i,
      //  identLocation,
      //  poorCodingStandards,
      //  expressionChange,
      //);
    });
    it.skip("work", () => {});
  });
});

const expressionDefinition = [
  ExpressionPart.OLD_OPARAND,
  ExpressionPart.OPERATOR,
  ExpressionPart.NEW_OPARAND,
] as [ExpressionPart, ExpressionPart, ExpressionPart];

describe("Description - getMappingMessage", () => {
  it("handles coding_madness with oldS/newS", () => {
    const randVals = [0, 0, 0, 0, 0, 0, 0];
    let idx = 0;
    const mockRandom: IRandom = {
      next: jest.fn(() => 0.1),
      rand: jest.fn((n: number) => {
        const v = randVals[idx++ % randVals.length];
        return v % (n + 1);
      }),
      bool: jest.fn(() => false),
      randOrder: jest.fn(<T extends unknown[]>(arr: T) => arr),
    };
    const desc = new Description(mockRandom, mockRandom);
    const msg = desc.getMappingMessage(
      "the",
      "quick",
      "=",
      expressionDefinition,
      0,
      0,
      true,
      false,
      true,
    );
    expect(msg).toBeTruthy();
    expect(msg.length).toBeGreaterThan(0);
  });

  it("handles expressionChange='order' and shouldChangeOrder=true", () => {
    const mockRandom: IRandom = {
      next: jest.fn(() => 0),
      rand: jest.fn(() => 0),
      bool: jest.fn(() => false),
      randOrder: jest.fn(<T extends unknown[]>(arr: T) => arr),
    };
    const desc = new Description(mockRandom);
    const msg = desc.getMappingMessage(
      "the",
      "quick",
      "=",
      expressionDefinition,
      0,
      1,
      false,
      "order",
      false,
    );
    expect(msg).toContain("=");
    expect(msg).toContain("quick");
    expect(msg).toContain("the");
  });

  it("handles expressionChange='reverse' and shouldChangeOrder=true", () => {
    const mockRandom: IRandom = {
      next: jest.fn(() => 0),
      rand: jest.fn(() => 0),
      bool: jest.fn(() => false),
      randOrder: jest.fn(<T extends unknown[]>(arr: T) => arr),
    };
    const desc = new Description(mockRandom);
    const msg = desc.getMappingMessage(
      "the",
      "quick",
      "=",
      expressionDefinition,
      0,
      1,
      false,
      "reverse",
      false,
    );
    expect(msg).toBeTruthy();
  });

  it("handles poorCodingStandards with random delimiters", () => {
    const mockRandom: IRandom = {
      next: jest.fn(() => 0.9),
      rand: jest.fn(() => 0),
      bool: jest.fn(() => false),
      randOrder: jest.fn(<T extends unknown[]>(arr: T) => arr),
    };
    const desc = new Description(mockRandom);
    const msg = desc.getMappingMessage(
      "the",
      "quick",
      "=",
      expressionDefinition,
      0,
      0,
      true,
      false,
      false,
    );
    expect(msg).toBeTruthy();
  });
});

describe("Description - getInstructionsMessage", () => {
  it("includes indirect symbols when flag is true", () => {
    const mockRandom: IRandom = {
      next: jest.fn(),
      rand: jest.fn(() => 0),
      bool: jest.fn(() => false),
      randOrder: jest.fn(<T extends unknown[]>(arr: T) => arr),
    };
    const desc = new Description(mockRandom);
    const result = desc.getInstructionsMessage(
      true,
      instructionSet,
      false,
      true,
    );
    expect(result.join(" ")).toContain("Omit");
  });

  it("does not shuffle when random is false", () => {
    const mockRandom: IRandom = {
      next: jest.fn(),
      rand: jest.fn(() => 0),
      bool: jest.fn(() => false),
      randOrder: jest.fn(<T extends unknown[]>(arr: T) => arr),
    };
    const desc = new Description(mockRandom);
    const result = desc.getInstructionsMessage(
      false,
      instructionSet,
      false,
      true,
    );
    expect(Array.isArray(result)).toBe(true);
  });

  it("does not include hardSchema when hardSchema is false", () => {
    const mockRandom: IRandom = {
      next: jest.fn(),
      rand: jest.fn(() => 0),
      bool: jest.fn(() => false),
      randOrder: jest.fn(<T extends unknown[]>(arr: T) => arr),
    };
    const desc = new Description(mockRandom);
    const result = desc.getInstructionsMessage(
      false,
      instructionSet,
      false,
      false,
    );
    const joined = result.join(" ");
    expect(joined).toContain("The output characters must only");
  });
});

describe("Description - getInitialDescription with excludeMappingInfo default", () => {
  it("uses default false for excludeMappingInfo", () => {
    const mockRandom: IRandom = {
      next: jest.fn(() => 0.5),
      rand: jest.fn(() => 0),
      bool: jest.fn(() => false),
      randOrder: jest.fn(<T extends unknown[]>(arr: T) => arr),
    };
    const desc = new Description(mockRandom);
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
    const res = desc.getInitialDescription(
      mockExpression.equalSymbol,
      mockExpression.expressionDefinition,
      mockSymbolExpression,
      undefined as any,
      instructionSet,
      false,
      0,
    );
    expect(res).toBeTruthy();
  });
});
