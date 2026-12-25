import { BORNES_RPR } from '../data/bornesRPR.js'

/** Postes dont le PU × K dépasse la borne supérieure du RPR (postes sans borne connue ignorés). */
export function depassementsBornes(lignes = [], K = 1, bornes = BORNES_RPR) {
  return lignes.flatMap((l) => {
    const b = bornes[l.code]
    const puK = Math.round(l.pu * K)
    return b && puK > b.bs ? [{ n: l.n, des: l.des, u: l.u, puK, bs: b.bs, version: b.version }] : []
  })
}
