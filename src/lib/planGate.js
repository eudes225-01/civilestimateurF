// src/lib/planGate.js
// Plans requis pour une lecture complète et plans supplémentaires recommandés.
// Le classement manuel reste facultatif : le dépôt libre classe automatiquement chaque vue.
//
// « Plan de ferraillage » : ce n'est pas l'un des 8 types lus par le moteur
// (codification des plans). Il reste recommandé comme pièce du dossier, sans
// lecture automatique.
import { TYPES_PLANS, CLES_TYPES_PLANS } from 'civilestimateur-engine'

export const FERRAILLAGE = {
  lab: 'Plan de ferraillage',
  court: 'Ferraillage',
  module: 'Pièce du dossier (non lue automatiquement)',
  repere: 'HA<Ø>, cadres, espacements, enrobage · nomenclature des armatures',
}

/** Types déposables : les 8 types du moteur + le plan de ferraillage. */
export const CLES_DEPOT = [...CLES_TYPES_PLANS, 'ferraillage']
export const typeDepot = (k) => (k === 'ferraillage' ? FERRAILLAGE : TYPES_PLANS[k])

/**
 * Types attendus pour une lecture complète. Le type « plan » correspond au plan architectural.
 */
export const PLANS_OBLIGATOIRES = [
  { cle: 'plan',        lab: 'Plan architectural coté' },
  { cle: 'fondation',   lab: 'Plan de fondation' },
  { cle: 'coffrage',    lab: 'Plan de coffrage' },
  { cle: 'coupe',       lab: 'Plan de coupe' },
  { cle: 'plomberie',   lab: 'Plan de plomberie' },
  { cle: 'electricite', lab: "Plan d'électricité" },
]

/** Plans complémentaires recommandés, sans blocage de l'étape suivante. */
export const PLANS_RECOMMANDES = [
  { cle: 'toiture',     lab: 'Plan de toiture' },
  { cle: 'poutraison',  lab: 'Plan de poutraison' },
  { cle: 'ferraillage', lab: 'Plan de ferraillage' },
]

export const estRecommande = (cle) => PLANS_RECOMMANDES.some((p) => p.cle === cle)
export const estObligatoire = (cle) => PLANS_OBLIGATOIRES.some((p) => p.cle === cle)

/** Plans recommandés sans aucun fichier déposé (information, jamais un verrou). */
export const plansAbsents = (depots = {}) =>
  PLANS_RECOMMANDES.filter((p) => !(depots[p.cle] && depots[p.cle].length > 0))

/** Clé du dépôt libre : l'utilisateur dépose sans classer, chaque vue est reconnue automatiquement. */
export const DEPOT_LIBRE = 'libre'
