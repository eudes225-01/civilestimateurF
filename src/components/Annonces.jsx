import React, { useEffect, useState } from 'react'
import { api } from '../lib/api.js'

// Les trois dernières annonces publiées, au-dessus des onglets.
export default function Annonces() {
  const [liste, setListe] = useState([])
  useEffect(() => { api.annonces().then((l) => Array.isArray(l) && setListe(l.slice(0, 3))).catch(() => {}) }, [])
  return liste.map((a) => (
    <div key={a.id} className="mb-2 rounded-xl2 border border-lagune/30 bg-lagune-soft/50 px-4 py-2.5 text-[13px] flex gap-3 items-start">
      <p className="flex-1"><b>{a.titre}</b> <span className="whitespace-pre-line">{a.message}</span>
        {a.lien && <a className="ml-2 underline text-indigo" href={a.lien} target="_blank" rel="noreferrer">Ouvrir</a>}</p>
      <button aria-label="Masquer" onClick={() => setListe((l) => l.filter((x) => x.id !== a.id))}>×</button>
    </div>
  ))
}
