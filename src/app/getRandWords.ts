export { getRandomSelection } from "./randomSelection.js";

import { WordSelector } from "../domain/wordsgen";
import { FileDictionaryRepository } from "../infra/fileWordRepo.js";
import { mulberry32 } from "../infra/random.js";

export async function getRandomWords(
  count = 10,
  seed = 12345,
): Promise<string[]> {
  const repo = new FileDictionaryRepository();
  const words = await repo.getAllWords();

  const rand = mulberry32(seed);
  const selector = new WordSelector(rand);
  return selector.select(words, count);
}
