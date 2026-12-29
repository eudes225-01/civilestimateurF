import { test } from 'node:test'
import assert from 'node:assert/strict'
import { verifierExport } from './verifierExport.js'
import { metrerProjet, buildDQE, PARAMS_DEFAUT, FONDATION_DEFAUT, PRIX } from './metre.js'

test('export autorisé pour un devis complet', () => {
  assert.equal(verifierExport({ couverture: { bloquant: false, aConfirmer: [] }, dqe: { alertes: [], sansPrix: [] } }).autorise, true)
})

test('export bloqué pour les données manquantes, erreurs et prix absents', () => {
  const r = verifierExport({
    couverture: { bloquant: true, aConfirmer: [{ etat: 'a_confirmer', sujet: 'Profondeur' }] },
    alertes: [{ niveau: 'bloquante', msg: 'Mur commun' }],
    dqe: { alertes: [{ niveau: 'erreur', msg: 'Erreur de calcul' }], sansPrix: [{ n: '1.1', des: 'Fouille' }] },
  })
  assert.equal(r.autorise, false)
  assert.equal(r.blocages.length, 4)
})

test('projet calculé : export permis après saisie de la profondeur, bloqué sans elle', () => {
  const niveau = {
    nom: 'RDC', rez: true, HSP: 3, surfPlancher: 100, plancher: 'corpsCreuxPlan', corpsCreux: 15,
    murs: [{ type: 'agglo20', position: 'exterieur', L: 40, H: 3 }],
  }
  const prix = Object.fromEntries(PRIX.map((p) => [p.code, p.sac || p.bi]))
  const calculer = (saisie) => {
    const r = metrerProjet([niveau], {
      ...PARAMS_DEFAUT,
      fondation: {
        ...FONDATION_DEFAUT, type: 'isolees', semelles: [{ nb: 4, L: 1, l: 1 }],
        profFouille: saisie ? 1.5 : 0.6, profFouilleSaisie: saisie,
      },
      confirmations: { sol: { etat: 'confirmee' }, toiture_presence: { etat: 'confirmee' }, fondation: { etat: 'confirmee' } },
    })
    const dqe = buildDQE(r.totaux, prix, 1.3, { couverture: r.couverture })
    return verifierExport({ alertes: r.alertes, couverture: r.couverture, dqe })
  }
  assert.equal(calculer(true).autorise, true)
  const incomplet = calculer(false)
  assert.equal(incomplet.autorise, false)
  assert.ok(incomplet.blocages.some((b) => b.includes('Profondeur de fouille')))
})
