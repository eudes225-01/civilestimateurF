// src/lib/calcul.js
// Point d'appel UNIQUE du DQE côté frontend. Aucune formule ici : tout le calcul vit dans le moteur partagé
// (civilestimateur-engine). Ce fichier ne fait que transmettre les réglages du projet (mode de chiffrage, K,
// couverture de lecture) pour que TabDQE, TabExport et le PDF produisent exactement le même DQE.
import { creerXlsx } from './xlsx.js'
import { buildDQE } from './metre.js'

export function construireDQE(totaux, prixMap, params = {}, couverture, assujettiTVA = {}) {
  const K = params.K === '' || params.K === null || params.K === undefined ? 1.3 : params.K
  return buildDQE(totaux, prixMap, K, {
    modeChiffrage: params.modeChiffrage,
    couverture,
    assujettiTVA,
    autoriserKHorsBornes: !!params.autoriserKHorsBornes,
  })
}

/** Export CSV (séparateur « ; », UTF-8 avec BOM : s'ouvre correctement dans Excel en français). */
export function materiauxEnCsv(materiaux) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const nb = (v) => String(v ?? '').replace('.', ',')
  const lib = { calcule: 'calculé', estime: 'estimé', a_confirmer: 'à confirmer' }
  const lignes = [['Code', 'Désignation', 'Unité', 'Quantité', 'À commander', 'Statut', 'Ouvrages', 'Niveaux'].map(esc).join(';')]
  ;(materiaux?.synthese || []).forEach((m) => lignes.push([
    esc(m.code), esc(m.designation), esc(m.unite), nb(m.quantite), nb(m.quantiteCommande), esc(lib[m.statut] || m.statut), esc((m.ouvrages || []).join(' | ')), esc((m.niveaux || []).join(' | ')),
  ].join(';')))
  lignes.push('', ['Détail par ouvrage'].map(esc).join(';'), ['Code', 'Désignation', 'Unité', 'Quantité', 'Formule', 'Ouvrage', 'Niveau', 'Statut'].map(esc).join(';'))
  ;(materiaux?.lignes || []).forEach((l) => lignes.push([
    esc(l.code), esc(l.designation), esc(l.unite), nb(l.quantite), esc(l.formule), esc(l.ouvrage), esc(l.niveau), esc(lib[l.statut] || l.statut),
  ].join(';')))
  return '\uFEFF' + lignes.join('\r\n')
}

/** DQE au format CSV (séparateur « ; », virgule décimale, BOM) : s'ouvre directement dans Excel. */
export function dqeEnCsv(dqe) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const nb = (v) => String(v ?? '').replace('.', ',')
  const lignes = [['N°', 'Désignation', 'Unité', 'Quantité', 'PU RPR (TTC/HT)', 'Montant calculé TTC (FCFA)', 'Remarque'].map(esc).join(';')]
  ;(dqe?.lignes || []).forEach((l) => lignes.push([
    esc(l.n), esc(l.des), esc(l.u), nb(l.q), `${nb(l.pu)} ${l.assujettiTVA !== false ? 'TTC' : 'HT'}`, nb(l.montant), esc(l.pu <= 0 ? 'sans prix' : l.estime ? 'prix estimé' : l.assujettiTVA !== false ? 'TVA 18 %' : 'exonéré de TVA'),
  ].join(';')))
  const total = (lib, v) => ['', esc(lib), '', '', '', nb(v), ''].join(';')
  lignes.push('', total(dqe?.libelleTotal || 'Coût des travaux TTC', dqe?.coutTTC), total(`Frais généraux, aléas et bénéfice (K = ${String(dqe?.K ?? '').replace('.', ',')})`, dqe?.marge), total('Prix de vente TTC', dqe?.ttc), total('dont HT', dqe?.ht), total('dont TVA 18 %', dqe?.tva))
  const reserves = [...(dqe?.raisonsIncomplet || []), ...(dqe?.alertes || []).filter((a) => a.niveau === 'bloquante').map((a) => a.msg)]
  if (dqe?.perimetre) lignes.push('', [esc('Périmètre'), esc(dqe.perimetre)].join(';'))
  reserves.forEach((r) => lignes.push([esc('Réserve'), esc(r)].join(';')))
  return '\uFEFF' + lignes.join('\r\n')
}

/** Périmètre réellement chiffré, d'après les lignes du DQE (lots 11 = plomberie, 12 = électricité). */
export function libellePerimetre(dqe) {
  // Un poste sans prix (montant nul) n'entre pas dans le total : il ne compte pas dans le périmètre.
  const chiffrees = (dqe?.lignes || []).filter((l) => l.montant > 0)
  const lot = (n) => chiffrees.some((l) => String(l.n).startsWith(`${n}.`))
  const grosOeuvre = chiffrees.some((l) => !/^1[12]\./.test(String(l.n)))
  return [grosOeuvre && 'gros œuvre', lot(11) && 'plomberie', lot(12) && 'électricité'].filter(Boolean).join(' + ') || 'aucun poste chiffré'
}

/** DQE en classeur Excel (.xlsx), avec des quantités et montants numériques. */
export function dqeEnXlsx(dqe) {
  const lignes = [['N°', 'Désignation', 'Unité', 'Quantité', 'PU RPR (TTC/HT)', 'Montant calculé TTC (FCFA)', 'Remarque']]
  ;(dqe?.lignes || []).forEach((l) => lignes.push([String(l.n), l.des, l.u, Number(l.q), `${l.pu} ${l.assujettiTVA !== false ? 'TTC' : 'HT'}`, Number(l.montant), l.pu <= 0 ? 'sans prix' : l.estime ? 'prix estimé' : l.assujettiTVA !== false ? 'TVA 18 %' : 'exonéré de TVA']))
  const total = (lib, v) => ['', lib, '', '', '', Number(v)]
  lignes.push([], total(dqe?.libelleTotal || 'Coût des travaux TTC', dqe?.coutTTC), total(`Frais généraux, aléas et bénéfice (K = ${String(dqe?.K ?? '').replace('.', ',')})`, dqe?.marge), total('Prix de vente TTC', dqe?.ttc), total('dont HT', dqe?.ht), total('dont TVA 18 %', dqe?.tva))
  const reserves = [...(dqe?.raisonsIncomplet || []), ...(dqe?.alertes || []).filter((a) => a.niveau === 'bloquante').map((a) => a.msg)]
  if (dqe?.perimetre) lignes.push([], ['Périmètre', dqe.perimetre])
  reserves.forEach((r) => lignes.push(['Réserve', r]))
  return creerXlsx(lignes, { largeurs: [8, 60, 8, 12, 14, 18, 14] })
}
