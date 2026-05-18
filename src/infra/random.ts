import { IRandom } from "../domain/IRandom.js";

export interface ISeedContainer<T extends unknown> {
  seed: T;
}

export function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function mulberry32Container(container: ISeedContainer<number>) {
  return function () {
    container.seed |= 0;
    container.seed = (container.seed + 0x6d2b79f5) | 0;
    var t = Math.imul(
      container.seed ^ (container.seed >>> 15),
      1 | container.seed,
    );
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const simpleRandom = (len: number) =>
  Math.floor(Math.random() * (len + 1));

function cryptoRandom() {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return array[0] / 0xffffffff;
}

const limit = 2 ** 31 - 1;
const validateSeedMulberry = (num: number) => {
  if (
    typeof num !== "number" ||
    !Number.isInteger(num) ||
    num < -limit ||
    num > limit
  ) {
    throw new TypeError("Invalid seed number");
  }
};
type RandomType = keyof typeof RandomSource.TYPES;

type ContainerFor<T extends RandomType> = T extends "small"
  ? ISeedContainer<number>
  : undefined;

type HandlerResult<T extends RandomType> = {
  func: () => number;
  container?: ContainerFor<T>;
};

export class RandomSource<T = unknown> implements IRandom {
  static readonly TYPES = {
    small: "small",
    none: "none",
    smallcrypto: "smallcrypto",
  } as const;

  protected static createHandler(
    type: RandomType,
  ): (seed: unknown) => HandlerResult<RandomType> {
    switch (type) {
      case RandomSource.TYPES.small:
        return (seed: unknown) => {
          const numSeed = seed as number;
          if (numSeed !== undefined && numSeed !== null) {
            validateSeedMulberry(numSeed);
          }
          const container = { seed: numSeed ?? 0 };
          return { func: mulberry32Container(container), container };
        };
      case RandomSource.TYPES.smallcrypto:
        return (_: unknown) => ({ func: cryptoRandom });
      case RandomSource.TYPES.none:
        return (_: unknown) => ({ func: Math.random });
      default:
        throw new Error("Invalid random handler type");
    }
  }

  static New(
    type: RandomType = RandomSource.TYPES.small,
    seed?: number | null,
  ) {
    const { func, container } = RandomSource.createHandler(type)(seed);
    const rand = (len: number) => Math.floor(func() * (len + 1));
    return { source: new RandomSource(func, rand, container), container };
  }

  static SimpleSource = (start: number = 0) => new SimpleSourceImpl(start);

  constructor(
    public readonly next: () => number,
    public readonly rand: (len: number) => number,
    public readonly container?: ISeedContainer<T>,
  ) {}

  bool = () => Boolean(this.rand(1));

  randOrder<T extends unknown[]>(input: T) {
    for (let i = input.length - 1; i >= 1; i--) {
      const j = this.rand(i);
      [input[i], input[j]] = [input[j], input[i]];
    }
    return input;
  }
}

class SimpleSourceImpl extends RandomSource {
  constructor(private counter: number) {
    super(
      () => this.counter++,
      (num) => this.counter++ % num,
    );
  }
}
