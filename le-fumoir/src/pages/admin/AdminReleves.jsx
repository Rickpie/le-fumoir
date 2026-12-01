import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trash2, Search } from 'lucide-react'
import { supabase } from '../../supabase'
import { useNotifications } from '../../context/NotificationContext'
import ImportReleves from './bibliotheque/ImportReleves'

const champ = 'px-2 py-1.5 rounded-lg border text-sm outline-none focus:border-[var(--f-accent)]'
const champStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }
const PAR_PAGE = 50

// Onglet Relevés : ajouter des relevés de prix en photo, et retrouver l'historique de tous les relevés.
function AdminReleves() {
  const { notifier, confirmer } = useNotifications()
  const navigate = useNavigate()
  const [pieces, setPieces] = useState([])
  const [releves, setReleves] = useState(null)
  const [filtrePiece, setFiltrePiece] = useState('')
  const [recherche, setRecherche] = useState('')
  const [nb, setNb] = useState(PAR_PAGE)

  const charger = useCallback(async () => {
    const [p, o] = await Promise.all([
      supabase.from('morceaux').select('id, nom, categorie_id, unite').order('nom'),
      supabase.from('observations_marche').select('*').order('date_observation', { ascending: false }).order('id', { ascending: false }),
    ])
    setPieces(p.data || [])
    setReleves(o.data || [])
  }, [])

  useEffect(() => { charger() }, [charger])

  const pieceParId = useMemo(() => Object.fromEntries(pieces.map(p => [p.id, p])), [pieces])
  const terme = recherche.trim().toLowerCase()
  const liste = (releves || []).filter(o =>
    (!filtrePiece || o.morceau_id === filtrePiece) &&
    (!terme || (o.magasin || '').toLowerCase().includes(terme) || (pieceParId[o.morceau_id]?.nom || '').toLowerCase().includes(terme)))

  async function supprimer(o) {
    if (!(await confirmer(`Supprimer ce relevé (${pieceParId[o.morceau_id]?.nom || '?'}, ${o.magasin || 'sans magasin'}) ?`, { danger: true }))) return
    const { error } = await supabase.from('observations_marche').delete().eq('id', o.id)
    if (error) return notifier('Suppression impossible : ' + error.message, 'erreur')
    notifier('Relevé supprimé')
    charger()
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-2xl" style={{ color: 'var(--f-heading)' }}>Relevés de prix</h2>
        <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
          Vos prix d'achat en magasin. Leur moyenne donne le prix d'achat et le poids de chaque pièce, donc son prix conseillé.
        </p>
      </div>

      <ImportReleves pieces={pieces} onTermine={charger} />

      <section className="rounded-2xl border overflow-hidden" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
        <header className="flex flex-wrap items-center gap-2 px-4 py-3 border-b" style={{ borderColor: 'var(--f-border)', background: 'var(--f-sidebar)' }}>
          <h3 className="text-lg f-display flex-1" style={{ color: 'var(--f-accent)' }}>
            Historique <span className="text-sm" style={{ color: 'var(--f-muted)' }}>({liste.length})</span>
          </h3>
          <div className="relative">
            <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2" style={{ color: 'var(--f-muted)' }} />
            <input value={recherche} onChange={e => setRecherche(e.target.value)} placeholder="Magasin ou pièce…" className={`${champ} pl-7 w-48`} style={champStyle} />
          </div>
          <select value={filtrePiece} onChange={e => setFiltrePiece(e.target.value)} className={champ} style={champStyle}>
            <option value="">Toutes les pièces</option>
            {pieces.map(p => <option key={p.id} value={p.id}>{p.nom}</option>)}
          </select>
        </header>

        {releves === null && <p className="p-4 text-sm" style={{ color: 'var(--f-muted)' }}>Chargement…</p>}
        {releves && liste.length === 0 && <p className="p-4 text-sm" style={{ color: 'var(--f-muted)' }}>Aucun relevé.</p>}
        <div className="flex flex-col">
          {liste.slice(0, nb).map(o => {
            const piece = pieceParId[o.morceau_id]
            const litre = piece?.unite === 'L'
            return (
              <div key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 border-b text-sm" style={{ borderColor: 'var(--f-border)', color: 'var(--f-text)' }}>
                <span className="w-24 text-xs" style={{ color: 'var(--f-muted)' }}>{o.date_observation ? new Date(o.date_observation).toLocaleDateString('fr-FR') : '—'}</span>
                <button onClick={() => navigate(`/admin/referentiel?piece=${o.morceau_id}`)} className="flex-1 min-w-[140px] text-left font-medium hover:underline"
                  style={{ color: 'var(--f-heading)' }} title="Ouvrir la pièce dans la Bibliothèque">{piece?.nom || '?'}</button>
                <span className="w-36 truncate">{o.magasin || '—'}</span>
                <span className="w-24 text-right">{o.prix_kg ? `${parseFloat(o.prix_kg).toFixed(2)} ${litre ? '€/L' : '€/kg'}` : '—'}</span>
                <span className="w-20 text-right">{o.poids_g ? `${o.poids_g} ${litre ? 'ml' : 'g'}` : '—'}</span>
                <span className="w-20 text-right">{o.prix_piece ? `${parseFloat(o.prix_piece).toFixed(2)} €` : ''}</span>
                <button onClick={() => supprimer(o)} title="Supprimer ce relevé" style={{ color: 'var(--f-danger)' }}><Trash2 size={14} /></button>
              </div>
            )
          })}
        </div>
        {liste.length > nb && (
          <button onClick={() => setNb(n => n + PAR_PAGE)} className="w-full py-2 text-sm" style={{ color: 'var(--f-accent)' }}>
            Afficher {Math.min(PAR_PAGE, liste.length - nb)} relevés de plus
          </button>
        )}
      </section>
    </div>
  )
}

export default AdminReleves
