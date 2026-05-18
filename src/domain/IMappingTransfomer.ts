import { ISymbols } from "./interface.js";
import { PuzzleContext } from "./models/PuzzleContext.js";

export interface IMappingTransfomer {
  create(
    context: PuzzleContext,
    depth: number,
    placementIdx: number,
  ): {
    wordsSeqs: ISymbols[];
    tokenMap: Record<string, ISymbols>;
    realMap: Record<string, ISymbols>;
    tokenEntries: [string, ISymbols][];
    getToken: (str: string) => ISymbols;
    getReal: (str: string) => ISymbols;
  };
}
