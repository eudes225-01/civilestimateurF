// src/lib/xlsx.js — classeur Excel minimal (une feuille), sans dépendance : ZIP non compressé + XML.
const enc = new TextEncoder()
const TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (b) => {
  let c = 0xffffffff
  for (const x of b) c = TABLE[(c ^ x) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const octets = (...champs) => {
  const out = []
  champs.forEach(([v, n]) => { for (let i = 0; i < n; i++) out.push((v >>> (8 * i)) & 0xff) })
  return Uint8Array.from(out)
}

function zip(fichiers) {
  const corps = [], index = []
  let pos = 0
  for (const [nom, texte] of fichiers) {
    const n = enc.encode(nom), d = enc.encode(texte)
    const commun = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x21, 2], [crc32(d), 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]]
    const local = octets([0x04034b50, 4], ...commun)
    index.push(octets([0x02014b50, 4], [20, 2], ...commun, [0, 2], [0, 2], [0, 2], [0, 4], [pos, 4]), n)
    corps.push(local, n, d)
    pos += local.length + n.length + d.length
  }
  const taille = index.reduce((s, x) => s + x.length, 0)
  const fin = octets([0x06054b50, 4], [0, 2], [0, 2], [fichiers.length, 2], [fichiers.length, 2], [taille, 4], [pos, 4], [0, 2])
  const tout = [...corps, ...index, fin]
  const res = new Uint8Array(tout.reduce((s, x) => s + x.length, 0))
  let i = 0
  for (const x of tout) { res.set(x, i); i += x.length }
  return res
}

const xml = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const NS = 'http://schemas.openxmlformats.org'

/** `lignes` : tableau de lignes ; un nombre donne une cellule numérique, le reste du texte. */
export function creerXlsx(lignes, { feuille = 'DQE', largeurs = [] } = {}) {
  const cellule = (v) => {
    if (typeof v === 'number' && Number.isFinite(v)) return `<c s="1"><v>${v}</v></c>`
    return v === '' || v == null ? '<c/>' : `<c t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`
  }
  const cols = largeurs.length ? `<cols>${largeurs.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : ''
  return zip([
    ['[Content_Types].xml', `${X}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ['_rels/.rels', `${X}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${X}<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships"><sheets><sheet name="${xml(feuille)}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${NS}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${X}<styleSheet xmlns="${NS}/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf numFmtId="4" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ['xl/worksheets/sheet1.xml', `${X}<worksheet xmlns="${NS}/spreadsheetml/2006/main">${cols}<sheetData>${lignes.map((l) => `<row>${l.map(cellule).join('')}</row>`).join('')}</sheetData></worksheet>`],
  ])
}
