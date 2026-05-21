import { pangramsDefault } from "../domain/characters.js";
import { module_version } from "../config.js";
import { ILLMTest, IPuzzleResult } from "../domain/interface.js";
import { IRandom } from "../domain/IRandom.js";
import MissingWordRunner from "../app/MissingWordRunner.js";
import { createConfig, createDefaultFactory } from "./create.js";
import { maxCycleDepth } from "./config.js";
import { ISeedContainer, RandomSource } from "./random.js";
import { IAssociativityLevelFactory } from "../domain/characterRules/index.js";
import {
  enumFlagsToBooleans,
  Feature,
  levelMax,
  LevelsType,
} from "../domain/levels.js";

const limit = 2 ** 31 - 1;

interface PuzzleInput {
  runner: MissingWordRunner;
  seedContainer?: ISeedContainer<unknown>;
}

export class PuzzleBuilder {
  _level: LevelsType = enumFlagsToBooleans(Feature, 0);
  _inputWords: readonly string[] = [];
  _pangrams: readonly string[] = pangramsDefault;
  _seed: number | null = 12345;
  _random: IRandom | null = null;
  _maxCycleDepth: number = maxCycleDepth;
  _associativityLevelFactory: IAssociativityLevelFactory | null = null;

  withRandom(random: IRandom) {
    this._random = random;
    return this;
  }

  withSeed(seed: number | null) {
    if (
      seed !== null &&
      (!Number.isFinite(seed) ||
        !Number.isInteger(seed) ||
        Math.abs(seed) > limit)
    ) {
      throw new TypeError("Invalid seed");
    }
    this._seed = seed;
    return this;
  }

  withLevel(level: number | LevelsType) {
    if (typeof level === "number") {
      if (!(level >= 0 && level <= levelMax)) {
        throw new TypeError("Invalid level");
      }
      this._level = enumFlagsToBooleans(Feature, level);
    } else {
      this._level = level;
    }
    return this;
  }

  withInputWords(inputWords: readonly string[]) {
    this._inputWords = inputWords;
    return this;
  }

  withPangrams(pangrams: readonly string[]) {
    if (!(pangrams.length >= 1)) {
      throw new TypeError("Invalid pangram list");
    }
    this._pangrams = pangrams;
    return this;
  }

  withMaxCycleDepth(maxCycleDepth: number) {
    if (!(maxCycleDepth >= 1 && maxCycleDepth <= 10)) {
      throw new TypeError("Invalid max cycle depth, must be between 1 and 10");
    }
    this._maxCycleDepth = maxCycleDepth;
    return this;
  }

  withAssociativityLevelFactory(factory: IAssociativityLevelFactory) {
    this._associativityLevelFactory = factory;
    return this;
  }

  build(): Puzzle {
    if (this._random !== null) {
      const factory =
        this._associativityLevelFactory ??
        createDefaultFactory(this._random, this._level);
      const appConfig = createConfig(
        this._level,
        this._pangrams,
        null,
        this._maxCycleDepth,
      );
      // TODO: seed container when using custom random source
      return new Puzzle({
        runner: new MissingWordRunner(
          this._random,
          appConfig,
          this._inputWords,
          this._pangrams,
          undefined,
          factory,
        ),
      });
    }

    const { source, container } = RandomSource.New(
      this._seed !== null ? RandomSource.TYPES.small : RandomSource.TYPES.none,
      this._seed,
    );

    const factory =
      this._associativityLevelFactory ??
      createDefaultFactory(source, this._level);
    const appConfig = createConfig(
      this._level,
      this._pangrams,
      this._seed,
      this._maxCycleDepth,
    );

    return new Puzzle({
      runner: new MissingWordRunner(
        source,
        appConfig,
        this._inputWords,
        this._pangrams,
        undefined,
        factory,
      ),
      seedContainer: container,
    });
  }
}

export class Puzzle implements ILLMTest {
  static New = (
    seed: number | null = 12345,
    level: number = 0,
    inputWords: readonly string[] = [],
    pangrams: readonly string[] = pangramsDefault,
  ) =>
    new PuzzleBuilder()
      .withLevel(level)
      .withSeed(seed)
      .withInputWords(inputWords)
      .withPangrams(pangrams)
      .build();

  static readonly Builder = PuzzleBuilder;

  public static readonly VERSION = module_version;

  private readonly game: MissingWordRunner;
  public readonly seedContainer?: ISeedContainer<unknown>;

  constructor(input: PuzzleInput) {
    this.game = input.runner;
    this.seedContainer = input.seedContainer;
  }

  /** Run the full game and return the result used. */
  public run(output: (...outs: string[]) => unknown): IPuzzleResult {
    const result = this.result();
    this.print(result, output);
    return result;
  }

  public result(): IPuzzleResult {
    return this.game.result();
  }

  public print(
    result: IPuzzleResult = this.result(),
    output: (...outs: string[]) => unknown,
  ): void {
    this.game.print(result, output);
  }

  public printAsString(result: IPuzzleResult = this.result()): string {
    let str = "";
    const writerFunc = (...outs: string[]) => {
      outs.forEach((out) => (str += out));
      str += "\n";
    };
    this.print(result, writerFunc);
    return str;
  }

  public answer(
    result: IPuzzleResult = this.result(),
    strIn: string,
  ): ReturnType<IPuzzleResult["answer"]> {
    return result.answer(strIn);
  }

  public printWork(result: IPuzzleResult = this.result()): string {
    const { headers, rows } = result.wordTable();
    return asciiTable(headers, rows);
  }

  public getSeed(): unknown {
    return this.seedContainer?.seed;
  }
}

function asciiTable(headers: string[], rows: string[][]): string {
  const colWidths = headers.map((h, i) => {
    return Math.max(h.length, ...rows.map((r) => String(r[i]).length));
  });

  const formatRow = (row: string[]) =>
    "| " +
    row.map((cell, i) => String(cell).padEnd(colWidths[i], " ")).join(" | ") +
    " |";

  const separator =
    "+-" + colWidths.map((w) => "-".repeat(w)).join("-+-") + "-+";

  let output = separator + "\n";
  output += formatRow(headers) + "\n";
  output += separator + "\n";
  rows.forEach((r) => {
    output += formatRow(r) + "\n";
  });
  output += separator;

  return output;
}
