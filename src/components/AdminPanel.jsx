import React, { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { Button, Card } from './ui/index.jsx'

const champ = 'w-full px-3 py-2 text-[13.5px] border border-line-strong rounded-[10px] bg-card'
const quand = (d) => new Date(d).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })
const VIDE = { type: 'annonce', titre: '', message: '', lien: '', publier_le: '', par_email: false }

export default function AdminPanel() {
  const [vue, setVue] = useState('annonces')
  const [data, setData] = useState({ annonces: [], utilisateurs: [] })
  const [a, setA] = useState(VIDE)
  const [m, setM] = useState({ id: '', titre: '', message: '' })
  const [q, setQ] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  const charger = () => api.adminAnnonces().then((d) => d?.annonces && setData(d)).catch(() => setInfo('Chargement impossible. La migration SQL est-elle exécutée ?'))
  useEffect(() => { charger() }, [])

  const agir = async (action, succes, apres) => {
    setBusy(true); setInfo('')
    try { const r = await action(); if (!r?.ok) throw new Error(); setInfo(succes); apres?.(); await charger() }
    catch { setInfo('Action non effectuée. Vérifiez les champs (le lien doit commencer par https://).') }
    setBusy(false)
  }
  const publier = () => {
    if (a.par_email && !window.confirm(`Envoyer aussi par e-mail aux ${data.utilisateurs.length} utilisateurs ?`)) return
    agir(() => api.adminPublier({ ...a, publier_le: a.publier_le ? new Date(a.publier_le).toISOString() : null }), a.publier_le ? 'Annonce programmée.' : 'Annonce publiée.', () => setA(VIDE))
  }
  const trouves = data.utilisateurs.filter((u) => `${u.nom} ${u.email}`.toLowerCase().includes(q.toLowerCase()))
  const dest = data.utilisateurs.find((u) => u.id === m.id)
  const saisie = (obj, set, k, props = {}) => <input className={champ} value={obj[k]} onChange={(e) => set({ ...obj, [k]: e.target.value })} {...props} />

  return (
    <div className="grid gap-4 pb-8">
      <div className="flex gap-2">
        {[['annonces', 'Annonces et outils'], ['contacts', `Utilisateurs (${data.utilisateurs.length})`]].map(([k, l]) => (
          <Button key={k} variant={vue === k ? 'accent' : 'ghost'} onClick={() => { setVue(k); setInfo('') }}>{l}</Button>
        ))}
      </div>
      {info && <p role="status" className="text-[13px] font-semibold">{info}</p>}

      {vue === 'annonces' ? (
        <div className="grid gap-4 lg:grid-cols-2 items-start">
          <Card className="p-4 grid gap-2.5">
            <select aria-label="Type" className={champ} value={a.type} onChange={(e) => setA({ ...a, type: e.target.value })}>
              <option value="annonce">Annonce</option><option value="outil">Outil utile</option>
            </select>
            {saisie(a, setA, 'titre', { placeholder: 'Titre' })}
            <textarea className={champ} rows={5} placeholder="Message" value={a.message} onChange={(e) => setA({ ...a, message: e.target.value })} />
            {saisie(a, setA, 'lien', { placeholder: 'Lien facultatif (https://…)' })}
            <label className="text-[12.5px] text-muted">Publier le (vide : tout de suite){saisie(a, setA, 'publier_le', { type: 'datetime-local' })}</label>
            <label className="text-[13px]"><input type="checkbox" className="mr-2" checked={a.par_email} onChange={(e) => setA({ ...a, par_email: e.target.checked })} />Envoyer aussi par e-mail</label>
            <Button variant="accent" disabled={busy || !a.titre || !a.message} onClick={publier}>{a.publier_le ? 'Programmer' : 'Publier'}</Button>
          </Card>
          <div className="grid gap-2">
            {!data.annonces.length && <p className="text-[13px] text-muted">Aucune annonce pour le moment.</p>}
            {data.annonces.map((x) => (
              <Card key={x.id} className="p-3 text-[13px] flex gap-3 justify-between">
                <div><b>{x.titre}</b>
                  <p className="text-muted text-[12px]">{x.type === 'outil' ? 'Outil' : 'Annonce'}, {new Date(x.publier_le) > new Date() ? 'programmée le' : 'publiée le'} {quand(x.publier_le)}{x.par_email && (x.nb_envoyes != null ? `, ${x.nb_envoyes} e-mails envoyés` : ', e-mail en attente')}</p></div>
                <Button variant="ghost" size="sm" disabled={busy} onClick={() => window.confirm('Supprimer cette annonce ?') && agir(() => api.adminSupprimer(x.id), 'Annonce supprimée.')}>Supprimer</Button>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 items-start">
          <Card className="p-4">
            <input className={champ} placeholder="Chercher un nom ou un e-mail" value={q} onChange={(e) => setQ(e.target.value)} />
            <ul className="mt-2 max-h-96 overflow-auto">
              {trouves.map((u) => (
                <li key={u.id}><button className={`w-full text-left px-2 py-1.5 rounded-lg text-[13px] ${m.id === u.id ? 'bg-lagune-soft' : 'hover:bg-muted-bg'}`} onClick={() => setM({ ...m, id: u.id })}>
                  <b>{u.nom || 'Sans nom'}</b> <span className="text-muted">{u.email}</span></button></li>
              ))}
            </ul>
          </Card>
          <Card className="p-4 grid gap-2.5">
            <p className="text-[13px]">{dest ? <>À : <b>{dest.email}</b></> : 'Choisissez un utilisateur dans la liste.'}</p>
            {saisie(m, setM, 'titre', { placeholder: 'Objet' })}
            <textarea className={champ} rows={6} placeholder="Votre message" value={m.message} onChange={(e) => setM({ ...m, message: e.target.value })} />
            <Button variant="accent" disabled={busy || !dest || !m.titre || !m.message} onClick={() => agir(() => api.adminMessage(m), 'E-mail envoyé.', () => setM({ id: '', titre: '', message: '' }))}>Envoyer l’e-mail</Button>
          </Card>
        </div>
      )}
    </div>
  )
}
