import { Bench } from "tinybench";

const wordsTmp = Array.from({ length: 600 }).map((_, i) => String(i));

const entries = wordsTmp.entries().map((cur) => ([[cur[0]], cur[1]]));
const obj = wordsTmp.entries().reduce((ac, cur) => {
  ac[cur[0]] = cur[1]
  return ac
}, {});

function* objectEntries(
  entries,
  startPos = 0,
) {
  let i = startPos;
  yield entries[i]
  yield entries[(i + 1) % entries.length]
}

const bench = new Bench({ name: "simple benchmark", time: 10_000 });

bench
  .add("iteractor", () => {
    const iter = objectEntries(entries);
    iter.next();
    iter.next();
  })
  .add("objectEntries", () => {
    const iter = objectEntries(entries);
    iter.next();
    iter.next();
  })
  .add("simple access", () => {
    entries[i]
    entries[(i + 1) % entries.length]
  })
  //.add(".entries()", () => {
  //  const iter = obj.entries();
  //  void iter.next();
  //  void iter.next();
  //})

await bench.run();
console.table(bench.table());
