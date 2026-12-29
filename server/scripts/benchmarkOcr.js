import { fork } from "node:child_process";
import { fileURLToPath } from "node:url";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import app from "../src/app.js";
import { superviseParser } from "../src/modules/business-profile/ocrBudget.js";
import { makePdf, reference } from "../tests/fixtures/ocrPdf.js";

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const endpoint = `http://127.0.0.1:${server.address().port}/api/v1/health`;
const words = (text) => text.toLowerCase().match(/[a-z0-9]+/g) || [];
function accuracy(expected, actual) {
  const a = words(expected), b = words(actual);
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (const x of a) {
    const next = [prev[0] + 1];
    b.forEach((y, j) => next.push(Math.min(next[j] + 1, prev[j + 1] + 1, prev[j] + Number(x !== y))));
    prev = next;
  }
  return 100 * (1 - prev.at(-1) / a.length);
}

async function run(types) {
  const bytes = makePdf(types);
  const latencies = [];
  let done = false, usage, initMs;
  const start = performance.now();
  const child = fork(new URL("../src/modules/business-profile/documentParser.js", import.meta.url), {
    env: {}, serialization: "advanced",
    execArgv: ["--max-old-space-size=192", "--require", fileURLToPath(new URL("../tests/fixtures/offline.cjs", import.meta.url))],
  });
  const probe = (async () => {
    while (!done) {
      const t = performance.now();
      const res = await fetch(endpoint);
      if (!(await res.json()).success) throw Error("Health probe failed");
      latencies.push(performance.now() - t);
      await sleep(100);
    }
  })();
  try {
    const result = await superviseParser(child, { type: "pdf", bytes }, {
      acquire: async () => () => {},
      onMetrics: (m) => { initMs ??= m.initMs; usage ??= m.usage; },
    });
    const total = performance.now() - start;
    done = true;
    await probe;
    latencies.sort((a, b) => a - b);
    console.log(JSON.stringify({ types, initMs, total, avg: total / types.length,
      ocrMs: result.ocrMs, attempted: result.ocrPages, issues: result.issues,
      cpuPercent: (usage.userCPUTime + usage.systemCPUTime) / (10 * total),
      peakKiB: usage.maxRSS, probes: latencies.length, p95: latencies[Math.floor(latencies.length * .95)],
      max: latencies.at(-1), accuracy: accuracy(types.map((_, i) => reference(i+1).join(" ")).join(" "), result.text) }));
  } finally { done = true; }
}
try {
  for (const n of [1, 5, 10]) await run(Array(n).fill("scan"));
  await run(["native", "scan", "native", "scan"]);
} finally { server.close(); }
