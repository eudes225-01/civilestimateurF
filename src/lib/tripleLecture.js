// Comparaison de trois lectures d'une vue en plan : Claude 1, Claude 2, Kamai.
// Kamai ARBITRE : ses valeurs ne sont jamais ajoutées au métré (aucun double comptage). On reporte
// la lecture Claude complète la plus proche de la médiane ; les écarts sont signalés.
export const SEUIL = 0.05
export const CRITERES = [
  { cle: 'longueur', lab: 'Longueur des murs (m)' },
  { cle: 'portes', lab: 'Portes' },
  { cle: 'fenetres', lab: 'Fenêtres' },
]
const n = (v) => Number(v) || 0
const somme = (l, f) => l.reduce((s, x) => s + f(x), 0)

export function resumeClaude(datas) {
  const murs = datas.flatMap((d) => d?.murs || [])
  return {
    longueur: somme(murs, (m) => n(m.L)) || null,
    portes: somme(murs, (m) => n(m.portes)),
    fenetres: somme(murs, (m) => n(m.fenetres)),
  }
}

export function resumeKamai(elements = []) {
  const mes = (e, k) => n(e.measurements?.[k] ?? e[k])
  const axes = elements.filter((e) => e.class === 'wall_centerline')
  const murs = axes.length ? axes : elements.filter((e) => e.class === 'wall')
  const nb = (re) => elements.filter((e) => re.test(`${e.class} ${e.sub_class} ${e.name} ${e.folder}`)).length
  return {
    longueur: somme(murs, (e) => mes(e, 'length_m')) || null,
    portes: nb(/door/i),
    fenetres: nb(/window/i),
  }
}

const ecart = (a, b) => Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b), 1e-9)
const mediane = (v) => { const t = [...v].sort((a, b) => a - b); const m = t.length >> 1; return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2 }

export function comparer(c1, c2, k) {
  const lignes = CRITERES.map(({ cle, lab }) => {
    const valeurs = [c1?.[cle], c2?.[cle], k?.[cle]]
    const dispo = valeurs.filter((v) => v != null)
    const med = dispo.length ? mediane(dispo) : null
    const accord = dispo.filter((v) => ecart(v, med) <= SEUIL).length
    const statut = dispo.length < 2 ? 'seul' : accord === dispo.length ? 'accord' : accord >= 2 ? 'majorite' : 'conflit'
    return { cle, lab, valeurs, med, statut }
  })
  const distance = (i) => somme(lignes, (l) => l.med == null ? 0 : l.valeurs[i] == null ? 1 : ecart(l.valeurs[i], l.med))
  return { lignes, retenue: c2 && distance(1) < distance(0) ? 1 : 0 }
}
