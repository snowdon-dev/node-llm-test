import { extraWords } from "../domain/characters";
import { OtherWordsService } from "../domain/services/OtherWordsService";

function testStructure(list: string[]) {
  list.forEach((word) => {
    expect(typeof word).toBe("string");
    expect(/[a-zA-Z]+/.test(word)).toBeTruthy();
  });
}

describe("OtherWordsService", () => {
  it("works", () => {
    const otherWords = new OtherWordsService({
      chaosWords: false,
      extraWords: false,
    });

    const result = otherWords.build([["three"]], [], ["one", "two"]);
    const arr = Array.from(result);
    expect(arr).toStrictEqual(["three"]);
  });

  it("produces chaosWords", () => {
    const otherWords = new OtherWordsService({
      chaosWords: true,
      extraWords: false,
    });

    const result = otherWords.build([["three"]], [], []);
    const arr = Array.from(result);
    expect(arr).toStrictEqual(["three", "Three"]);
  });

  it("produces chaosWords and input words", () => {
    const otherWords = new OtherWordsService({
      chaosWords: true,
      extraWords: false,
    });

    const result = otherWords.build([["three"]], [], ["one"]);
    const arr = Array.from(result);
    expect(arr).toStrictEqual(["three", "Three", "One"]);
  });

  it("produces chaosWords and active pangrams", () => {
    const otherWords = new OtherWordsService({
      chaosWords: true,
      extraWords: false,
    });

    const result = otherWords.build([["three"]], ["one"], []);
    const arr = Array.from(result);
    expect(arr).toStrictEqual(["three", "Three", "One"]);
  });

  it("produces add extras words", () => {
    const otherWords = new OtherWordsService({
      chaosWords: false,
      extraWords: true,
    });

    const result = otherWords.build([["three"]], [], []);
    const arr = Array.from(result);
    testStructure(arr);
    expect(arr.length).toBe(1 + extraWords.size);
  });

  it("produces add extra chaosWords", () => {
    const otherWords = new OtherWordsService({
      chaosWords: true,
      extraWords: true,
    });

    const result = otherWords.build([[]], [], []);
    const arr = Array.from(result);
    testStructure(arr);
    expect(arr.length).toBe(extraWords.size * 2);
  });
});

describe("OtherWordsService - edge case branches", () => {
  it("handles chaosWords=false with non-empty input (covers else branch)", () => {
    const service = new OtherWordsService({
      chaosWords: false,
      extraWords: false,
    });
    const result = service.build([["hello"]], undefined, []);
    expect(result.has("hello")).toBe(true);
  });

  it("handles chaosWords=false with non-empty input and words (covers else branches)", () => {
    const service = new OtherWordsService({
      chaosWords: false,
      extraWords: false,
    });
    const result = service.build([["hello"]], [], ["world"]);
    expect(result.has("hello")).toBe(true);
  });

  it("handles chaosWords=true with words array", () => {
    const service = new OtherWordsService({
      chaosWords: true,
      extraWords: false,
    });
    const result = service.build([["hello"]], ["world"], ["foo"]);
    expect(result.has("hello")).toBe(true);
    expect(result.has("Hello")).toBe(true);
    expect(result.has("Foo")).toBe(true);
  });
});
