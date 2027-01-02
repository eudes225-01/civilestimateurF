import React from 'react'

const STATUT = {
  accord: ['Concordant', 'bg-jade-soft text-jade-deep'],
  majorite: ['Un écart à vérifier', 'bg-soleil-soft text-soleil-deep'],
  conflit: ['Désaccord : vérifiez', 'bg-laterite-soft text-laterite-deep'],
  seul: ['Non comparable', 'bg-muted-bg text-muted'],
}
const f = (v) => v == null ? '—' : Number(v).toLocaleString('fr-FR', { maximumFractionDigits: 2 })

export default function TripleLecture({ comparaisons }) {
  return comparaisons.map((c) => (
    <div key={c.fichier} className="mt-4 rounded-xl2 border border-line bg-card p-3 overflow-x-auto">
      <p className="text-[13px] font-semibold">{c.fichier}</p>
      {c.message && <p className="text-[12px] text-laterite-deep">{c.message}</p>}
      <table className="mt-2 w-full text-[12.5px] text-left">
        <thead><tr className="text-muted">{['Élément', 'Claude 1', 'Claude 2', 'Kamai', 'Résultat'].map((t) => <th key={t} className="py-1 pr-3 font-semibold">{t}</th>)}</tr></thead>
        <tbody>
          {c.lignes.map((l) => (
            <tr key={l.cle} className="border-t border-line">
              <td className="py-1.5 pr-3">{l.lab}</td>
              {l.valeurs.map((v, i) => <td key={i} className={`py-1.5 pr-3 tabular-nums ${i === c.retenue ? 'font-bold' : ''}`}>{f(v)}</td>)}
              <td><span className={`rounded-full px-2 py-0.5 text-[11.5px] ${STATUT[l.statut][1]}`}>{STATUT[l.statut][0]}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-[11.5px] text-muted">En gras : la lecture Claude {c.retenue + 1}, reportée ci-dessous. Vous pouvez la corriger avant de valider.</p>
    </div>
  ))
}
