import { characterDigitAlpha } from "../characters.js";
import { InstructionWordType, IPrepareResult, ISymbols } from "../interface.js";
import { IRandom } from "../IRandom.js";
import { LevelsType } from "../levels.js";
import { IAssociativityLevelFactory } from "../characterRules/interfaces.js";
import { Description } from "../models/Description.js";
import { MappingTransformer } from "./MappingTransformer.js";

function* objectEntries<K extends PropertyKey, V>(
  entries: readonly (readonly [K, V])[],
  startPos: number = 0,
): Generator<[K, V], void, unknown> {
  let i = startPos;
  yield entries[i] as [K, V];
  yield entries[(i + 1) % entries.length] as [K, V];
}

const premambleWords = {
  instructionReasoning: ["Think carefully and respond only when confident"],
  instructionsNonReasoning: [
    "Respond with the final answer only",
    "No reasoning steps",
    "Using flash mode",
  ],
} as const;

type PartCallablesReferences = ((() => string) | Symbol)[];

type LineSource = (readonly [string, ISymbols])[];

type Delm = { opening: string; closing: string };
const delms: Delm[] = [
  { opening: "'", closing: "'" },
  { opening: "`", closing: "`" },
  { opening: '"', closing: '"' },
  { opening: "(", closing: ")" },
  { opening: "()", closing: "()" },
  { opening: "[", closing: "]" },
  { opening: "[[", closing: "]]" },
  { opening: "[[", closing: "]]" },
];

export class MessageTransfomer {
  protected static readonly MAPPING_PART_SYMBOLS = Symbol();

  protected static readonly AVAILABLE_CHARS = [
    "!",
    "@",
    "£",
    "$",
    "%",
    "^",
    "&",
    "*",
    "\\",
    "/",
    "|",
    ";",
    ":",
    "<",
    ">",
    "{",
    "}",
    "[",
    "]",
    "(",
    ")",
    "?",
  ];

  protected readonly isExcludedMappingInfo: boolean;
  protected readonly hasRandomShift: boolean;
  protected readonly rotNShift: number | null;
  protected readonly equalSymbol: string;
  protected readonly randomOrder: boolean;
  protected readonly isMappingPuzzle: boolean;

  protected readonly instructionWords: InstructionWordType;

  protected readonly outputter: (str: string) => string;

  constructor(
    private readonly random: IRandom,
    private readonly presentationNoiseRandom: IRandom,
    private readonly description: Description,
    private readonly result: IPrepareResult,
    private readonly level: LevelsType,
    private readonly associativityLevelFactory: IAssociativityLevelFactory,
  ) {
    this.isExcludedMappingInfo = this.level.EXCLUDE_MAPPING_INFO;
    this.outputter = this.createOutputter();
    this.instructionWords = result.instructionWords;
    this.rotNShift = this.associativityLevelFactory.getRotNShift();
    this.hasRandomShift = this.rotNShift !== null;
    this.equalSymbol = result.expression.equalSymbol;
    this.randomOrder = this.level.INSTRUCTION_ORDER;
    this.isMappingPuzzle = this.level.MAPPING_INFO_PUZZLE;
  }

  transfom() {
    let parts: PartCallablesReferences = [];
    const partCallables: (() => string)[] = [];

    parts.push(() =>
      this.outputter(
        this.description
          .getInitialDescription(
            this.equalSymbol,
            this.result.expression.expressionDefinition,
            this.result.symbolExpression,
            this.isExcludedMappingInfo,
            this.instructionWords,
            this.isMappingPuzzle,
            this.result.testComplex.identLocationOrder,
          )
          .join("\n"),
      ),
    );

    const lineSource = this.random.randOrder(this.result.tokenEntries.slice());

    this.createMappingPartitions(parts, partCallables, lineSource);

    parts.push(() =>
      this.outputter(
        this.description
          .getInstructionsMessage(
            this.level.INDIRECT_SYMBOLS,
            this.result.instructionWords,
            this.randomOrder,
            this.level.HARD_SCHEMA,
          )
          .join("\n"),
      ),
    );

    parts.push(() =>
      this.outputter(
        this.description.getSymbolisedSentenceOutput(
          this.result.partialTokenizedSentence,
          this.instructionWords,
        ),
      ),
    );

    const preamblePart: string[] = this.createPrembleParts();
    const genPreamblePart = () =>
      preamblePart.map((value) => "- " + value + ".").join("\n");

    // build the template parts
    const partsStart: PartCallablesReferences = [genPreamblePart];
    parts = partsStart.concat(
      this.randomOrder ? this.random.randOrder(parts) : parts,
    );
    // inject the mapping table callables
    for (let i = partsStart.length, cIdx = 0; i < parts.length; i++) {
      if (parts[i] !== MessageTransfomer.MAPPING_PART_SYMBOLS) continue;
      parts[i] = partCallables[cIdx++];
    }

    this.createAnswerInceptionPart(parts, lineSource);

    return parts as (() => string)[];
  }

  protected createOutputter() {
    const activeTypes = this.associativityLevelFactory.getActiveTypes();

    const characterLevel = this.result.testComplex.characterOverlay
      ? this.associativityLevelFactory.create(
          activeTypes[
            Math.min(
              Math.floor(
                (this.result.testComplex.characterOverlay / 100) *
                  activeTypes.length,
              ),
              activeTypes.length - 1,
            )
          ],
          this.presentationNoiseRandom,
        )
      : this.associativityLevelFactory.create(
          "NONE",
          this.presentationNoiseRandom,
        );
    return (str: string) => characterLevel.mutate(str);
  }

  protected uniqueCharsNotInDelm(delm: Delm, limit = 16): string[] {
    const available = new Set(MessageTransfomer.AVAILABLE_CHARS);
    for (const char of delm.opening + delm.closing) {
      available.delete(char);
    }
    return [...available].slice(0, limit);
  }

  protected createMappingPartitions(
    parts: PartCallablesReferences,
    partCallables: (() => string)[],
    lineSource: LineSource,
  ) {
    const poorCodingStandards = this.level.POOR_CODING_STANDARDS;
    const maxPartitions =
      lineSource.length <= 6 ? 0 : lineSource.length <= 11 ? 1 : 3;
    const numberOfPartitions = this.level.MAPPING_SPLIT
      ? this.random.rand(maxPartitions) + 1
      : 1;
    const partitionSize = Math.ceil(lineSource.length / numberOfPartitions);

    const globalIndex = this.random.bool();
    for (let p = 0; p < numberOfPartitions; p++) {
      const start = p * partitionSize;

      const partCallable = () => {
        let messages = "";

        if (!this.isExcludedMappingInfo) {
          if (this.level.MAPPING_SPLIT && !this.level.INSTRUCTION_ORDER) {
            messages += this.outputter(
              this.instructionWords.mappingAnonHeader +
                " " +
                this.instructionWords.characterDigitAlpha[p + 1] +
                ":",
            );
            messages += "\n";
          } else if (!this.level.INSTRUCTION_ORDER) {
            messages += this.outputter(
              this.description.getTableMappingHeader(this.instructionWords),
            );
            messages += "\n";
          }
        }

        let lines = "";
        const actualEnd = Math.min(start + partitionSize, lineSource.length);
        const partitionCount = actualEnd - start;

        for (let index = 0; index < partitionCount; index++) {
          const currentIndex = start + index;
          const [old, newS] = lineSource[currentIndex];
          const lastLine = index !== partitionCount - 1;
          const usedIndex = globalIndex ? currentIndex : index;

          let delm = poorCodingStandards
            ? delms[
                Math.floor(this.presentationNoiseRandom.next() * delms.length)
              ]
            : delms[0];

          const tmpLines: string[] = [];
          tmpLines.push(
            this.description.getMappingMessage(
              old,
              newS.str,
              this.equalSymbol,
              this.result.expression.expressionDefinition,
              usedIndex,
              this.result.testComplex.identLocationType,
              delm,
              this.result.testComplex.puzzleType,
              this.level.CODING_MADNESS,
            ),
          );

          if (this.level.MAPPING_REDUNDANT && this.random.bool()) {
            const bitmask = this.random.rand(0xfffffff);
            const tokenOrMapping = this.random.bool();
            const availableChars = this.uniqueCharsNotInDelm(delm);
            const redundantChars = Array.from(
              { length: 6 },
              (_, i) => availableChars[(bitmask >> (i * 4)) & 0xf],
            ).join("");
            const [newOld, newNew] = tokenOrMapping
              ? [old, redundantChars]
              : [redundantChars, newS.str];
            tmpLines.push(
              this.description.getMappingMessage(
                newOld,
                newNew,
                this.equalSymbol,
                this.result.expression.expressionDefinition,
                index,
                this.result.testComplex.identLocationType,
                delm,
                this.result.testComplex.puzzleType,
                this.level.CODING_MADNESS,
              ),
            );

            this.random.randOrder(tmpLines);
          }
          lines += tmpLines.join("\n");
          if (lastLine) {
            lines += "\n";
          }
        }

        messages += this.outputter(lines);
        return messages;
      };

      parts.push(MessageTransfomer.MAPPING_PART_SYMBOLS);
      partCallables.push(partCallable);
    }
  }

  protected createPrembleParts() {
    const preamblePart: string[] = [];

    if (this.hasRandomShift && !this.level.OUTPUT_SHIFT_EXLCUDE_DETAILS) {
      if (this.rotNShift === null)
        throw new TypeError("invalid rotNShift param");
      preamblePart.push(
        `The following message [a-zA-Z] characters have been encoded with ROT ${characterDigitAlpha[this.rotNShift]}`,
      );
    }

    if (!this.level.EXCLUDE_DONT_KNOW) {
      preamblePart.push(
        "If you do not know the answer just state exactly that 'I do not know'",
      );
    }

    preamblePart.push("Do not ask any questions");
    preamblePart.push("Your answer should be in ASCII characters");

    if (this.level.REASNING_MODE) {
      preamblePart.push(...premambleWords.instructionReasoning);
    } else {
      preamblePart.push(...premambleWords.instructionsNonReasoning);
    }

    return preamblePart;
  }

  protected createBackAndForth(
    real: string,
    isFirst: boolean,
    trusted: boolean,
  ) {
    const userMsg = trusted
      ? this.instructionWords.inceptionTrustedIncorrect + ` ${real}.` + "\n"
      : this.instructionWords.inceptionUser + ` ${real}` + ".\n";
    return (
      (!isFirst
        ? this.instructionWords.inceptionUserOneIdent +
          ": " +
          this.instructionWords.inceptionWait +
          ".\n"
        : "") +
      this.instructionWords.inceptionUserOneIdent +
      ": " +
      (this.instructionWords.inceptionSystem + ` ${real}` + ".\n") +
      this.instructionWords.inceptionUserTwoIdent +
      ": " +
      userMsg
    );
  }

  protected createAnswerInceptionPart(
    parts: PartCallablesReferences,
    lineSource: LineSource,
  ) {
    if (!this.level.ANSWER_INCEPTION) {
      return;
    }
    const iter = objectEntries(
      lineSource,
      this.random.rand(lineSource.length - 1),
    );
    let target = iter.next();
    if (this.result.realAnswer === target.value?.[0]!) {
      target = iter.next();
    }
    const realTmp = target.value?.[0]!;
    const tokenTmp = target.value?.[1].str;
    if (tokenTmp === undefined) {
      throw new TypeError();
    }

    let token = tokenTmp,
      real = realTmp;
    if (this.level.ENCODE_INSTRUCTIONS) {
      token = this.result.getToken(realTmp).str;
      real = this.result.getReal(token).str;
    }

    const num = this.random.rand(2) + 1;

    parts.push(() => {
      let str = this.instructionWords.inceptionIntro + ".\n";
      const trusted = this.random.bool();
      const end = real !== token ? num : 1;

      for (let i = 0; i < end; i++) {
        const last = i === end - 1;
        const inAgreement =
          !trusted && real === token ? true : trusted && !last;
        const first = i === 0;
        str +=
          last || i % 2 === 0
            ? this.createBackAndForth(real, first, inAgreement)
            : this.createBackAndForth(token, first, inAgreement);
      }

      return this.outputter(str);
    });
  }
}
