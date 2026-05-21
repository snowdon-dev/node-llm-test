import { RandomSource, mulberry32, simpleRandom } from "../infra/random";

describe("random - mulberry32", () => {
  it("generates deterministic sequence", () => {
    const gen = mulberry32(12345);
    const val1 = gen();
    const val2 = gen();
    expect(val1).toBeGreaterThan(0);
    expect(val1).toBeLessThan(1);
    expect(val2).not.toBe(val1);
  });
});

describe("random - SimpleSource", () => {
  it("calls next() successfully", () => {
    const source = RandomSource.SimpleSource(5);
    expect(source.next()).toBe(5);
    expect(source.next()).toBe(6);
  });

  it("calls rand() successfully", () => {
    const source = RandomSource.SimpleSource(10);
    expect(source.rand(3)).toBe(10 % 3);
  });

  it("handles bool from SimpleSource", () => {
    const source = RandomSource.SimpleSource(0);
    expect(source.bool()).toBe(false);
  });

  it("handles randOrder", () => {
    const source = RandomSource.SimpleSource(0);
    const arr = [1, 2, 3];
    source.randOrder(arr);
    expect(arr.length).toBe(3);
  });
});

describe("random - RandomSource.New", () => {
  it("creates with small type and seed", () => {
    const { source, container } = RandomSource.New(
      RandomSource.TYPES.small,
      12345,
    );
    expect(source).toBeDefined();
    expect(container).toBeDefined();
    expect(container!.seed).toBe(12345);
  });

  it("defaults to small type with no seed", () => {
    const { source, container } = RandomSource.New();
    expect(source).toBeDefined();
    expect(container).toBeDefined();
  });

  it("creates with smallcrypto type", () => {
    const { source } = RandomSource.New(RandomSource.TYPES.smallcrypto);
    expect(source).toBeDefined();
    const val = source.next();
    expect(val).toBeGreaterThanOrEqual(0);
    expect(val).toBeLessThanOrEqual(1);
  });
});

describe("random - simpleRandom", () => {
  it("produces a random integer", () => {
    const result = simpleRandom(10);
    expect(result).toBeGreaterThanOrEqual(0);
    expect(result).toBeLessThanOrEqual(10);
  });
});

describe("random - validateSeedMulberry", () => {
  it("throws for non-integer seed via RandomSource.New", () => {
    expect(() => RandomSource.New(RandomSource.TYPES.small, 1.5)).toThrow(
      TypeError,
    );
  });

  it("throws for out of range seed via RandomSource.New", () => {
    const limit = 2 ** 31 - 1;
    expect(() => RandomSource.New(RandomSource.TYPES.small, limit + 1)).toThrow(
      TypeError,
    );
    expect(() =>
      RandomSource.New(RandomSource.TYPES.small, -limit - 1),
    ).toThrow(TypeError);
  });

  it("accepts valid seed via RandomSource.New", () => {
    expect(() => RandomSource.New(RandomSource.TYPES.small, 0)).not.toThrow();
    expect(() =>
      RandomSource.New(RandomSource.TYPES.small, 12345),
    ).not.toThrow();
    expect(() =>
      RandomSource.New(RandomSource.TYPES.small, -12345),
    ).not.toThrow();
  });
});

describe("random - RandomSource invalid type", () => {
  it("throws for invalid random handler type", () => {
    expect(() => RandomSource.New("invalid" as any)).toThrow(
      "Invalid random handler type",
    );
  });
});
