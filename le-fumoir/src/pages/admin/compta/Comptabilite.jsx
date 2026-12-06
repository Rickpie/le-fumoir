import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { chargerAnnee } from './donnees'
import Synthese from './Synthese'
import Registre from './Registre'

const ONGLETS = [
  { id: 'synthese', label: 'Synthèse' },
  { id: 'recettes', label: 'Livre des recettes' },
  { id: 'achats', label: 'Registre des achats' },
]

const ANNEE_EN_COURS = new Date().getFullYear()
// Le site a ouvert en 2026 : on propose de 2026 à l'année en cours
const ANNEES = Array.from({ length: ANNEE_EN_COURS - 2025 }, (_, i) => ANNEE_EN_COURS - i)

function Comptabilite() {
  const [params, setParams] = useSearchParams()
  const onglet = ONGLETS.some(o => o.id === params.get('onglet')) ? params.get('onglet') : 'synthese'
  const annee = parseInt(params.get('annee')) || ANNEE_EN_COURS
  const [donnees, setDonnees] = useState(null)

  const changer = (cle, valeur) => setParams(prev => { const p = new URLSearchParams(prev); p.set(cle, valeur); return p }, { replace: true })

  const charger = useCallback(() => { chargerAnnee(annee).then(setDonnees) }, [annee])
  useEffect(() => { setDonnees(null); charger() }, [charger])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-medium" style={{ color: 'var(--f-heading)' }}>Comptabilité</h2>
        <select value={annee} onChange={e => changer('annee', e.target.value)} aria-label="Année"
          className="px-3 py-1.5 rounded-lg border text-sm outline-none"
          style={{ background: 'var(--f-bg)', borderColor: 'var(--f-border)', color: 'var(--f-heading)' }}>
          {ANNEES.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      <nav className="flex gap-1 border-b pb-2 overflow-x-auto" style={{ borderColor: 'var(--f-border)' }}>
        {ONGLETS.map(o => (
          <button key={o.id} onClick={() => changer('onglet', o.id)}
            className="text-sm px-2.5 py-1.5 rounded-lg border transition-colors hover:bg-[var(--f-hover)] whitespace-nowrap"
            style={o.id === onglet
              ? { borderColor: 'var(--f-accent)', background: 'color-mix(in srgb, var(--f-accent) 12%, transparent)', color: 'var(--f-heading)' }
              : { borderColor: 'transparent', color: 'var(--f-text)' }}>
            {o.label}
          </button>
        ))}
      </nav>

      {!donnees ? (
        <p className="text-sm" style={{ color: 'var(--f-muted)' }}>Chargement…</p>
      ) : donnees.manque ? (
        <p className="text-sm rounded-xl border p-3" style={{ borderColor: 'var(--f-danger)', color: 'var(--f-heading)' }}>
          La comptabilité n'est pas encore installée dans la base : lancez le fichier
          « supabase/migrations/20261206_comptabilite.sql » dans Supabase → SQL Editor, puis rechargez la page.
        </p>
      ) : onglet === 'synthese' ? (
        <Synthese annee={annee} recettes={donnees.recettes} achats={donnees.achats} onOnglet={o => changer('onglet', o)} />
      ) : (
        <Registre key={onglet} type={onglet === 'achats' ? 'achat' : 'recette'} annee={annee}
          lignes={onglet === 'achats' ? donnees.achats : donnees.recettes} onChange={charger} />
      )}
    </div>
  )
}

export default Comptabilite
