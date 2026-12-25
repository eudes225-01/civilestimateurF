// src/lib/calcul.test.js — le frontend consomme le moteur partagé sans logique locale :
// mêmes entrées → même DQE que le moteur ; le mode de chiffrage du projet est bien transmis.
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { metrerProjet, buildDQE, PRIX } from './metre.js'
import { construireDQE, materiauxEnCsv, dqeEnCsv, libellePerimetre, dqeEnXlsx } from './calcul.js'

const prixMap = Object.fromEntries(PRIX.map((p) => [p.code, p.sac || p.bi]))
const niveau = { nom: 'RDC', rez: true, HSP: 3, surfPlancher: 100, plancher: 'dallePleine', murs: [{ type: 'agglo20', position: 'exterieur', L: 40, H: 3 }], poteaux: [{ nb: 4, a: 0.2, b: 0.2 }] }

describe('construireDQE (wrapper du moteur partagé)', () => {
  test('transmet le mode de chiffrage du projet', () => {
    const compose = metrerProjet([niveau], { modeChiffrage: 'compose' })
    const decompose = metrerProjet([niveau], { modeChiffrage: 'decompose' })
    const a = construireDQE(compose.totaux, prixMap, { K: 1.3, modeChiffrage: 'compose' }, compose.couverture)
    const b = construireDQE(decompose.totaux, prixMap, { K: 1.3, modeChiffrage: 'decompose' }, decompose.couverture)
    assert.equal(a.mode, 'compose'); assert.equal(b.mode, 'decompose')
    assert.ok(!a.lignes.some((l) => l.code === 'acierHA'))
    assert.ok(b.lignes.some((l) => l.code === 'acierHA'))
  })
  test('identique au moteur appelé directement (aucune logique locale)', () => {
    const r = metrerProjet([niveau], {})
    const direct = buildDQE(r.totaux, prixMap, 1.3, { modeChiffrage: undefined, couverture: r.couverture })
    const via = construireDQE(r.totaux, prixMap, { K: 1.3 }, r.couverture)
    assert.equal(via.ht, direct.ht)
  })
  test('K vide → 1,30 ; K invalide → alerte bloquante (pas de repli silencieux)', () => {
    const r = metrerProjet([niveau], {})
    assert.equal(construireDQE(r.totaux, prixMap, { K: '' }).K, 1.3)
    assert.ok(construireDQE(r.totaux, prixMap, { K: 5 }).bloquant)
  })
})

describe('export CSV des matériaux', () => {
  test('BOM, séparateur « ; », virgule décimale, synthèse + détail', () => {
    const csv = materiauxEnCsv(metrerProjet([niveau], {}).materiaux)
    assert.ok(csv.startsWith('\uFEFF"Code";"Désignation"'))
    assert.match(csv, /Détail par ouvrage/)
    assert.match(csv, /"ciment_beton";/)
    assert.match(csv, /\d,\d{2}/)
  })
})

test('dqeEnCsv : lignes, virgule décimale, totaux et réserves', () => {
  const csv = dqeEnCsv({
    lignes: [{ n: '1.1', des: 'Fouille "en rigole"', u: 'm3', q: 2.5, pu: 4000, montant: 10000, estime: true }],
    coutTTC: 10000, marge: 3000, ht: 11017, tva: 1983, ttc: 13000, raisonsIncomplet: ['1 poste(s) à prix estimé par défaut'],
  })
  assert.ok(csv.startsWith('\uFEFF'))
  assert.match(csv, /"1\.1";"Fouille ""en rigole""";"m3";2,5;4000 TTC;10000;"prix estimé"/)
  assert.match(csv, /"Prix de vente TTC";;;;13000;/)
  assert.match(csv, /"Réserve";"1 poste/)
})

test('libellePerimetre : suit les lots réellement chiffrés', () => {
  assert.equal(libellePerimetre({ lignes: [{ n: '1.1', montant: 1000 }] }), 'gros œuvre')
  assert.equal(libellePerimetre({ lignes: [{ n: '1.1', montant: 1000 }, { n: '11.2', montant: 1000 }, { n: '12.1', montant: 1000 }] }), 'gros œuvre + plomberie + électricité')
})

test('libellePerimetre : projet partiel ou vide, sans gros œuvre annoncé à tort', () => {
  assert.equal(libellePerimetre({ lignes: [{ n: '11.1', montant: 1000 }] }), 'plomberie')
  assert.equal(libellePerimetre({ lignes: [{ n: '12.1', montant: 1000 }] }), 'électricité')
  assert.equal(libellePerimetre({ lignes: [] }), 'aucun poste chiffré')
})

test('libellePerimetre : un poste sans prix n’est pas annoncé comme chiffré', () => {
  assert.equal(libellePerimetre({ lignes: [{ n: '1.1', montant: 1000 }, { n: '11.1', montant: 0 }] }), 'gros œuvre')
  assert.equal(libellePerimetre({ lignes: [{ n: '12.1', montant: 0 }] }), 'aucun poste chiffré')
})

test('dqeEnXlsx : archive ZIP avec montants numériques et texte échappé', () => {
  const contenu = new TextDecoder().decode(dqeEnXlsx({ lignes: [{ n: '1.1', des: 'Fouille <rigole> & déblai', u: 'm3', q: 2.5, pu: 4000, montant: 10000 }], ht: 10000, tva: 1800, ttc: 11800 }))
  assert.ok(contenu.startsWith('PK'))
  assert.match(contenu, /<v>10000<\/v>/)
  assert.match(contenu, /Fouille &lt;rigole&gt; &amp; déblai/)
})
