import { WordSelector } from "../domain/wordsgen";
import { mulberry32 } from "../infra/random.js";

export function getRandomSelection(
  input: string[],
  count = 10,
  seed = 12345,
): string[] {
  const rand = mulberry32(seed);
  const selector = new WordSelector(rand);
  return selector.select(input, count);
}
