import { test } from 'node:test'
import assert from 'node:assert/strict'
import { comparer } from './tripleLecture.js'
const r = (longueur) => ({ longueur, portes: 4, fenetres: 6 })
test('retient la lecture confirmée par Kamai', () => {
  const c = comparer(r(60), r(82), r(81))
  assert.equal(c.retenue, 1)
  assert.equal(c.lignes[0].statut, 'majorite')
})
test('signale un conflit à trois valeurs éloignées', () => {
  assert.equal(comparer(r(40), r(60), r(90)).lignes[0].statut, 'conflit')
})
