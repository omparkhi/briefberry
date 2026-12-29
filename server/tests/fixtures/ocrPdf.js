import { createCanvas } from "@napi-rs/canvas";
import { deflateSync } from "node:zlib";

export function reference(page) {
  return [
    "Briefberry Company Profile",
    "Page " + page + " Business Services",
    "Our team builds software for sales teams.",
    "We help local businesses find new customers.",
    "Product research and sales planning",
    "Customer support is available every day.",
  ];
}

function scan(page, low) {
  const canvas = createCanvas(1200, 1600);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 1200, 1600);
  ctx.fillStyle = low ? "#fefefe" : "black";
  ctx.font = low ? "2px Arial" : "40px Arial";
  reference(page).forEach((line, i) => ctx.fillText(line, 70, 150 + i * 96));
  const raw = ctx.getImageData(0, 0, 1200, 1600).data;
  const gray = Buffer.alloc(1200 * 1600);
  for (let i = 0; i < gray.length; i++) gray[i] = raw[i * 4];
  canvas.width = canvas.height = 1;
  return deflateSync(gray).toString("latin1");
}

export function makePdf(types, encrypted = false) {
  const objects = ["<< /Type /Catalog /Pages 2 0 R >>", "", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  const add = (object) => objects.push(object);
  const stream = (fields, data) => add(`<< ${fields} /Length ${data.length} >>\nstream\n${data}\nendstream`);
  const pages = types.map((type, i) => {
    const image = ["scan", "low", "mixed", "large"].includes(type)
      ? stream("/Type /XObject /Subtype /Image /Width 1200 /Height 1600 /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode", scan(i + 1, type === "low")) : null;
    const text = type === "native" ? reference(i + 1).join(" ") : type === "mixed" ? reference(i + 1)[0] : "";
    const commands = (image ? "q 432 0 0 576 0 0 cm /Scan Do Q\n" : "") +
      (text ? `BT /F1 4 Tf 10 550 Td (${text}) Tj ET` : "");
    const contents = stream("", commands);
    return add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${type === "large" ? "6000 6000" : "432 576"}] /Resources << /Font << /F1 3 0 R >> ${image ? "/XObject << /Scan " + image + " 0 R >>" : ""} >> /Contents ${contents} 0 R >>`) + " 0 R";
  });
  objects[1] = `<< /Type /Pages /Count ${pages.length} /Kids [${pages.join(" ")}] >>`;
  const encrypt = encrypted ? "/Encrypt " + add("<< /Filter /Standard /V 1 /R 2 /O <" + "01".repeat(32) + "> /U <" + "02".repeat(32) + "> /P -4 >>") + " 0 R /ID [<01020304><01020304>]" : "";
  let file = "%PDF-1.4\n";
  let table = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  objects.forEach((object, i) => {
    table += String(file.length).padStart(10, "0") + " 00000 n \n";
    file += `${i + 1} 0 obj\n${object}\nendobj\n`;
  });
  return Buffer.from(file + table + `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R ${encrypt} >>\nstartxref\n${file.length}\n%%EOF`, "latin1");
}
