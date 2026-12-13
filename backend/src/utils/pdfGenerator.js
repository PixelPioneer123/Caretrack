// Minimal dependency-free PDF generator for plain-text patient reports.
// Uses the built-in PDF Helvetica font; non-WinAnsi characters are replaced safely.
const escapePdfText = (value) => String(value ?? "")
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");

const wrapLine = (value, maxLength = 92) => {
    const words = String(value ?? "").split(/\s+/);
    const lines = [];
    let current = "";
    for (const word of words) {
        if (!word) continue;
        if ((current + (current ? " " : "") + word).length > maxLength && current) {
            lines.push(current);
            current = word;
        } else {
            current += (current ? " " : "") + word;
        }
    }
    if (current) lines.push(current);
    return lines.length ? lines : [""];
};

const createPdf = (inputLines) => {
    const lines = inputLines.flatMap(line => wrapLine(line));
    const pages = [];
    for (let i = 0; i < lines.length; i += 48) pages.push(lines.slice(i, i + 48));
    if (!pages.length) pages.push(["Chronic Care Management System"]);

    const objects = [];
    const addObject = (body) => { objects.push(body); return objects.length; };
    const catalogId = addObject("");
    const pagesId = addObject("");
    const fontId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
    const pageIds = [];

    for (const pageLines of pages) {
        const commands = ["BT", "/F1 10 Tf", "50 790 Td", "14 TL"];
        pageLines.forEach((line, index) => {
            if (index > 0) commands.push("T*");
            commands.push(`(${escapePdfText(line)}) Tj`);
        });
        commands.push("ET");
        const stream = commands.join("\n");
        const streamId = addObject(`<< /Length ${Buffer.byteLength(stream, "ascii")} >>\nstream\n${stream}\nendstream`);
        const pageId = addObject(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${streamId} 0 R >>`);
        pageIds.push(pageId);
    }

    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

    let pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
    const offsets = [0];
    objects.forEach((object, index) => {
        offsets.push(Buffer.byteLength(pdf, "binary"));
        pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    });
    const xrefOffset = Buffer.byteLength(pdf, "binary");
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i < offsets.length; i++) pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
    return Buffer.from(pdf, "binary");
};

module.exports = { createPdf };
