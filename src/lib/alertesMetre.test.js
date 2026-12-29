import { test } from 'node:test'
import assert from 'node:assert/strict'
import { niveauAlerte, preparerAlertes, sectionAlerte } from './alertesMetre.js'

test('compte et trie les alertes sans modifier les messages d’origine', () => {
  const alertes = [
    { niveau: 'info', msg: 'Ratio' },
    { niveau: 'attention', msg: 'Toiture' },
    { niveau: 'bloquante', msg: 'Fouille' },
    { niveau: 'attention', msg: 'Plancher' },
  ]
  const { comptes, liste } = preparerAlertes(alertes)
  assert.deepEqual(comptes, { toutes: 4, bloquante: 1, attention: 2, info: 1 })
  assert.deepEqual(liste.map((a) => a.msg), ['Fouille', 'Toiture', 'Plancher', 'Ratio'])
  assert.equal(alertes[0].msg, 'Ratio')
  assert.equal(niveauAlerte('inconnu'), 'info')
})

test('les liens ciblent les sections disponibles et le niveau concerné', () => {
  const levels = [{ nom: 'RDC' }, { nom: 'R+1' }]
  assert.equal(sectionAlerte('Surface de couverture incohérente', levels).id, 'metre-toiture')
  assert.equal(sectionAlerte('Profondeur de fouille manquante', levels).id, 'metre-fondations')
  assert.equal(sectionAlerte('R+1 : entraxe des poutrelles non saisi', levels).id, 'metre-niveau-1')
  assert.equal(sectionAlerte('RDC : sous-face non précisée', levels).id, 'metre-niveau-0')
  assert.equal(sectionAlerte('Murs porteurs sans poteau/poutre : vérifiez le système constructif', levels).id, 'metre-systeme')
  assert.equal(sectionAlerte('Plan de plomberie : pente non lue', levels), null)
  assert.equal(sectionAlerte('Plancher non saisi', []), null)
})
