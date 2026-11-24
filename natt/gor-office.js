// Skriver natt/prov.docx och natt/prov.pptx — minimala men giltiga zip-arkiv — för provet av
// extractOffice (2026-11-24). Körs en gång: node natt/gor-office.js
const fs = require('fs'); const path = require('path'); const zlib = require('zlib');
function zip(filer) {
  const delar = []; const katalog = []; let pos = 0;
  for (const [namn, text, lagra] of filer) {
    const n = Buffer.from(namn, 'utf8'); const ra = Buffer.from(text, 'utf8');
    const data = lagra ? ra : zlib.deflateRawSync(ra); const crc = zlib.crc32(ra) >>> 0;
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(lagra ? 0 : 8, 8);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(ra.length, 22); h.writeUInt16LE(n.length, 26);
    delar.push(h, n, data);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(lagra ? 0 : 8, 10);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(ra.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(pos, 42);
    katalog.push(c, n); pos += 30 + n.length + data.length;
  }
  const kat = Buffer.concat(katalog); const slut = Buffer.alloc(22);
  slut.writeUInt32LE(0x06054b50, 0); slut.writeUInt16LE(filer.length, 8); slut.writeUInt16LE(filer.length, 10); slut.writeUInt32LE(kat.length, 12); slut.writeUInt32LE(pos, 16);
  return Buffer.concat([...delar, kat, slut]);
}
const w = (t) => `<w:p><w:pPr/><w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`;
const docx = zip([
  ['[Content_Types].xml', '<Types/>', true],
  ['word/document.xml', `<?xml version="1.0"?><w:document xmlns:w="x"><w:body>${w('Quiz Rush Word-prov fungerar.')}${w('Hjärtat har fyra hålrum &amp; två kammare.')}<w:p><w:r><w:t>Delad </w:t></w:r><w:r><w:t>rad.</w:t></w:r></w:p></w:body></w:document>`],
]);
const a = (t) => `<a:p><a:r><a:t>${t}</a:t></a:r></a:p>`;
const bild = (t) => `<?xml version="1.0"?><p:sld xmlns:a="x" xmlns:p="y"><p:cSld><p:spTree><p:sp><p:txBody>${t}</p:txBody></p:sp></p:spTree></p:cSld></p:sld>`;
const pptx = zip([
  ['ppt/slides/slide2.xml', bild(a('Bild två: lungorna.'))],
  ['ppt/slides/slide10.xml', bild(a('Bild tio: sist.'))],
  ['ppt/slides/slide1.xml', bild(a('Bild ett: Quiz Rush PowerPoint-prov.'))],
  // Anteckningen heter 7 men hör till bild 1 enligt _rels — siffran i filnamnet får inte styra.
  ['ppt/notesSlides/notesSlide7.xml', bild(a('Talarens anteckning till bild ett.') + a('1'))],
  ['ppt/slides/_rels/slide1.xml.rels', '<Relationships><Relationship Id="rId2" Type="notesSlide" Target="../notesSlides/notesSlide7.xml"/></Relationships>'],
]);
fs.writeFileSync(path.join(__dirname, 'prov.docx'), docx); fs.writeFileSync(path.join(__dirname, 'prov.pptx'), pptx);
console.log('skrev prov.docx', docx.length, 'och prov.pptx', pptx.length);
