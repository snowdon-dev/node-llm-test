import {
  toBinary,
  generateRotNShift,
  capitalizeFirstLetter,
  reverseFirstLetter,
  isFirstCharCapital,
} from "../domain/characters";

describe("characters - toBinary", () => {
  it("converts a string to binary representation", () => {
    const result = toBinary("A");
    expect(result).toBe("01000001");
  });

  it("converts multiple characters with spaces", () => {
    const result = toBinary("AB");
    expect(result).toBe("01000001 01000010");
  });

  it("handles empty string", () => {
    expect(toBinary("")).toBe("");
  });
});

describe("characters - generateRotNShift", () => {
  it("returns a number between 1 and 25", () => {
    const rand = jest.fn().mockReturnValue(0);
    const shift = generateRotNShift(rand);
    expect(shift).toBe(1);
    expect(rand).toHaveBeenCalledWith(24);
  });

  it("returns 25 when rand returns 24", () => {
    const rand = jest.fn().mockReturnValue(24);
    expect(generateRotNShift(rand)).toBe(25);
  });
});

describe("characters - capitalizeFirstLetter", () => {
  it("capitalizes first letter", () => {
    expect(capitalizeFirstLetter("hello")).toBe("Hello");
  });

  it("handles empty string", () => {
    expect(capitalizeFirstLetter("")).toBe("");
  });
});

describe("characters - reverseFirstLetter", () => {
  it("flips lowercase to uppercase", () => {
    expect(reverseFirstLetter("hello")).toBe("Hello");
  });

  it("flips uppercase to lowercase", () => {
    expect(reverseFirstLetter("Hello")).toBe("hello");
  });

  it("handles empty string", () => {
    expect(reverseFirstLetter("")).toBe("");
  });
});

describe("characters - isFirstCharCapital", () => {
  it("returns true for capital first letter", () => {
    expect(isFirstCharCapital("Hello")).toBe(true);
  });

  it("returns false for lowercase first letter", () => {
    expect(isFirstCharCapital("hello")).toBe(false);
  });

  it("returns false for empty string", () => {
    expect(isFirstCharCapital("")).toBe(false);
  });

  it("returns false for non-letter first character", () => {
    expect(isFirstCharCapital("123")).toBe(false);
  });
});
