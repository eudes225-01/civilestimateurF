import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import { AlertOctagon, AlertTriangle, ArrowUpRight, Bell, ChevronDown, ChevronRight, Info, X } from 'lucide-react'
import { MEDIA_RAIL_ALERTES, NIVEAUX_ALERTE, preparerAlertes, sectionAlerte } from '../lib/alertesMetre.js'

const STYLES = {
  bloquante: { label: 'Bloquantes', singular: 'Bloquante', Icon: AlertOctagon, badge: 'bg-laterite-soft text-laterite-deep', edge: 'border-l-laterite' },
  attention: { label: 'Attention', singular: 'Attention', Icon: AlertTriangle, badge: 'bg-soleil-soft text-[#895300]', edge: 'border-l-soleil' },
  info: { label: 'Informations', singular: 'Info', Icon: Info, badge: 'bg-lagune-soft text-[#08717e]', edge: 'border-l-lagune' },
}

function allerSection(id, dialog) {
  dialog?.current?.close()
  requestAnimationFrame(() => {
    const cible = document.getElementById(id)
    if (!cible) return
    cible.focus({ preventScroll: true })
    const reduireAnimations = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    cible.scrollIntoView({ behavior: reduireAnimations ? 'auto' : 'smooth', block: 'start' })
  })
}

function ContenuAlertes({ liste, comptes, levels, dialog }) {
  const [filtre, setFiltre] = useState('toutes')
  const id = useId()
  const filtreActif = filtre === 'toutes' || comptes[filtre] > 0 ? filtre : 'toutes'
  const selection = filtreActif === 'toutes' ? liste : liste.filter((a) => a.niveau === filtreActif)
  return (
    <>
      <div className="flex flex-wrap gap-1.5 px-3 pb-3 sm:px-4" aria-label="Filtrer les alertes">
        {['toutes', ...NIVEAUX_ALERTE].filter((k) => k === 'toutes' || comptes[k] > 0).map((k) => (
          <button key={k} type="button" onClick={() => setFiltre(k)} aria-pressed={filtreActif === k}
            className={`min-h-11 rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors focus-visible:outline-indigo ${filtreActif === k ? 'bg-indigo text-white border-indigo' : 'bg-card border-line text-muted hover:border-indigo/50'}`}>
            {k === 'toutes' ? 'Toutes' : STYLES[k].label} · {comptes[k]}
          </button>
        ))}
      </div>
      <div className="grid min-w-0 gap-2 px-3 pb-4 sm:px-4">
        {selection.length === 0 && <p className="text-[13px] text-muted">Aucune alerte dans cette catégorie.</p>}
        {selection.map((a) => {
          const { Icon, singular, badge, edge } = STYLES[a.niveau]
          const section = sectionAlerte(a.msg, levels)
          return (
            <article key={a.index} className={`min-w-0 break-words rounded-xl border border-line border-l-[3px] ${edge} bg-card p-3`}>
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-bold ${badge}`}><Icon size={14} aria-hidden="true" />{singular}</span>
                {section && <span className="text-[11px] font-semibold text-muted">{section.nom}</span>}
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-ink" id={`${id}-${a.index}`}>{a.msg}</p>
              {section && <button type="button" onClick={() => allerSection(section.id, dialog)}
                aria-describedby={`${id}-${a.index}`}
                className="mt-1 inline-flex min-h-11 items-center gap-1 text-[12px] font-semibold text-indigo hover:underline focus-visible:outline-indigo">
                Voir la section · {section.nom} <ArrowUpRight size={13} aria-hidden="true" />
              </button>}
            </article>
          )
        })}
      </div>
    </>
  )
}

export default function AlertesMetre({ alertes = [], levels = [] }) {
  const { comptes, liste } = useMemo(() => preparerAlertes(alertes), [alertes])
  const [ouvert, setOuvert] = useState(true)
  const dialog = useRef(null)
  useEffect(() => {
    const largeur = window.matchMedia(MEDIA_RAIL_ALERTES)
    const fermer = () => { if (largeur.matches) dialog.current?.close() }
    largeur.addEventListener('change', fermer)
    return () => largeur.removeEventListener('change', fermer)
  }, [])
  const resume = comptes.bloquante > 0
    ? `${comptes.bloquante} bloquante(s) à corriger`
    : comptes.attention > 0 ? `${comptes.attention} point(s) à vérifier` : 'Informations du métré'
  if (!liste.length) return null
  return (
    <aside className="metre-alertes-aside min-w-0 self-start" aria-label="Alertes du métré">
      <div className={`metre-alertes-compact items-center justify-between gap-2 rounded-xl2 border p-3 sm:gap-3 sm:px-4 ${comptes.bloquante ? 'border-laterite/40 bg-laterite-soft' : 'border-line bg-card'}`}>
        <div className="flex min-w-0 items-center gap-2">
          <Bell size={18} className="shrink-0 text-indigo" aria-hidden="true" />
          <div className="min-w-0"><p className="font-display text-[15px] font-bold">Alertes du métré</p><p className="text-[12px] text-muted">{comptes.bloquante} bloquante(s) · {comptes.attention} attention · {comptes.info} info</p></div>
        </div>
        <button type="button" onClick={() => dialog.current?.showModal()}
          aria-haspopup="dialog" className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg bg-indigo px-3 py-2 text-[12px] font-semibold text-white">
          <span className="sm:hidden">Voir</span><span className="hidden sm:inline">Voir les alertes</span><ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
      <div className="metre-alertes-rail overflow-hidden rounded-xl2 border border-line bg-card shadow-card">
        <button type="button" onClick={() => setOuvert((v) => !v)} aria-expanded={ouvert}
          className="flex w-full items-start justify-between gap-2 p-4 text-left">
          <span className="flex items-start gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo-soft text-indigo"><Bell size={18} aria-hidden="true" /></span>
            <span><span className="block font-display text-[17px] font-bold">Alertes du métré</span>
              <span className="block text-[12px] text-muted">{liste.length} point(s) · {resume}</span></span>
          </span>
          <ChevronDown size={16} className={`mt-1 shrink-0 text-muted transition-transform ${ouvert ? '' : '-rotate-90'}`} aria-hidden="true" />
        </button>
        {ouvert && <div className="max-h-[calc(100dvh-12rem)] overflow-y-auto overscroll-contain border-t border-line pt-3"><ContenuAlertes liste={liste} comptes={comptes} levels={levels} /></div>}
      </div>
      <dialog ref={dialog} aria-label="Alertes du métré" onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close() }}
        className="metre-alertes-dialog fixed inset-y-0 right-0 left-auto m-0 h-screen max-h-screen w-full max-w-none overflow-hidden border-0 border-l border-line bg-card p-0 text-ink shadow-card backdrop:bg-black/40 supports-[height:100dvh]:h-dvh supports-[height:100dvh]:max-h-dvh min-[480px]:w-[min(100vw,420px)]">
        <div className="flex h-full min-h-0 flex-col">
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))]">
            <div><h2 className="font-display text-[18px] font-bold">Alertes du métré</h2><p className="text-[12px] text-muted">{liste.length} point(s) · {resume}</p></div>
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Fermer les alertes"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-line text-muted"><X size={17} /></button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)] pt-3"><ContenuAlertes liste={liste} comptes={comptes} levels={levels} dialog={dialog} /></div>
        </div>
      </dialog>
    </aside>
  )
}
