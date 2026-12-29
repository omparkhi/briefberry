import { once } from "node:events";
import { processPdf } from "./pdfOcr.js";
import yauzl from "yauzl";
import { SaxesParser } from "saxes";

const limit = 30000;
const decode = (bytes) => new TextDecoder("utf-8", { fatal: true }).decode(bytes);

async function docx(buffer) {
  const zip = await new Promise((resolve, reject) =>
    yauzl.fromBuffer(buffer, { lazyEntries: true }, (err, file) => err ? reject(err) : resolve(file))
  );
  try {
    if (zip.entryCount > 1000) throw Error();
    const entries = await new Promise((resolve, reject) => {
      const files = new Map();
      zip.on("error", reject);
      zip.on("entry", (entry) => {
        if (files.has(entry.fileName) || entry.isEncrypted() || /vbaProject\.bin$/i.test(entry.fileName)) {
          reject(Error());
          return;
        }
        files.set(entry.fileName, entry);
        zip.readEntry();
      });
      zip.on("end", () => resolve(files));
      zip.readEntry();
    });
    async function readXml(name) {
      const entry = entries.get(name);
      if (!entry || entry.uncompressedSize > 4 * 1024 * 1024) throw Error();
      const stream = await new Promise((resolve, reject) =>
        zip.openReadStream(entry, (err, value) => err ? reject(err) : resolve(value))
      );
      const chunks = [];
      let size = 0;
      for await (const chunk of stream) {
        size += chunk.length;
        if (size > 4 * 1024 * 1024) throw Error();
        chunks.push(chunk);
      }
      return decode(Buffer.concat(chunks));
    }
    const types = await readXml("[Content_Types].xml");
    if (!types.includes("wordprocessingml.document.main+xml")) throw Error();
    const parser = new SaxesParser({ xmlns: true });
    let reading = false;
    let text = "";
    parser.on("doctype", () => { throw Error(); });
    parser.on("opentag", ({ local, uri }) => {
      reading = local === "t" && /\/wordprocessingml\/(2006\/)?main$/.test(uri);
    });
    parser.on("text", (value) => { if (reading) text += value; });
    parser.on("closetag", ({ local }) => {
      reading = false;
      if (["p", "tab", "br"].includes(local)) text += " ";
    });
    parser.write(await readXml("word/document.xml")).close();
    return text;
  } finally {
    zip.close();
  }
}

async function request(message) {
  const reply = once(process, "message");
  process.send(message);
  return (await reply)[0];
}

try {
  const [workerData] = await once(process, "message");
  const buffer = Buffer.from(workerData.bytes);
  let result;
  if (workerData.type === "pdf") {
    result = await processPdf(buffer, workerData.config, {
      plan: (rows) => request({ plan: rows }),
      start: (page) => request({ start: page }),
      result: (row) => process.send({ row }),
    });
  } else {
    const raw = workerData.type === "docx" ? await docx(buffer) : decode(buffer);
    if (/[\x00-\x08\x0b\x0e-\x1f]/.test(raw) || (workerData.type === "txt" && /^(%PDF-|PK\x03)/.test(raw))) throw Error();
    const text = raw.replace(/\s+/g, " ").trim();
    result = { text: text.slice(0, limit), truncated: text.length > limit };
  }
  process.send({ result, usage: process.resourceUsage() });
} catch {
  process.send(null);
} finally {
  process.disconnect();
}
