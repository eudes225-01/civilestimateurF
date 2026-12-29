import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exportPdfLegacy } from './pdfLegacy.js'

test('le PDF local conserve les totaux sans mention « montant indicatif »', async () => {
  const doc = await exportPdfLegacy({
    proj: { titre: 'Villa test', entreprise: 'ArchiNova' },
    totaux: {}, brand: { color: '#1e2a78' }, opts: { pageGarde: true, metresComplets: false },
    dqe: {
      statut: 'indicatif', mode: 'compose',
      lignes: [{ n: '1.1', des: 'Fouille', u: 'm³', q: 2, pu: 5000, montant: 10000, assujettiTVA: true }],
      coutTTC: 10000, marge: 3000, K: 1.3, ht: 11016.95, tva: 1983.05, ttc: 13000,
    },
  }, { retournerDocument: true })
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const chargement = getDocument({ data: new Uint8Array(doc.output('arraybuffer')), useSystemFonts: true })
  const pdf = await chargement.promise
  try {
    const pages = []
    for (let i = 1; i <= pdf.numPages; i++) {
      const contenu = await (await pdf.getPage(i)).getTextContent()
      pages.push(contenu.items.map((x) => x.str || '').join(' '))
    }
    const texte = pages.join(' ')
    assert.match(texte, /Prix de vente TTC/i)
    assert.match(texte, /13 000/)
    assert.doesNotMatch(texte, /montant indicatif|estimation indicative, à valider par un ingénieur/i)
  } finally {
    await chargement.destroy()
  }
})
