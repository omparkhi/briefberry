// Benchmark guard preloaded in both the parser process and its Node worker threads.
const blocked = () => { throw new Error("Network disabled for OCR verification"); };
require("node:net").Socket.prototype.connect = blocked;
globalThis.fetch = blocked;
