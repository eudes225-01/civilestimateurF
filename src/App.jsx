// src/App.jsx
import React, { useState, useMemo, useEffect, useRef, lazy, Suspense } from 'react'
import { FileText, Layers, Table, Ruler, FileDown, Home, ArrowRight, ArrowLeft } from 'lucide-react'
import { Onboarding, Footer } from './components/Shell.jsx'
import { LogoMark, LogoWord } from './components/Logo.jsx'
import TabTransition from './components/TabTransition.jsx'
import TabProjet from './components/tabs/TabProjet.jsx'
import { minimumLecture } from './lib/acces.js'
import { TRANSITION_MS } from './lib/transition.js'
import { PRIX, PRIX_VERSION, PRIX_DATE } from './lib/metre.js'
import { api } from './lib/api.js'
import { useAuth } from './lib/auth.jsx'
import { useCredits } from './lib/credits.js'
import AuthGate from './components/AuthGate.jsx'
import AccountMenu from './components/AccountMenu.jsx'
import CreditsModal from './components/CreditsModal.jsx'
import { APP_GRATUITE } from './config/mode.js'
import { sauverProjet, chargerProjet, instantane, renommerProjet as renommerEnBase } from './lib/projets.js'
import { metrerProjet, PARAMS_DEFAUT, RATIOS_ACIER_DEFAUT, FONDATION_DEFAUT } from './lib/metre.js'

// Écrans chargés à la demande : le premier chargement reste léger.
const TabNiveaux = lazy(() => import('./components/tabs/TabNiveaux.jsx'))
const TabPrix = lazy(() => import('./components/tabs/TabPrix.jsx'))
const TabDQE = lazy(() => import('./components/tabs/TabDQE.jsx'))
import Annonces from './components/Annonces.jsx'
const AdminPanel = lazy(() => import('./components/AdminPanel.jsx'))
const TabExport = lazy(() => import('./components/tabs/TabExport.jsx'))

// Si un écran ne se charge pas (réseau coupé, nouvelle version en ligne), on l'explique au lieu d'une page blanche.
class ErreurEcran extends React.Component {
  state = { erreur: false }
  static getDerivedStateFromError() { return { erreur: true } }
  render() {
    if (!this.state.erreur) return this.props.children
    return <p role="alert" className="py-8 text-center text-[13px]">Impossible d’afficher cet écran. Enregistrez votre projet si possible, puis rechargez la page.</p>
  }
}

const TABS = [
  { k: 'projet',  lab: 'Projet & plan',     Ic: FileText, col: 'indigo'   },
  { k: 'niveaux', lab: 'Niveaux & métré', Ic: Layers,   col: 'lagune'   },
  { k: 'prix',    lab: 'Prix',              Ic: Table,    col: 'soleil'   },
  { k: 'dqe',     lab: 'DQE',               Ic: Ruler,    col: 'laterite' },
  { k: 'export',  lab: 'Export PDF',        Ic: FileDown, col: 'jade'     },
]

const projVide = () => ({ titre: '', mo: '', entreprise: '', ref: '', ville: '' })
const paramsVides = () => ({ ...PARAMS_DEFAUT, ratiosAcier: { ...RATIOS_ACIER_DEFAUT }, fondation: { ...FONDATION_DEFAUT } })
const niveauxVides = () => [{
  nom: 'Rez-de-chaussée', rez: true, HSP: '', plancher: 'dallePleine',
  surfPlancher: '', tremies: '',
  pieces: [{ nom: '', L: '', l: '', H: '', portes: '', fenetres: '' }],
  murs: [], poteaux: [], poutres: [],
}]

export default function App() {
  const { actif: comptes, chargement, session, deconnecter, supprimerCompte } = useAuth()
  // Point d'entrée unique : une seule expérience, celle de l'ancien profil « professionnel »
  // (édition des prix, sous-détails, multi-niveaux, export DQE) pour tout le monde.
  const [started, setStarted] = useState(false)
  const [vueAdmin, setVueAdmin] = useState(false)
  const [tab, setTab] = useState('projet')
  const [transitioning, setTransitioning] = useState(false)
  const [pendingTab, setPendingTab] = useState(null)

  // Crédits CST : seule la lecture automatique des plans consomme des crédits (au nombre de tokens traités).
  // Tout le reste — DQE et export PDF compris — est gratuit pour un compte connecté.
  const credits = useCredits(chargement ? undefined : (session?.user?.id ?? null))
  const [creditsOuvert, setCreditsOuvert] = useState(false) // fenêtre « solde + forfaits + paiement »
  // Au retour de FedaPay (paiement confirmé ou non), la fenêtre s'ouvre toute seule avec le résultat.
  useEffect(() => { if (credits.retour) setCreditsOuvert(true) }, [credits.retour])


  // Dépôts de plans : six types sont requis pour l'analyse complète ; trois autres restent recommandés.
  // Le score de couverture signale les données ambiguës ou absentes à confirmer avant l'export.
  const [depots, setDepots] = useState({})
  // Projet rouvert : les fichiers ne sont pas conservés, mais leurs noms le sont (pièces du dossier).
  const [conserves, setConserves] = useState({})

  const tabIndex = TABS.findIndex((t) => t.k === tab)
  const isFirstTab = tabIndex <= 0
  const isLastTab = tabIndex >= TABS.length - 1

  // Passage d'un onglet à l'autre : transition de 5 s minimum.
  const switchTab = (k) => {
    if (k === tab || transitioning) return
    setPendingTab(k)
    setTransitioning(true)
    setTimeout(() => {
      setTab(k)
      setTransitioning(false)
      setPendingTab(null)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }, TRANSITION_MS)
  }

  const goToStep = (offset) => {
    const next = TABS[tabIndex + offset]
    if (next) switchTab(next.k)
  }

  const [proj, setProj] = useState(projVide)
  const [params, setParams] = useState(paramsVides)
  const [levels, setLevels] = useState(niveauxVides)
  const [prix, setPrix] = useState(PRIX.map((p) => ({ ...p, pu: p.sac ?? p.bi, assujettiTVADefaut: p.assujettiTVA !== false, assujettiTVA: p.assujettiTVA !== false })))
  // Version du barème affichée (PDF, onglet Prix, pied de page).
  const [prixInfo, setPrixInfo] = useState({ version: PRIX_VERSION, date: PRIX_DATE, source: 'local' })

  // Barème de prix servi par le backend (data/prix.json) : mis à jour sans toucher
  // au code. Sans backend (VITE_API_URL vide) ou en cas d'erreur, la base intégrée
  // au moteur reste en place. Un prix que l'utilisateur a modifié à la main est
  // conservé ; seuls les prix encore « par défaut » suivent la nouvelle base.
  useEffect(() => {
    let annule = false
    api.prix().then((r) => {
      if (annule || !r || !Array.isArray(r.postes)) return
      const nouveau = new Map(r.postes.map((p) => [p.code, p]))
      setPrix((cur) => cur.map((p) => {
        const n = nouveau.get(p.code)
        if (!n) return p
        const ancienDefaut = p.sac ?? p.bi
        const modifie = p.pu !== ancienDefaut
        const nouveauStatut = typeof n.assujettiTVA === 'boolean' ? n.assujettiTVA : p.assujettiTVADefaut
        const statutModifie = p.assujettiTVA !== p.assujettiTVADefaut
        return {
          ...p, designation: n.designation, unite: n.unite, bi: n.bi, sac: n.sac, estime: n.estime === true,
          assujettiTVADefaut: nouveauStatut,
          assujettiTVA: statutModifie ? p.assujettiTVA : nouveauStatut,
          pu: modifie ? p.pu : (n.sac ?? n.bi),
        }
      }))
      setPrixInfo({ version: r.version, date: r.date, source: r.source || 'backend' })
    }).catch(() => {})
    return () => { annule = true }
  }, [])

  // ── Projets enregistrés en base ──
  const [projetId, setProjetId] = useState(null)
  const [etatSauvegarde, setEtatSauvegarde] = useState('idle')
  const minuteur = useRef(null)
  const sautSauvegarde = useRef(false) // vrai juste après l'ouverture d'un projet : rien de modifié à enregistrer

  // nomForce : nom saisi dans la fenêtre « Nommer le projet » (un projet sans titre n'est jamais enregistré à l'aveugle).
  const sauvegarder = async (nomForce) => {
    const nomOk = typeof nomForce === 'string' && nomForce.trim() ? nomForce.trim() : null
    const projCourant = nomOk ? { ...proj, titre: nomOk } : proj
    if (nomOk) setProj(projCourant)
    setEtatSauvegarde('saving')
    try {
      const r = await sauverProjet({ id: projetId, titre: projCourant.titre, data: instantane({ proj: projCourant, params, levels, prix, depots, conserves }) })
      if (!projetId) setProjetId(r.id)
      setEtatSauvegarde('saved')
    } catch { setEtatSauvegarde('error') }
  }

  // Enregistrement automatique (2,5 s après la dernière modification) une fois le projet créé.
  useEffect(() => {
    if (!comptes || !projetId) return undefined
    if (sautSauvegarde.current) { sautSauvegarde.current = false; return undefined }
    clearTimeout(minuteur.current)
    minuteur.current = setTimeout(() => { sauvegarder() }, 2500)
    return () => clearTimeout(minuteur.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proj, params, levels, prix, depots])

  const ouvrirProjet = async (id) => {
    try {
      const p = await chargerProjet(id)
      const d = p.data || {}
      clearTimeout(minuteur.current)
      sautSauvegarde.current = true
      // Le nom du projet est celui de la colonne `titre` (modifiable depuis « Mes projets »), pas celui du dossier.
      const titreBase = p.titre && p.titre !== 'Projet sans titre' ? p.titre : (d.proj?.titre || '')
      setProj({ ...projVide(), ...(d.proj || {}), titre: titreBase })
      setParams({ ...paramsVides(), ...(d.params || {}) })
      setLevels(Array.isArray(d.levels) && d.levels.length ? d.levels : niveauxVides())
      setPrix((cur) => cur.map((x) => ({
        ...x,
        pu: d.prixModifies && x.code in d.prixModifies ? d.prixModifies[x.code] : (x.sac ?? x.bi),
        assujettiTVA: d.assujettiTVAModifies && x.code in d.assujettiTVAModifies ? d.assujettiTVAModifies[x.code] : x.assujettiTVADefaut,
      })))
      setDepots({}); setConserves(d.plans || {})
      setProjetId(p.id); setEtatSauvegarde('idle'); setStarted(true); setTab('projet')
    } catch { setEtatSauvegarde('error') }
  }

  const nouveauProjet = (nom) => {
    clearTimeout(minuteur.current)
    setProj({ ...projVide(), titre: typeof nom === 'string' ? nom.trim() : '' }); setParams(paramsVides()); setLevels(niveauxVides())
    setPrix((cur) => cur.map((x) => ({ ...x, pu: x.sac ?? x.bi, assujettiTVA: x.assujettiTVADefaut })))
    setDepots({}); setConserves({}); setProjetId(null); setEtatSauvegarde('idle'); setTab('projet')
  }

  // Renomme un projet : le projet ouvert (ou pas encore enregistré) change aussi de titre à l'écran.
  const renommerProjet = async (id, titre) => {
    const t = (titre || '').trim()
    if (!t) return
    if (!id || id === projetId) setProj((p) => ({ ...p, titre: t }))
    if (id) await renommerEnBase(id, t)
  }

  const { totaux, alertes, couverture, materiaux } = useMemo(() => metrerProjet(levels, params), [levels, params])

  // Comptes actifs : la connexion Google est obligatoire pour utiliser l'application.
  if (comptes && chargement) return <div className="min-h-screen grid place-items-center text-muted text-[13px]">Chargement…</div>
  if (comptes && !session) return <AuthGate />

  // Écran d'accueil : choix du profil + acceptation des politiques
  if (!started) {
    return (
      <div className="min-h-screen flex flex-col">
        <Onboarding userId={session?.user?.id} onStart={() => setStarted(true)} />
        <Footer prix={prixInfo} />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* ── Header ── */}
      <header className="sticky top-0 z-30 bg-paper/80 backdrop-blur-md border-b border-line">
        <div className="max-w-[1180px] xl:max-w-none xl:px-10 2xl:px-14 mx-auto px-[18px] flex items-center gap-3 h-[64px]">
          <button className="flex items-center gap-2.5 group" onClick={() => setStarted(false)} title="Revenir à l'accueil">
            <span className="group-hover:scale-105 transition-transform">
              <LogoMark size={38} glow />
            </span>
            <LogoWord />
          </button>

          <span className="flex-1" />
          {credits.statut === 'admin' && (
            <button onClick={() => setVueAdmin((v) => !v)} aria-pressed={vueAdmin} className="text-[12.5px] font-semibold px-2.5 py-1.5 rounded-lg border border-line hover:border-indigo">
              {vueAdmin ? 'Retour au métré' : 'Administration'}
            </button>
          )}
          <button
            onClick={() => setStarted(false)}
            className="text-muted hover:text-indigo transition-colors p-1.5 rounded-lg hover:bg-muted-bg"
            title="Revenir à l'accueil"
          >
            <Home size={17} />
          </button>
          {comptes && session?.user && (
            <AccountMenu user={session.user} statut={credits.statut} solde={credits.solde} aDejaAchete={!!credits.etat?.aDejaAchete}
              projetId={projetId} titre={proj.titre} etat={etatSauvegarde}
              onSave={sauvegarder} onOpen={ouvrirProjet} onNew={nouveauProjet} onRename={renommerProjet}
              onSignOut={deconnecter} onDeleteAccount={supprimerCompte} onCredits={() => setCreditsOuvert(true)} />
          )}
        </div>
      </header>

      {/* ── Tabs ── */}
      <main className="max-w-[1180px] xl:max-w-none xl:px-10 2xl:px-14 w-full mx-auto px-[18px] pt-5 flex-1">
        {vueAdmin && credits.statut === 'admin' ? (
          <Suspense fallback={<p className="py-8 text-center text-[13px] text-muted">Chargement…</p>}><AdminPanel /></Suspense>
        ) : (<>
        <Annonces />
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar p-1.5 bg-card/70 backdrop-blur rounded-xl2 border border-line shadow-soft">
          {TABS.map((t, i) => {
            const on = tab === t.k
            const loading = pendingTab === t.k
            return (
              <button
                key={t.k}
                onClick={() => switchTab(t.k)}
                disabled={transitioning}
                className={
                  'shrink-0 px-3.5 py-2 rounded-[11px] text-[13.5px] font-semibold inline-flex gap-2 items-center transition-all duration-200 disabled:opacity-60 ' +
                  (on || loading
                    ? `text-white bg-${t.col} shadow-soft`
                    : 'text-muted hover:text-ink hover:bg-muted-bg')
                }
              >
                <span className={`font-mono text-[11px] ${on ? 'opacity-80' : 'opacity-50'}`}>{String(i + 1).padStart(2, '0')}</span>
                <t.Ic size={15} /> {t.lab}
              </button>
            )
          })}
        </div>

        <div key={tab} className="py-5 animate-fade-up">
          <ErreurEcran>
          <Suspense fallback={<p className="py-8 text-center text-[13px] text-muted">Chargement…</p>}>
          {tab === 'projet'  && <TabProjet  proj={proj} setProj={setProj} setLevels={setLevels} setParams={setParams} couverture={couverture} depots={depots} setDepots={setDepots} peutLire={credits.acces} onCredits={() => setCreditsOuvert(true)} solde={credits.statut === 'local' ? null : credits.solde} minimum={minimumLecture(credits.etat)} admin={credits.statut === 'admin'} />}
          {tab === 'niveaux' && <TabNiveaux levels={levels} setLevels={setLevels} params={params} setParams={setParams} peutLire={credits.acces} onCredits={() => setCreditsOuvert(true)} />}
          {tab === 'prix'    && <TabPrix    prix={prix} setPrix={setPrix} prixInfo={prixInfo} params={params} setParams={setParams} />}
          {tab === 'dqe'     && <TabDQE     totaux={totaux} prix={prix} params={params} setParams={setParams} alertes={alertes} couverture={couverture} prixInfo={prixInfo} materiaux={materiaux} />}
          {tab === 'export'  && <TabExport  proj={proj} totaux={totaux} prix={prix} params={params} setParams={setParams} alertes={alertes} couverture={couverture} prixInfo={prixInfo} />}
          </Suspense>
          </ErreurEcran>
        </div>

        {/* ── Navigation Précédent / Suivant ── */}
        <div className="flex items-center justify-between gap-3 pb-8 flex-wrap">
          <button
            onClick={() => goToStep(-1)}
            disabled={isFirstTab || transitioning}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[11px] text-[13.5px] font-semibold border border-line-strong text-ink bg-card hover:border-indigo hover:text-indigo transition-all disabled:opacity-40 disabled:pointer-events-none order-1"
          >
            <ArrowLeft size={15} /> <span className="hidden sm:inline">Étape précédente</span><span className="sm:hidden">Précédent</span>
          </button>

          <span className="text-[12px] text-muted font-mono order-3 sm:order-2 w-full sm:w-auto text-center sm:text-left">
            Étape {tabIndex + 1} / {TABS.length}
          </span>

          {!isLastTab ? (
            <button
              onClick={() => goToStep(1)}
              disabled={transitioning}
              className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[11px] text-[13.5px] font-semibold text-white shadow-soft transition-all disabled:opacity-60 disabled:pointer-events-none order-2 sm:order-3 bg-${TABS[tabIndex + 1]?.col || 'indigo'} hover:brightness-105`}
            >
              <span className="hidden sm:inline">Suivant — {TABS[tabIndex + 1]?.lab}</span><span className="sm:hidden">Suivant</span> <ArrowRight size={15} />
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[11px] text-[13.5px] font-semibold text-jade-deep bg-jade-soft border border-jade/25 order-2 sm:order-3">
              <FileDown size={15} /> Dernière étape
            </span>
          )}
        </div>
      </>)}
      </main>

      <Footer prix={prixInfo} />

      {!APP_GRATUITE && <CreditsModal ouvert={creditsOuvert} onFermer={() => setCreditsOuvert(false)} credits={credits} />}

      {transitioning && pendingTab && (
        <TabTransition
          label={TABS.find((t) => t.k === pendingTab)?.lab || ''}
          color={TABS.find((t) => t.k === pendingTab)?.col || 'indigo'}
        />
      )}
    </div>
  )
}
