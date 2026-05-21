#!/usr/bin/env node
import { createInterface, Interface } from "readline";
import { join, dirname, resolve, extname } from "path";
import { tmpdir } from "os";
import {
  createWriteStream,
  existsSync,
  readFileSync,
  WriteStream,
  lstatSync,
} from "fs";
import { program } from "commander";
import inquirer, { type Question } from "inquirer";
import { finished } from "stream/promises";
import { module_version } from "../config.js";
import { IPuzzleResult, Puzzle, levelMax } from "..";
import { getRandomSelection, getRandomWords } from "..";
import {
  readConfig,
  setConfigValue,
  unsetConfigValue,
  normalizeKey,
  VALID_KEYS,
  getConfigPath,
} from "./config.js";

const debug = process.env.APP_DEBUG ? true : false;

const logger = {
  i: 0,
  timer(msg?: string) {
    if (!debug) return () => {};
    const label = `${this.i++}${msg ? " - " + msg : ""}`;
    console.time(label);
    return () => console.timeEnd(label);
  },
  debug(...msg: string[]) {
    if (!debug) return;
    console.debug(...msg);
  },
};

const closeAppStartTimer = logger.timer("node-llm-test app start");

// TODO: allow writing a schemma and calling the API
program
  .name("llmtest")
  .description(
    "Generate tests to evaluate the intelligence modes of large language models.",
  )
  .option("--number <number>", "The number of words in the wordlist")
  .option("--write [filepath]", "Write to a temporary file or the target path")
  .option("--level <integer>", `Features enabled 0=none ${levelMax}=all`)
  .option("--seed <integer>", "A seed to preserve reproducibility")
  .option("--no-print", "Do not print the output for the LLM")
  .option("--no-answer", "Do not wait for input on stdin")
  .option(
    "--answer <string>",
    "Instead of printing a test, check the given answer",
  )
  .option(
    "--excludeinfo",
    "Exclude any extra information that should not be shown to the LLM from being printed",
  )
  .option("-i, --interactive", "Run in interactive mode")
  .option("--wordlist-file <filepath>", "Load wordlist from a file")
  .option("--verbose", "Print more details about the test")
  .action(run);

program
  .command("wordsgen")
  .description("Generate a wordlist compatible file")
  .option("--number <integer>", "The number of words to generate", "300")
  .action(async (options) => {
    const num = parseInt(options.number);
    if (Number.isNaN(num)) {
      console.error("Error: --number must be a valid integer");
      closeProcess(1);
    }

    try {
      const words = await getRandomWords(num);
      console.log(JSON.stringify(words));
      closeProcess();
    } catch (err) {
      console.error("Error:", (err as Error).message);
      closeProcess(1);
    }
  });

program
  .command("version")
  .description("Print the version")
  .action(() => {
    console.log("node-llm-test@" + module_version);
    closeProcess();
  });

const configCmd = program.command("config").description("Manage configuration");

configCmd
  .command("get")
  .description("Get a config value")
  .argument("[key]", "Config key to get (omit to show all)")
  .action(async (key) => {
    const config = readConfig();
    if (key) {
      const normalized = normalizeKey(key);
      if (!normalized) {
        console.error(
          `Unknown config key "${key}". Valid keys: ${VALID_KEYS.join(", ")}`,
        );
        process.exit(1);
      }
      if (normalized in config) {
        console.log((config as any)[normalized]);
      }
    } else {
      console.log(JSON.stringify(config, null, 2));
    }
    process.exit(0);
  });

configCmd
  .command("set")
  .description("Set a config value")
  .argument("<key>", "Config key")
  .argument("<value>", "Config value")
  .action(async (key, value) => {
    const config = setConfigValue(key, value);
    console.log(
      `Set ${key} to ${JSON.stringify((config as any)[normalizeKey(key)!])}`,
    );
    process.exit(0);
  });

configCmd
  .command("unset")
  .description("Remove a config value")
  .argument("<key>", "Config key to remove")
  .action(async (key) => {
    const config = unsetConfigValue(key);
    const normalized = normalizeKey(key)!;
    if (normalized in config) {
      // shouldn't happen since unsetConfigValue already removed it and wrote
      console.error(`Failed to unset ${key}`);
      process.exit(1);
    }
    console.log(`Unset ${key}`);
    process.exit(0);
  });

configCmd
  .command("list")
  .description("List all config values")
  .action(async () => {
    const config = readConfig();
    console.log(JSON.stringify(config, null, 2));
    process.exit(0);
  });

configCmd
  .command("path")
  .description("Print the config file path")
  .action(async () => {
    console.log(getConfigPath());
    process.exit(0);
  });

program.parse(process.argv);

interface IAnswers {
  number: number;
  write: boolean;
  level: number;
  seed?: number;
  print: boolean;
  wordlistFile?: string;
  answer?: string;
  noAnswer: boolean;
  verbose: boolean;
  excludeinfo: boolean;
}

async function run(options: any) {
  const closeAppStartup = logger.timer("node-llm-test app startup timer");
  const {
    number,
    write,
    level,
    seed,
    print,
    wordlistFile,
    answer,
    noAnswer,
    verbose,
    excludeinfo,
  } = await readAnswers(options);

  const targetFilePath: string | null = write ? findWritePath(write) : null;
  const seedToUse =
    seed === undefined ? Math.floor(Math.random() * (2 ** 31 - 1)) : seed;
  const englishWords = await readWordList(seedToUse, number, wordlistFile);

  closeAppStartup();

  let puzzle: Puzzle, result: IPuzzleResult;
  try {
    const closeResultTimer = logger.timer("node-llm-test result timer");
    puzzle = Puzzle.New(seedToUse, level, englishWords);
    result = puzzle.result();
    closeResultTimer();
  } catch (e) {
    if (e instanceof TypeError) {
      console.error(e.message);
      closeProcess(1);
    }
    throw e;
  }

  let writerFn: (...outs: string[]) => void = console.log;
  let msg = "";
  let writeStream: WriteStream | null = null;
  if (targetFilePath) {
    msg += "Writing the test to the file:\n" + targetFilePath + "\n\n";
    writeStream = createWriteStream(targetFilePath, {
      flags: "a",
    });
    writeStream.on("error", (err) => {
      console.error("Error writing to file:", err);
      closeProcess(1);
    });
    writerFn = function (...outs: string[]) {
      const lws = writeStream;
      if (lws === null) {
        throw new Error("Unexpected failure");
      }
      outs.forEach((line) => {
        lws.write(line);
      });
      lws.write("\n");
    };
  }

  const endWriteStream = async () => {
    if (writeStream === null) return;
    writeStream.end();
    await finished(writeStream);
    writeStream = null;
    closeProcess();
  };
  if (writeStream !== null) {
    process.on("SIGINT", endWriteStream);
    process.on("SIGTERM", endWriteStream);
  }

  if (print) {
    const closePrintTimer = logger.timer("node-llm-test print");
    puzzle.print(result, writerFn);
    closePrintTimer();
  }

  if (writeStream !== null) {
    writeStream.end();
    await finished(writeStream);
    writeStream = null;
    process.off("SIGINT", endWriteStream);
    process.off("SIGTERM", endWriteStream);
  }

  console.log("\n---- do not copy the following into the LLM\n" + msg);

  if (verbose) {
    printEffectiveConfig(options, {
      number,
      write,
      level,
      seed,
      print,
      wordlistFile,
      answer,
      noAnswer,
      verbose,
      excludeinfo,
    });

    console.log("expression: ", JSON.stringify(result.expression, null, 1));
    console.log(
      "symbol expression: ",
      JSON.stringify(result.symbolExpression, null, 1),
    );
    console.log("level: " + level);
    console.log("wordcount: " + englishWords.length);
    console.log("seed: " + seedToUse);
  }

  if (!excludeinfo) {
    console.log(puzzle.printWork(result));
  }

  if (noAnswer) {
    closeProcess();
  }

  if (typeof answer === "string") {
    checkAnswerSync(puzzle, result, answer);
    closeProcess();
  }

  let rl: Interface | null = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  function closeSdInterface() {
    if (rl === null) return;
    rl.close();
    rl = null;
  }
  process.on("SIGINT", closeSdInterface);
  process.on("SIGTERM", closeSdInterface);

  await checkAnswer(rl, puzzle, result);
  closeProcess();
}

function closeProcess(code: number = 0): never {
  closeAppStartTimer();
  process.exit(code);
}

function getCorrectMessage() {
  return "✅ Correct!";
}

function getPossibleMessage(
  result: IPuzzleResult,
  answer: ReturnType<Puzzle["answer"]>,
) {
  return (
    "The answer completes the alphabet, but was not the expected result.\n" +
    "It may be correct if it works in the original sentence,\n" +
    `The correct token was: "${result.correctAnswer}"\n` +
    `The correct word was: "${answer.possibleReal?.str}"`
  );
}

function getIncorrectMessage(result: IPuzzleResult) {
  return `❌ Incorrect. The correct token was: "${result.correctAnswer}"`;
}

function checkAnswerSync(
  puzzle: Puzzle,
  result: IPuzzleResult,
  answerIn: string,
) {
  const answer = puzzle.answer(result, answerIn.trim());
  console.log("\n--- The answer check\n");
  console.log("Your provided answer: " + answerIn + "\n");
  if (answer.exact) {
    console.log(getCorrectMessage());
    closeProcess();
  } else if (answer.possible) {
    console.log(getPossibleMessage(result, answer));
    closeProcess();
  } else {
    console.log(getIncorrectMessage(result));
    closeProcess(2);
  }
}

async function checkAnswer(
  rl: Interface,
  puzzle: Puzzle,
  result: IPuzzleResult,
): Promise<boolean> {
  let correct = false;
  while (!correct) {
    console.log("\n--- Waiting to check answer...\n");
    console.log("Enter the missing symbolised words(s):");
    const answerIn = await new Promise<string>((resolve) => {
      rl.question("Your answer: ", resolve);
    });
    console.log("\n");
    const answerStr = answerIn.trim();
    if (answerStr === "") {
      continue;
    }
    const answer = puzzle.answer(result, answerStr);
    if (answer.exact) {
      console.log(getCorrectMessage());
      correct = true;
    } else if (answer.possible) {
      console.log(getPossibleMessage(result, answer));
      correct = true;
    } else {
      console.log(getIncorrectMessage(result));
    }
  }
  return true;
}

async function readAnswers(options: any): Promise<IAnswers> {
  const config = readConfig();

  let answers: IAnswers = {
    number:
      options.number !== undefined
        ? parseInt(options.number, 10)
        : (config.number ?? 0),
    write: options.write !== undefined ? options.write : config.write,
    level:
      options.level !== undefined
        ? parseInt(options.level, 10)
        : (config.level ?? 0),
    seed: options.seed ? parseInt(options.seed, 10) : undefined,
    print:
      options.print && typeof options.answer !== "string" && !config.noPrint,
    wordlistFile: options.wordlistFile ?? config.wordlistFile,
    answer: typeof options.answer === "string" ? options.answer : undefined,
    noAnswer: options.answer === false,
    verbose: options.verbose === true || config.verbose === true,
    excludeinfo: options.excludeinfo === true || config.excludeinfo === true,
  };

  if (typeof answers.answer === "string") {
    if (options.interactive) {
      console.error("--interactive option and answer options are incompatible");
      closeProcess(1);
    }
    if (answers.write) {
      console.error("--write option and answer options are incompatible");
      closeProcess(1);
    }
  }

  return {
    ...answers,
    ...(options.interactive ? await readInteractiveArgs(answers) : {}),
  };
}

async function readInteractiveArgs(answers: IAnswers) {
  const questions: Question[] = [
    {
      type: "input",
      name: "number",
      message: "Enter the number of words in the wordlist:",
      default: answers.number,
      validate: (value: string) => {
        const num = parseInt(value, 10);
        if (Number.isNaN(num)) {
          return "Please enter a valid integer.";
        }
        return true;
      },
      filter: (value: string) => parseInt(value, 10),
    },
    {
      type: "confirm",
      name: "writeToFile",
      message: "Write to a file?",
      default: !!answers.write,
    },
    {
      type: "input",
      name: "write",
      message: "Enter the file path (or leave blank for a temporary file):",
      when: (answers) => answers.writeToFile,
      default: typeof answers.write === "string" ? answers.write : "",
    },
    {
      type: "input",
      name: "level",
      message: `Enter the level (0-${levelMax}):`,
      default: answers.level,
      validate: (value: string) => {
        const num = parseInt(value, 10);
        if (Number.isNaN(num) || num < 0 || num > levelMax) {
          return `Please enter an integer between 0 and ${levelMax}.`;
        }
        return true;
      },
      filter: (value: string) => parseInt(value, 10),
    },
    {
      type: "input",
      name: "seed",
      message: "Enter a seed (or leave blank for a random seed):",
      default: answers.seed,
      validate: (value: string) => {
        if (value === "") return true;
        const num = parseInt(value, 10);
        if (Number.isNaN(num) || num < 0 || num > 2 ** 31 - 1) {
          return `Please enter an integer between 0 and ${2 ** 31 - 1}.`;
        }
        return true;
      },
      filter: (value: string) =>
        value === "" ? undefined : parseInt(value, 10),
    },
    {
      type: "confirm",
      name: "print",
      message: "Do not print the output for the LLM?",
      default: answers.print,
    },
    {
      type: "input",
      name: "wordlistFile",
      message:
        "Enter the path to a wordlist file (or leave blank to use default):",
      default: answers.wordlistFile,
    },
  ];

  return await inquirer.prompt(questions);
}

function findWritePath(write: any): string | null {
  const fileName = `sd_llmtest_${Date.now()}.txt`;
  if (typeof write === "string" && write.length > 0) {
    let tmpPath = resolve(write);
    const parentDir = dirname(tmpPath);
    const hasParent = existsSync(parentDir);
    if (!hasParent) {
      console.error("Invalid write target - create the parent directory");
      process.exit(1);
    }
    if (existsSync(tmpPath)) {
      if (lstatSync(tmpPath).isDirectory()) {
        tmpPath = join(tmpPath, fileName);
      } else {
        console.error("File already exists at the given path: " + tmpPath);
        process.exit(1);
      }
    }

    return tmpPath;
  } else {
    const tempDir = tmpdir();
    return join(tempDir, fileName);
  }
}

function printEffectiveConfig(options: any, answers: IAnswers): void {
  const config = readConfig();

  const fields: { key: string; effective: any; fromCli: boolean; cfg: any }[] =
    [
      {
        key: "number",
        effective: answers.number,
        fromCli: options.number !== undefined,
        cfg: config.number,
      },
      {
        key: "level",
        effective: answers.level,
        fromCli: options.level !== undefined,
        cfg: config.level,
      },
      {
        key: "wordlist-file",
        effective: answers.wordlistFile,
        fromCli: options.wordlistFile !== undefined,
        cfg: config.wordlistFile,
      },
      {
        key: "write",
        effective: answers.write,
        fromCli: options.write !== undefined,
        cfg: config.write,
      },
      {
        key: "no-print",
        effective: !answers.print,
        fromCli: options.print === false,
        cfg: config.noPrint,
      },
      {
        key: "verbose",
        effective: answers.verbose,
        fromCli: options.verbose === true,
        cfg: config.verbose,
      },
      {
        key: "excludeinfo",
        effective: answers.excludeinfo,
        fromCli: options.excludeinfo === true,
        cfg: config.excludeinfo,
      },
    ];

  console.log("--- effective configuration ---");
  for (const f of fields) {
    const source = f.fromCli
      ? "CLI"
      : f.cfg !== undefined
        ? "config"
        : "default";
    console.log(`  ${f.key}: ${JSON.stringify(f.effective)} (${source})`);
  }
}

async function readWordList(
  seedToUse: number,
  number?: number,
  wordlistFile?: string,
): Promise<string[]> {
  let englishWords: string[];
  if (number === 0) return Promise.resolve([]);
  if (wordlistFile) {
    try {
      const fileExtension = extname(wordlistFile).toLowerCase();
      let fileContent = readFileSync(wordlistFile, "utf-8");
      console.log(fileContent);

      if (fileExtension === ".json") {
        const jsonData = JSON.parse(fileContent);
        try {
          if (
            Array.isArray(jsonData) &&
            jsonData.every((item) => typeof item === "string")
          ) {
            englishWords = jsonData;
          } else {
            console.error(
              "JSON file does not contain a valid array of strings.",
            );
            process.exit(1);
          }
        } catch (jsonError) {
          console.error(
            `Error parsing JSON wordlist file: ${(jsonError as Error).message}`,
          );
          process.exit(1);
        }
      } else {
        englishWords = fileContent.split(/\s+/).filter(Boolean);
      }
  
      englishWords = getRandomSelection(
        englishWords,
        number,
        seedToUse,
      );

      if (englishWords.length === 0) {
        console.error(
          "The provided wordlist file is empty or contains no valid words.",
        );
        closeProcess(1);
      }
      return englishWords;
    } catch (error) {
      console.error(`Error reading wordlist file: ${(error as Error).message}`);
      closeProcess(1);
    }
  } else {
    return await getRandomWords(number, seedToUse);
  }
}
