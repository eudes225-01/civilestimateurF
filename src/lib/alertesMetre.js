export const NIVEAUX_ALERTE = ['bloquante', 'attention', 'info']
// Le rail laisse assez de place au formulaire et reste utilisable sur les écrans hauts.
export const MEDIA_RAIL_ALERTES = '(min-width: 1280px) and (min-height: 600px)'

const normaliser = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function niveauAlerte(niveau) {
  return NIVEAUX_ALERTE.includes(niveau) ? niveau : 'info'
}

export function preparerAlertes(alertes = []) {
  const comptes = { toutes: alertes.length, bloquante: 0, attention: 0, info: 0 }
  const liste = alertes.map((alerte, index) => {
    const niveau = niveauAlerte(alerte.niveau)
    comptes[niveau]++
    return { ...alerte, niveau, index }
  }).sort((a, b) => NIVEAUX_ALERTE.indexOf(a.niveau) - NIVEAUX_ALERTE.indexOf(b.niveau) || a.index - b.index)
  return { comptes, liste }
}

// Les liens pointent uniquement vers des sections présentes dans Niveaux & métré.
export function sectionAlerte(message, levels = []) {
  const m = normaliser(message)
  if (/toiture|couverture|pignon|faitage|acrotere/.test(m)) return { id: 'metre-toiture', nom: 'Toiture' }
  if (/fondation|fouille|semelle|longrine|terrassement/.test(m)) return { id: 'metre-fondations', nom: 'Fondations' }
  if (/plomberie|electricite|reseau electrique/.test(m)) return null
  if (/systeme constructif|murs porteurs.*(?:poteau|ossature)|ossature poteaux/.test(m)) {
    return { id: 'metre-systeme', nom: 'Système constructif' }
  }
  if (/plancher|poutrelle|hourdis|sous.face|nervure|tremie/.test(m)) {
    const i = levels.findIndex((lv) => lv?.nom && m.includes(normaliser(lv.nom)))
    return levels.length ? { id: `metre-niveau-${i < 0 ? 0 : i}`, nom: i < 0 ? 'Planchers' : `Niveau ${levels[i].nom}` } : null
  }
  if (/\bmurs?\b|maconnerie|agglo/.test(m) && levels.length) return { id: 'metre-niveau-0', nom: 'Murs et niveaux' }
  return null
}
