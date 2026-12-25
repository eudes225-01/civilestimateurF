import { test } from 'node:test'
import assert from 'node:assert/strict'
import { depassementsBornes } from './bornes.js'

const bornes = { a: { bs: 1000, version: 'x' } }
test('alerte seulement au-dessus de la borne supérieure', () => {
  const lignes = [{ n: '1', code: 'a', pu: 800 }, { n: '2', code: 'inconnu', pu: 9999 }]
  assert.equal(depassementsBornes(lignes, 1.25, bornes).length, 0) // 1000 = borne
  assert.equal(depassementsBornes(lignes, 1.3, bornes)[0].puK, 1040)
})
