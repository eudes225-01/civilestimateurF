// src/components/PlanAnalyzer.jsx
// Lecture de plans par type : un dépôt par type de plan (fondation, vue en
// plan, coupe, plomberie, électricité, poutraison, toiture, coffrage) →
// catégorisation automatique de chaque vue → extraction propre au type →
// écran « VÉRIFIER LA LECTURE » → validation humaine → calcul par module.
// Rien n'est calculé avant la validation ; le devis n'est jamais généré
// directement depuis la lecture.
import React, { useEffect, useState } from 'react'
import { Loader, Check, AlertTriangle, Wand2, ScanLine, Trash2, Coins } from 'lucide-react'
import { EtiquetteCredits } from './StatutBadge.jsx'
import { Card, Button, SectionTitle, Badge } from './ui/index.jsx'
import { analyzePlans, extractionToProject, PLAN_MAX_MB } from '../lib/planreader.js'
import { EVT_CST } from '../lib/api.js'
import { fmtCst } from '../lib/acces.js'
import PlanDeposits from './PlanDeposits.jsx'
import PlanReview from './PlanReview.jsx'
import TripleLecture from './TripleLecture.jsx'
import PlanHelp from './PlanHelp.jsx'
import VideoGuideIFC from './VideoGuideIFC.jsx'
import GuideExportIFC from './GuideExportIFC.jsx'
import { plansAbsents } from '../lib/planGate.js'
import { CouvertureBandeau } from './ValidationExceptions.jsx'

import { APP_GRATUITE } from '../config/mode.js'
// `depots` / `setDepots` sont portés par App. Six types de plans sont requis pour une analyse complète.
// `peutLire` : le solde de crédits CST permet de démarrer une lecture (ou compte admin). Les dépôts restent libres ;
// sans solde suffisant, seul le lancement de la lecture est bloqué et `onCredits` ouvre l'achat de crédits.
// `solde` / `minimum` : affichés pour que le coût de la lecture ne soit jamais une surprise.
export default function PlanAnalyzer({ proj, setProj, setLevels, setParams, couverture, depots, setDepots, peutLire = true, onCredits, solde = null, minimum = 2500, admin = false }) {
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState('')
  const [errorGuide, setErrorGuide] = useState(null)
  const [ex, setEx] = useState(null)
  const [applied, setApplied] = useState(false)
  const [kamai, setKamai] = useState(false)
  const [conso, setConso] = useState(null) // CST consommés par la dernière lecture : { cout, appels }

  // Chaque appel facturé renvoie son coût (événement émis par lib/api.js) : on cumule celui de la lecture en cours.
  useEffect(() => {
    if (!busy) return undefined
    const cumul = (e) => setConso((c) => ({ cout: (c?.cout || 0) + (Number(e.detail?.cout) || 0), appels: (c?.appels || 0) + 1 }))
    window.addEventListener(EVT_CST, cumul)
    return () => window.removeEventListener(EVT_CST, cumul)
  }, [busy])

  const nbFichiers = Object.values(depots).reduce((s, l) => s + l.length, 0)
  const nbTypes = Object.values(depots).filter((l) => l.length).length

  const absents = plansAbsents(depots)
  const changerDepots = (up) => { setEx(null); setApplied(false); setError(''); setErrorGuide(null); setDepots(up) }

  const analyser = async () => {
    if (!nbFichiers) return
    setBusy(true); setError(''); setErrorGuide(null); setEx(null); setApplied(false); setConso(null); setProgress({ fait: 0, total: nbFichiers, message: 'Préparation…' })
    const res = await analyzePlans(depots, { verifier: true, kamai: admin && kamai, onProgress: setProgress })
    setBusy(false); setProgress(null)
    if (!res.ok) { setError(res.message); setErrorGuide(res.guide || null); return }
    const data = res.data
    // Plan de plomberie déposé mais rien d'exploitable lu : on ouvre quand même le bloc,
    // vide, pour que l'utilisateur renseigne les appareils et canalisations.
    if ((depots.plomberie || []).length && !data.plomberie) {
      data.plomberie = { appareils: [], reseaux: [], regards: [] }
      data.incertitudes = [...(data.incertitudes || []), 'Plan de plomberie déposé mais aucune donnée n\'a pu y être lue : renseignez les appareils et les canalisations dans le bloc « Plomberie et assainissement ».']
    }
    if ((depots.ferraillage || []).length) {
      data.incertitudes = [...(data.incertitudes || []), 'Plan de ferraillage déposé : conservé comme pièce du dossier, il n\'est pas lu automatiquement. Les ratios d\'acier restent ceux des paramètres du métré.']
    }
    setEx(data)
  }

  // Validation → calcul (rien n'est calculé avant ce clic)
  const valider = () => {
    if (!ex) return
    const { levels, patchParams } = extractionToProject(ex)
    if (levels.length) setLevels(levels)
    setParams((p) => ({
      ...p,
      ...patchParams,
      ...(patchParams.plans?.toiture ? { toiturePresence: 'plan' } : {}),
      fondation: patchParams.fondation ? { ...p.fondation, ...patchParams.fondation } : p.fondation,
      planFlags: { ...(p.planFlags || {}), ...(patchParams.planFlags || {}) },
      plans: { ...(p.plans || {}), ...(patchParams.plans || {}) },
      // Nouvelle lecture validée = nouvelles données : les confirmations précédentes (valeurs par défaut
      // acceptées, corrections) ne s'appliquent plus et les exceptions sont réévaluées.
      confirmations: {},
    }))
    setProj({
      ...proj,
      titre: ex.titre || proj.titre,
      ville: ex.ville && typeof ex.ville === 'string' ? ex.ville : proj.ville,
    })
    setApplied(true)
  }

  return (
    <Card className="p-0" accent="lagune">
      <div className="px-5 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionTitle accent="lagune" className="mb-0 inline-flex items-center gap-2">Lecture assistée des plans <EtiquetteCredits /></SectionTitle>
          <Badge variant="lag"><ScanLine size={13} /> Catégorisation automatique par type de plan</Badge>
        </div>
        <p className="text-[13px] text-muted mt-1.5">
          Déposez votre dossier <b>sans classer les planches</b>, avec en plus, si vous l'avez, une <b>maquette IFC</b> (facultative) qui facilite la lecture des mesures de la vue en plan. Chaque vue est reconnue d'après son cartouche et ses codes
          (SF, P<i>n</i>, EF, HSP, (16+4)…), puis lue avec l'extracteur et le calcul propres à son type.
          Vous <b>vérifiez et corrigez</b> la lecture avant tout calcul ; le devis n'est jamais généré directement depuis la lecture.
          Les six plans sont obligatoires pour l'analyse : <b>plan architectural, plan de fondation, plan de coffrage, plan de coupe, plan de plomberie et plan d'électricité.</b> Le plan de coupe doit inclure les coupes de détail.
        </p>
      </div>

      <div className="p-5">
        {/* Crédits CST : la lecture est facturée au nombre de tokens traités ; le solde minimum est exigé pour la démarrer */}
        {APP_GRATUITE ? null : !peutLire ? (
          <div className="mb-4 rounded-xl2 border border-soleil/40 bg-soleil-soft/60 px-4 py-3.5 flex flex-wrap items-center gap-3">
            <span className="shrink-0 w-9 h-9 rounded-full bg-soleil-soft grid place-items-center text-soleil-deep border border-soleil/30"><Coins size={17} /></span>
            <p className="flex-1 min-w-[220px] text-[12.5px] leading-snug">
              <b>Crédits CST insuffisants pour lancer une lecture.</b> Il en faut au moins {fmtCst(minimum)} (solde : {fmtCst(solde ?? 0)}). Vous pouvez déposer vos plans dès maintenant,
              ou saisir vos dimensions dans l'onglet « Niveaux &amp; métré » : le métré, les prix, le DQE et l'export PDF restent gratuits.
            </p>
            <Button variant="accent" size="sm" onClick={onCredits}><Coins size={14} /> Acheter des crédits</Button>
          </div>
        ) : !admin && solde != null && (
          <p className="mb-4 text-[12px] text-muted inline-flex items-center gap-1.5">
            <Coins size={13} className="text-soleil-deep" /> Solde : <b className="text-ink">{fmtCst(solde)}</b> · la lecture consomme des CST selon les tokens traités (minimum {fmtCst(minimum)} pour démarrer).
            <button type="button" className="underline text-indigo" onClick={onCredits}>Recharger</button>
          </p>
        )}

        {/* Vidéo facultative, annoncée avant les dépôts (démarrage automatique à la première visite) */}
        <VideoGuideIFC />

        {admin && (
          <fieldset className="mb-4" disabled={busy}>
            <legend className="text-[13px] font-semibold mb-2">Mode de lecture</legend>
            <div className="grid sm:grid-cols-2 gap-2">
              {[[false, 'Double lecture', 'Claude lit puis vérifie.'], [true, 'Triple lecture', 'Vues en plan : deux lectures Claude, puis Kamai arbitre. PDF d’une page.']].map(([v, titre, aide]) => (
                <label key={titre} className={`cursor-pointer rounded-xl2 border-2 px-3.5 py-2.5 ${kamai === v ? 'border-lagune bg-lagune-soft/50' : 'border-line'}`}>
                  <input type="radio" name="mode-lecture" className="mr-2" checked={kamai === v} onChange={() => setKamai(v)} />
                  <b className="text-[13px]">{titre}</b>
                  <span className="block text-[11.5px] text-muted">{aide}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <PlanDeposits depots={depots} setDepots={changerDepots} disabled={busy} />

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button variant="accent" onClick={analyser} disabled={!peutLire || !nbFichiers || busy}>
            {busy ? <Loader size={15} className="animate-spin" /> : <Wand2 size={15} />}
            {busy ? 'Lecture des plans…' : `Lancer la lecture${nbFichiers ? ` (${nbFichiers} plan${nbFichiers > 1 ? 's' : ''}, ${nbTypes} type${nbTypes > 1 ? 's' : ''})` : ''}`}
          </Button>
          {nbFichiers > 0 && !busy && (
            <Button variant="ghost" onClick={() => changerDepots({})}><Trash2 size={14} /> Tout retirer</Button>
          )}
          {!nbFichiers && <span className="text-[12.5px] text-muted">Déposez vos plans (jusqu'à {PLAN_MAX_MB} Mo chacun).</span>}
          {nbFichiers > 0 && !busy && <span className="text-[12.5px] text-muted">Le plan sert uniquement à produire votre devis. {admin && kamai ? 'Triple lecture active.' : 'Double lecture active.'}</span>}
        </div>

        {/* ── Plans recommandés : information seulement, jamais un verrou ── */}
        {nbFichiers > 0 && absents.length > 0 && (
          <p className="mt-4 text-[12px] text-muted">
            Non déposés (facultatif) : {absents.map((p) => p.lab).join(', ')}. Les données correspondantes pourront vous être demandées dans l'étape de validation.
          </p>
        )}

        {couverture && !couverture.vide && <div className="mt-4"><CouvertureBandeau couverture={couverture} /></div>}

        {conso && (
          <p role="status" className="mt-3 text-[12px] text-muted inline-flex items-center gap-1.5">
            <Coins size={13} className="text-soleil-deep" /> {busy ? 'Consommation en cours' : 'Lecture terminée'} : <b className="text-ink">{fmtCst(conso.cout)}</b> ({conso.appels} appel{conso.appels > 1 ? 's' : ''}).
          </p>
        )}

        {busy && progress && (
          <div className="mt-4 rounded-xl2 border border-lagune/30 bg-lagune-soft/50 px-4 py-3">
            <div className="flex items-center gap-2 text-[12.5px] text-lagune-deep font-semibold">
              <Loader size={14} className="animate-spin" /> {progress.message}
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-lagune/15 overflow-hidden">
              <div className="h-full bg-lagune transition-all duration-500" style={{ width: `${Math.round((progress.fait / Math.max(1, progress.total)) * 100)}%` }} />
            </div>
            <p className="mt-1.5 text-[11.5px] text-muted">Plan {Math.min(progress.fait + 1, progress.total)} / {progress.total} — la lecture d'une planche complète peut prendre une à deux minutes.</p>
          </div>
        )}

        {error && (
          <div className="mt-4 grid gap-3">
            <div className="rounded-xl2 bg-laterite-soft border border-laterite/25 px-3.5 py-3 flex gap-2.5 text-[13px] text-laterite-deep">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            {errorGuide && <GuideExportIFC guide={errorGuide} ouvert />}
            <PlanHelp />
          </div>
        )}

        {ex && !applied && ex.guideIFC && <div className="mt-4"><GuideExportIFC guide={ex.guideIFC} /></div>}
        {ex?.comparaisons && !applied && <TripleLecture comparaisons={ex.comparaisons} />}
        {ex && !applied && <PlanReview ex={ex} setEx={setEx} onValider={valider} />}

        {applied && (
          <div className="mt-4 rounded-xl2 border border-jade/30 bg-jade-soft px-4 py-3 flex items-center gap-2 animate-fade-up">
            <Check size={16} className="text-jade-deep shrink-0" />
            <span className="text-[13px] font-semibold text-jade-deep">
              Lecture validée et reportée — les exceptions à confirmer (s'il y en a) s'affichent dans l'onglet « DQE » ; murs, fondations, ossature et voiles restent éditables dans « Niveaux &amp; métré » ; plomberie, électricité et toiture sont chiffrées dans le DQE.
            </span>
          </div>
        )}
      </div>
    </Card>
  )
}
