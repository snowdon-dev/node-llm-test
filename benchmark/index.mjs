import { Bench } from "tinybench";
import { Puzzle } from "../dist/index.js";
import packageData from "../package.json" with { type: "json" };

const bench = new Bench({ name: "simple benchmark", time: 10_000 });

const wordsTmp = Array.from({ length: 600 }).map((_, i) => String(i));

// warm cache
void Puzzle.New(1, 5247, wordsTmp).result();
Array.from({ length: 1000 }).forEach(() => Puzzle.New(1, 23423, [wordsTmp]));

const puzzle = Puzzle.New(1, 5247, wordsTmp);

bench
  .add("Empty list, zero level", () => {
    Puzzle.New(1, void 0, []).result();
  })
  .add("Empty list, high level", () => {
    Puzzle.New(1, 5247, []).result();
  })
  .add("Large list, zero level", () => {
    Puzzle.New(1, void 0, wordsTmp).result();
  })
  .add("Large list, high level", () => {
    Puzzle.New(1, 5247, wordsTmp).result();
  })
  .add("Large list cycle", () => {
    puzzle.result();
  });

await bench.run();

console.log(packageData.name, packageData.version);
console.table(bench.table());

/*
node-llm-test 0.18.0
┌─────────┬──────────────────────────┬──────────────────┬───────────────────┬────────────────────────┬────────────────────────┬─────────┐
│ (index) │ Task name                │ Latency avg (ns) │ Latency med (ns)  │ Throughput avg (ops/s) │ Throughput med (ops/s) │ Samples │
├─────────┼──────────────────────────┼──────────────────┼───────────────────┼────────────────────────┼────────────────────────┼─────────┤
│ 0       │ 'Empty list, zero level' │ '10593 ± 0.15%'  │ '9899.0 ± 167.00' │ '98684 ± 0.02%'        │ '101020 ± 1706'        │ 944045  │
│ 1       │ 'Empty list, high level' │ '141483 ± 0.18%' │ '133583 ± 2093.0' │ '7247 ± 0.08%'         │ '7486 ± 117'           │ 70680   │
│ 2       │ 'Large list, zero level' │ '110664 ± 0.18%' │ '103733 ± 1982.0' │ '9309 ± 0.08%'         │ '9640 ± 185'           │ 90364   │
│ 3       │ 'Large list, high level' │ '559576 ± 0.25%' │ '529102 ± 8635.0' │ '1820 ± 0.16%'         │ '1890 ± 31'            │ 17871   │
│ 4       │ 'Large list cycle'       │ '657745 ± 0.39%' │ '621849 ± 19888'  │ '1552 ± 0.18%'         │ '1608 ± 52'            │ 15204   │
└─────────┴──────────────────────────┴──────────────────┴───────────────────┴────────────────────────┴────────────────────────┴─────────┘
*/
