import { exportAutorise } from './metre.js'

const NIVEAUX_BLOQUANTS = ['bloquante', 'erreur', 'error', 'critique']

export function verifierExport({ alertes = [], couverture, dqe }) {
  const blocages = [
    ...alertes.filter((a) => NIVEAUX_BLOQUANTS.includes(a.niveau)).map((a) => `Erreur : ${a.msg}`),
    ...(couverture?.aConfirmer || []).filter((x) => x.etat === 'a_confirmer').map((x) => `Donnée à confirmer : ${x.sujet}`),
    ...(dqe.alertes || []).filter((a) => NIVEAUX_BLOQUANTS.includes(a.niveau)).map((a) => `Erreur : ${a.msg}`),
    ...(dqe.sansPrix || []).map((l) => `Prix manquant : poste ${l.n} — ${l.des}`),
  ]
  return { blocages, autorise: exportAutorise(couverture) && blocages.length === 0 }
}
