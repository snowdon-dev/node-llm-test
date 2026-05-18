import { IMappingTransfomer } from "../IMappingTransfomer.js";
import { ISymbols } from "../interface.js";
import { IRandom } from "../IRandom.js";
import { PuzzleContext } from "../models/PuzzleContext.js";
import { ContextSource } from "../reader/ContextSource.js";
import { SymbolManagerOpts } from "../reader/interface.js";
import { SymbolManager } from "../reader/SymbolManager.js";

export class MappingTransformer implements IMappingTransfomer {
  constructor(
    private readonly random: IRandom,
    private readonly opts: SymbolManagerOpts,
  ) {}

  public create(context: PuzzleContext, depth: number, placementIdx: number) {
    const source = new ContextSource(context);
    const symbols = SymbolManager.New(this.random, source, this.opts);
    const symResult = symbols.run(placementIdx);

    const { totalSymbols, tokens, wordsSeqs } = symResult;
    const count = totalSymbols.length;
    const maxTokenIdx = tokens.length - 1;

    const tokenMap: Record<string, ISymbols> = Object.create(null);
    const realMap: Record<string, ISymbols> = Object.create(null);
    const tokenEntries: [string, ISymbols][] = new Array(count);
    //const realEntries: [string, ISymbols][] = new Array(count);

    for (let i = 0; i < count; i++) {
      const symbolObj = totalSymbols[i];
      const tokenObj = tokens[maxTokenIdx - i];

      tokenEntries[i] = [symbolObj.str, tokenObj];
      tokenMap[symbolObj.str] = tokenObj;

      //realEntries[i] =
      realMap[tokenObj.str] = symbolObj;
    }

    const createGetter = (baseMap: Readonly<Record<string, ISymbols>>) => {
      if (depth <= 1) {
        return (str: string) => baseMap[str];
      }

      const fastCache: Record<string, ISymbols> = Object.create(null);
      const keys = Object.keys(baseMap);
      const len = keys.length;
      for (let i = 0; i < len; i++) {
        const key = keys[i];
        let obj = baseMap[key];
        for (let n = 1; n < depth; n++) {
          if (obj) {
            obj = baseMap[obj.str];
          }
        }
        if (obj) {
          fastCache[key] = obj;
        }
      }

      return (str: string) => fastCache[str];
    };

    return {
      tokenEntries,
      wordsSeqs,
      tokenMap,
      realMap,
      getToken: createGetter(tokenMap),
      getReal: createGetter(realMap),
    };
  }
}
