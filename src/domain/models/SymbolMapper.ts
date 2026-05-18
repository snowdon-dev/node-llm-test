import {
  SymbolTypeOptions,
  SymbolExpression,
  SymbolRaw,
} from "../interface.js";

export interface SymbolMapper<
  T extends SymbolTypeOptions,
> extends SymbolExpression<T> {
  mapper: (w: SymbolRaw) => SymbolRaw;
}
