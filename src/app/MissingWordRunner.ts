import { IPuzzleResult } from "../domain/interface.js";
import { IRandom } from "../domain/IRandom.js";
import { IAssociativityLevelFactory } from "../domain/characterRules/index.js";
import { Description } from "../domain/models/Description.js";
import { MessageTransfomer } from "../domain/services/MessageTransformer.js";
import { AppConfig } from "./interface.js";
import { makeResultFactory } from "./ResultFactory.js";

export default class MissingWordRunner {
  constructor(
    private readonly random: IRandom,
    private readonly config: AppConfig,
    private readonly inputWords: readonly string[],
    private readonly pangrams: readonly string[],
    private readonly presentationNoiseRandom: IRandom = random,
    private readonly associativityLevelFactory: IAssociativityLevelFactory,
  ) {}

  result() {
    return makeResultFactory(
      this.random,
      this.config,
      this.inputWords,
      this.pangrams,
    ).prepare();
  }

  print(result: IPuzzleResult, output: (...outs: string[]) => void) {
    const description = new Description(this.random);

    const message = new MessageTransfomer(
      this.random,
      this.presentationNoiseRandom,
      description,
      result,
      this.config.level,
      this.associativityLevelFactory,
    );

    const parts = message.transfom();
    parts.forEach((fn, i) => {
      output(fn());
      if (i < parts.length - 1) {
        output("");
      }
    });
  }
}
