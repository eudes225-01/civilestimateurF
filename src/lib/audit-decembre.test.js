import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normMur } from './planmerge.js'

test('cotes d’ouvertures lues : conservées ; absentes : non inventées', () => {
  assert.equal(normMur({ L: 4, portes: 1, pL: 1.2 }).pL, 1.2)
  assert.ok(!('pL' in normMur({ L: 4, portes: 1, pL: null })))
})
