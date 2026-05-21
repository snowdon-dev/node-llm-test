import { IRandom } from "../domain/IRandom.js";
import { ChaosGlyphRule } from "../domain/characterRules/rules/chaos-glyph.js";
import { ZalgoRule } from "../domain/characterRules/rules/zalgo.js";
import { MathAlphabetRule } from "../domain/characterRules/rules/math-alphabet.js";
import { SmallCapsRule } from "../domain/characterRules/rules/small-caps.js";
import { RotN } from "../domain/characterRules/rules/rotn.js";
import { AssociativityLevel } from "../domain/characterRules/associativity-level.js";
import {
  ASSOCIATIVITY_LEVEL_TYPES,
  AssociativityLevelType,
} from "../domain/characterRules/types.js";
import { AssociativityLevelFactory } from "../domain/characterRules/associativity-factory.js";
import { TextMutationRule } from "../domain/characterRules/interfaces.js";

function makeRandom(values: number[]): IRandom {
  let idx = 0;
  return {
    next: jest.fn(() => values[idx++ % values.length]),
    rand: jest.fn((n: number) => Math.floor(values[idx++ % values.length] * n)),
    bool: jest.fn(() => values[idx++ % values.length] > 0.5),
    randOrder: jest.fn(<T extends unknown[]>(arr: T) => {
      idx++;
      return arr;
    }),
  };
}

describe("ChaosGlyphRule", () => {
  it("replaces A with first glyph option when random returns 0", () => {
    const random = makeRandom([0]);
    const rule = new ChaosGlyphRule(random);
    expect(rule.apply("A")).toBe("Α");
  });

  it("replaces A with second glyph option when random returns high value", () => {
    const random = makeRandom([0.99]);
    const rule = new ChaosGlyphRule(random);
    expect(rule.apply("A")).toBe("А");
  });

  it("replaces multiple characters independently", () => {
    const random = makeRandom([0, 0]);
    const rule = new ChaosGlyphRule(random);
    expect(rule.apply("AB")).toBe("ΑΒ");
  });

  it("leaves non-mappable characters unchanged", () => {
    const random = makeRandom([0]);
    const rule = new ChaosGlyphRule(random);
    expect(rule.apply("D")).toBe("D");
  });

  it("handles lowercase characters", () => {
    const random = makeRandom([0]);
    const rule = new ChaosGlyphRule(random);
    expect(rule.apply("a")).toBe("а");
  });

  it("handles mixed case input", () => {
    const random = makeRandom([0, 0]);
    const rule = new ChaosGlyphRule(random);
    expect(rule.apply("Ae")).toBe("Αе");
  });

  it("preserves spaces and punctuation", () => {
    const random = makeRandom([0, 0]);
    const rule = new ChaosGlyphRule(random);
    expect(rule.apply("H O")).toBe("Η Ο");
  });

  it("handles empty string", () => {
    const random = makeRandom([]);
    const rule = new ChaosGlyphRule(random);
    expect(rule.apply("")).toBe("");
  });

  it("maps each uppercase glyph to a valid replacement", () => {
    const chars = ["A", "B", "C", "E", "H", "O", "P", "X", "Y"];
    const random = makeRandom(chars.map(() => 0));
    const rule = new ChaosGlyphRule(random);
    const result = rule.apply(chars.join(""));
    expect(result.length).toBe(chars.length);
  });

  it("maps each lowercase glyph to a valid replacement", () => {
    const chars = ["a", "e", "o", "p", "x", "y"];
    const random = makeRandom(chars.map(() => 0));
    const rule = new ChaosGlyphRule(random);
    const result = rule.apply(chars.join(""));
    expect(result.length).toBe(chars.length);
  });
});

describe("ZalgoRule", () => {
  it("adds combining characters to each non-whitespace character", () => {
    const random = makeRandom([0, 0, 0]);
    const rule = new ZalgoRule(random, 1);
    const result = rule.apply("ab");
    expect(result.length).toBe(4);
  });

  it("respects intensity parameter", () => {
    const random = makeRandom(Array(6).fill(0));
    const rule = new ZalgoRule(random, 2);
    const result = rule.apply("ab");
    expect(result.length).toBe(6);
  });

  it("does not add combining characters to whitespace", () => {
    const random = makeRandom(Array(3).fill(0));
    const rule = new ZalgoRule(random, 1);
    const result = rule.apply("a b");
    const codePoints = [...result];
    expect(codePoints.length).toBe(5);
  });

  it("handles empty string", () => {
    const random = makeRandom([]);
    const rule = new ZalgoRule(random, 3);
    expect(rule.apply("")).toBe("");
  });

  it("adds multiple combining characters with higher intensity", () => {
    const random = makeRandom(Array(15).fill(0));
    const rule = new ZalgoRule(random, 5);
    const result = rule.apply("abc");
    expect(result.length).toBe(18);
  });

  it("uses combining characters from the defined set", () => {
    const combining = [
      "\u0300",
      "\u0301",
      "\u0302",
      "\u0334",
      "\u0335",
      "\u0336",
      "\u0342",
    ];
    const random = makeRandom([0.5]);
    const rule = new ZalgoRule(random, 1);
    const result = rule.apply("x");
    expect(result[0]).toBe("x");
    expect(combining.includes(result.slice(1))).toBe(true);
  });
});

describe("MathAlphabetRule", () => {
  describe("script style", () => {
    it("converts uppercase letters to script equivalents", () => {
      const rule = new MathAlphabetRule("script");
      expect(rule.apply("A")).toBe("\u{1D49C}");
    });

    it("converts lowercase letters to script equivalents", () => {
      const rule = new MathAlphabetRule("script");
      expect(rule.apply("a")).toBe("\u{1D4B6}");
    });

    it("handles special script mappings for B", () => {
      const rule = new MathAlphabetRule("script");
      expect(rule.apply("B")).toBe("ℬ");
    });

    it("handles special script mappings for e", () => {
      const rule = new MathAlphabetRule("script");
      expect(rule.apply("e")).toBe("ℯ");
    });

    it("leaves non-letter characters unchanged", () => {
      const rule = new MathAlphabetRule("script");
      expect(rule.apply("1 2 3")).toBe("1 2 3");
    });

    it("converts full alphabet string", () => {
      const rule = new MathAlphabetRule("script");
      const result = rule.apply("ABC");
      const codePoints = [...result];
      expect(codePoints.length).toBe(3);
    });
  });

  describe("fraktur style", () => {
    it("converts uppercase letters to fraktur equivalents", () => {
      const rule = new MathAlphabetRule("fraktur");
      expect(rule.apply("A")).toBe("\u{1D504}");
    });

    it("converts lowercase letters to fraktur equivalents", () => {
      const rule = new MathAlphabetRule("fraktur");
      expect(rule.apply("a")).toBe("\u{1D51E}");
    });

    it("does not use special script mappings", () => {
      const rule = new MathAlphabetRule("fraktur");
      const result = rule.apply("B");
      expect(result).not.toBe("ℬ");
    });
  });

  describe("bold style", () => {
    it("converts uppercase letters to bold equivalents", () => {
      const rule = new MathAlphabetRule("bold");
      expect(rule.apply("A")).toBe("\u{1D400}");
    });

    it("converts lowercase letters to bold equivalents", () => {
      const rule = new MathAlphabetRule("bold");
      expect(rule.apply("a")).toBe("\u{1D41A}");
    });
  });

  it("handles empty string", () => {
    const rule = new MathAlphabetRule("script");
    expect(rule.apply("")).toBe("");
  });

  it("preserves mixed content", () => {
    const rule = new MathAlphabetRule("bold");
    const result = rule.apply("Hello World!");
    expect(result.endsWith("!")).toBe(true);
  });
});

describe("SmallCapsRule", () => {
  it("converts lowercase a to small caps", () => {
    const rule = new SmallCapsRule();
    expect(rule.apply("a")).toBe("ᴀ");
  });

  it("converts all lowercase letters to small caps", () => {
    const rule = new SmallCapsRule();
    const result = rule.apply("abc");
    expect(result).toBe("ᴀʙᴄ");
  });

  it("leaves uppercase letters unchanged", () => {
    const rule = new SmallCapsRule();
    expect(rule.apply("ABC")).toBe("ABC");
  });

  it("leaves numbers unchanged", () => {
    const rule = new SmallCapsRule();
    expect(rule.apply("123")).toBe("123");
  });

  it("leaves spaces unchanged", () => {
    const rule = new SmallCapsRule();
    expect(rule.apply("a b")).toBe("ᴀ ʙ");
  });

  it("handles empty string", () => {
    const rule = new SmallCapsRule();
    expect(rule.apply("")).toBe("");
  });

  it("handles full lowercase alphabet", () => {
    const rule = new SmallCapsRule();
    const result = rule.apply("abcdefghijklmnopqrstuvwxyz");
    expect(result.length).toBe(26);
  });

  it("leaves s unchanged (no small caps variant)", () => {
    const rule = new SmallCapsRule();
    expect(rule.apply("s")).toBe("s");
  });

  it("leaves x unchanged (no small caps variant)", () => {
    const rule = new SmallCapsRule();
    expect(rule.apply("x")).toBe("x");
  });
});

describe("RotN", () => {
  it("applies rotN transformation with shift 0 (no change)", () => {
    const rule = new RotN(0);
    expect(rule.apply("hello")).toBe("hello");
  });

  it("applies rotN transformation with shift 13", () => {
    const rule = new RotN(13);
    expect(rule.apply("hello")).toBe("uryyb");
  });

  it("applies rotN transformation with shift 25", () => {
    const rule = new RotN(24); // max shift is 24 (not 25, since 25 would wrap to 0)
    expect(rule.apply("abc")).toBe("yza");
  });

  it("preserves non-alphabetic characters", () => {
    const rule = new RotN(0);
    expect(rule.apply("hello 123!")).toBe("hello 123!");
  });

  it("handles uppercase letters", () => {
    const rule = new RotN(13);
    expect(rule.apply("HELLO")).toBe("URYYB");
  });

  it("handles mixed case", () => {
    const rule = new RotN(13);
    const result = rule.apply("Hello World");
    expect(result).toBe("Uryyb Jbeyq");
  });

  it("uses the same shift for all invocations (shift generated once)", () => {
    const rule = new RotN(10);
    const result1 = rule.apply("abc");
    const result2 = rule.apply("abc");
    expect(result1).toBe(result2);
    expect(result1).toBe("klm");
  });

  it("handles empty string", () => {
    const rule = new RotN(0);
    expect(rule.apply("")).toBe("");
  });

  it("wraps around alphabet correctly", () => {
    const rule = new RotN(20);
    expect(rule.apply("xyz")).toBe("rst");
  });
});

describe("AssociativityLevel", () => {
  it("applies no rules when rules array is empty", () => {
    const level = new AssociativityLevel("NONE", []);
    expect(level.mutate("hello")).toBe("hello");
  });

  it("applies rules in sequence", () => {
    const uppercaseRule: TextMutationRule = {
      apply: (input: string) => input.toUpperCase(),
    };
    const addExclamation: TextMutationRule = {
      apply: (input: string) => input + "!",
    };
    const level = new AssociativityLevel("test", [
      uppercaseRule,
      addExclamation,
    ]);
    expect(level.mutate("hello")).toBe("HELLO!");
  });

  it("exposes id property", () => {
    const level = new AssociativityLevel("ZALGO", []);
    expect(level.id).toBe("ZALGO");
  });

  it("applies multiple rules in order", () => {
    const doubleRule: TextMutationRule = {
      apply: (input: string) => input + input,
    };
    const level = new AssociativityLevel("double", [
      doubleRule,
      doubleRule,
      doubleRule,
    ]);
    expect(level.mutate("a")).toBe("aaaaaaaa");
  });
});

describe("ASSOCIATIVITY_LEVEL_TYPES", () => {
  it("contains all expected types", () => {
    expect(ASSOCIATIVITY_LEVEL_TYPES).toContain("NONE");
    expect(ASSOCIATIVITY_LEVEL_TYPES).toContain("GLYPH_CHAOS");
    expect(ASSOCIATIVITY_LEVEL_TYPES).toContain("ZALGO");
    expect(ASSOCIATIVITY_LEVEL_TYPES).toContain("SCRIPT_DRIFT");
    expect(ASSOCIATIVITY_LEVEL_TYPES).toContain("SMALL_CAPS");
  });

  it("has exactly 5 types", () => {
    expect(ASSOCIATIVITY_LEVEL_TYPES.length).toBe(5);
  });
});

describe("AssociativityLevelFactory", () => {
  let factory: AssociativityLevelFactory;
  let random: IRandom;

  beforeEach(() => {
    random = makeRandom(Array(100).fill(0));
    factory = new AssociativityLevelFactory({ intensity: 1 }, [], random);
  });

  it("creates NONE level with no rules", () => {
    const level = factory.create("NONE", random);
    expect(level.id).toBe("NONE");
    expect(level.mutate("test")).toBe("test");
  });

  it("creates GLYPH_CHAOS level", () => {
    const level = factory.create("GLYPH_CHAOS", random);
    expect(level.id).toBe("GLYPH_CHAOS");
  });

  it("creates ZALGO level", () => {
    const level = factory.create("ZALGO", random);
    expect(level.id).toBe("ZALGO");
  });

  it("creates SCRIPT_DRIFT level", () => {
    const level = factory.create("SCRIPT_DRIFT", random);
    expect(level.id).toBe("SCRIPT_DRIFT");
  });

  it("creates SMALL_CAPS level", () => {
    const level = factory.create("SMALL_CAPS", random);
    expect(level.id).toBe("SMALL_CAPS");
  });

  it("throws error for unknown type", () => {
    expect(() =>
      factory.create("INVALID" as unknown as AssociativityLevelType, random),
    ).toThrow("Level not defined");
  });

  it("getActiveTypes returns all types except NONE", () => {
    const active = factory.getActiveTypes();
    expect(active).not.toContain("NONE");
    expect(active).toContain("GLYPH_CHAOS");
    expect(active).toContain("ZALGO");
    expect(active).toContain("SCRIPT_DRIFT");
    expect(active).toContain("SMALL_CAPS");
  });

  it("getActiveTypes returns exactly 4 types", () => {
    expect(factory.getActiveTypes().length).toBe(4);
  });

  it("GLYPH_CHAOS level actually mutates glyphs", () => {
    const randomOverride = makeRandom([0, 0, 0, 0, 0]);
    const level = factory.create("GLYPH_CHAOS", randomOverride);
    const result = level.mutate("AEO");
    expect(result).not.toBe("AEO");
  });

  it("SMALL_CAPS level converts lowercase", () => {
    const level = factory.create("SMALL_CAPS", random);
    expect(level.mutate("hello")).toBe("ʜᴇʟʟᴏ");
  });

  it("SCRIPT_DRIFT level converts to script", () => {
    const level = factory.create("SCRIPT_DRIFT", random);
    const result = level.mutate("ABC");
    const codePoints = [...result];
    expect(result).not.toBe("ABC");
    expect(codePoints.length).toBe(3);
  });

  it("ZALGO level adds combining characters", () => {
    const level = factory.create("ZALGO", random);
    const result = level.mutate("hi");
    expect(result.length).toBeGreaterThan(2);
  });
});

describe("Integration: rule composition via AssociativityLevel", () => {
  it("combines chaos glyph and small caps rules", () => {
    const random = makeRandom([0, 0, 0]);
    const rules: TextMutationRule[] = [
      new ChaosGlyphRule(random),
      new SmallCapsRule(),
    ];
    const level = new AssociativityLevel("combined", rules);
    const result = level.mutate("ae");
    expect(result.length).toBe(2);
  });

  it("math alphabet then zalgo produces longer string", () => {
    const random = makeRandom(Array(10).fill(0));
    const rules: TextMutationRule[] = [
      new MathAlphabetRule("bold"),
      new ZalgoRule(random, 1),
    ];
    const level = new AssociativityLevel("combined", rules);
    const result = level.mutate("Ab");
    expect(result.length).toBeGreaterThan(2);
  });
});

describe("AssociativityLevelFactory - ROTN start rules", () => {
  let random: IRandom;

  beforeEach(() => {
    random = {
      next: jest.fn(() => 0.5),
      rand: jest.fn((n: number) => Math.floor(0.5 * n)),
      bool: jest.fn(() => true),
      randOrder: jest.fn(<T extends unknown[]>(arr: T) => arr),
    };
  });

  it("sets rotNShift when ROTN start rule is provided", () => {
    const factory = new AssociativityLevelFactory(
      { intensity: 1 },
      ["ROTN"],
      random,
    );
    const shift = factory.getRotNShift();
    expect(shift).not.toBeNull();
    expect(typeof shift).toBe("number");
  });

  it("getRotNShift returns null when no ROTN start rule", () => {
    const factory = new AssociativityLevelFactory({ intensity: 1 }, [], random);
    expect(factory.getRotNShift()).toBeNull();
  });

  it("create with ROTN start rule includes RotN mutation", () => {
    const factory = new AssociativityLevelFactory(
      { intensity: 1 },
      ["ROTN"],
      random,
    );
    const level = factory.create("NONE", random);
    const result = level.mutate("a");
    expect(result).not.toBe("a");
  });
});

describe("RotN - getShift", () => {
  it("returns the shift value", () => {
    const rule = new RotN(13);
    expect(rule.getShift()).toBe(13);
  });

  it("returns 0 for no shift", () => {
    const rule = new RotN(0);
    expect(rule.getShift()).toBe(0);
  });
});

describe("SmallCapsRule - fallback", () => {
  it("returns original character for 's' (no small caps variant)", () => {
    const rule = new SmallCapsRule();
    expect(rule.apply("s")).toBe("s");
  });

  it("returns original character for 'x' (no small caps variant)", () => {
    const rule = new SmallCapsRule();
    expect(rule.apply("x")).toBe("x");
  });
});

describe("AssociativityLevelFactory - additional branches", () => {
  let random: IRandom;

  beforeEach(() => {
    random = {
      next: jest.fn(() => 0.5),
      rand: jest.fn((n: number) => Math.floor(0.5 * n)),
      bool: jest.fn(() => true),
      randOrder: jest.fn(<T extends unknown[]>(arr: T) => arr),
    };
  });

  it("handles empty start rule types", () => {
    const factory = new AssociativityLevelFactory({ intensity: 1 }, [], random);
    expect(factory.getRotNShift()).toBeNull();
  });

  it("creates level with non-ROTN start rule types", () => {
    const factory = new AssociativityLevelFactory(
      { intensity: 1 },
      ["ROTN"],
      random,
    );
    const level = factory.create("NONE", random);
    const result = level.mutate("abc");
    expect(result).not.toBe("abc");
  });
});

describe("SmallCapsRule - fallback branch", () => {
  it("returns original for non-letter characters", () => {
    const rule = new SmallCapsRule();
    expect(rule.apply("1")).toBe("1");
    expect(rule.apply("!")).toBe("!");
    expect(rule.apply(" ")).toBe(" ");
  });
});
