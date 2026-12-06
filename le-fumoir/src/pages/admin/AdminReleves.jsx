import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trash2, X } from 'lucide-react'
import { supabase } from '../../supabase'
import { useNotifications } from '../../context/NotificationContext'
import ImportReleves from './bibliotheque/ImportReleves'
import { euros } from '../../utils/montant'
import { s } from '../../utils/texte'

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
  const [filtreMagasin, setFiltreMagasin] = useState('')
  const [du, setDu] = useState('')
  const [au, setAu] = useState('')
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
  // Magasins déjà utilisés (« Auchan » et « auchan » regroupés)
  const cleMagasin = m => (m || '').trim().toLowerCase()
  const magasins = useMemo(() => {
    const vus = new Map()
    for (const o of releves || []) if (o.magasin?.trim() && !vus.has(cleMagasin(o.magasin))) vus.set(cleMagasin(o.magasin), o.magasin.trim())
    return [...vus.entries()].sort((a, b) => a[1].localeCompare(b[1], 'fr'))
  }, [releves])

  // Filtres combinables : pièce + magasin + période
  const liste = (releves || []).filter(o =>
    (!filtrePiece || o.morceau_id === filtrePiece) &&
    (!filtreMagasin || cleMagasin(o.magasin) === filtreMagasin) &&
    (!du || (o.date_observation || '') >= du) &&
    (!au || (o.date_observation || '') <= au))
  const filtreActif = filtrePiece || filtreMagasin || du || au
  const effacer = () => { setFiltrePiece(''); setFiltreMagasin(''); setDu(''); setAu('') }

  // Résumé de la sélection : moyennes (comme le calcul du prix conseillé)
  const moyenne = valeurs => (valeurs.length ? valeurs.reduce((a, b) => a + b, 0) / valeurs.length : null)
  const moyKg = moyenne(liste.filter(o => o.prix_kg).map(o => parseFloat(o.prix_kg)))
  const moyPoids = moyenne(liste.filter(o => o.poids_g).map(o => parseInt(o.poids_g)))
  const enLitres = pieceParId[filtrePiece]?.unite === 'L'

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
        </header>
        <div className="flex flex-wrap items-end gap-2 px-4 py-3 border-b" style={{ borderColor: 'var(--f-border)' }}>
          <label className="flex flex-col text-[11px] gap-1" style={{ color: 'var(--f-muted)' }}>Pièce
            <select value={filtrePiece} onChange={e => setFiltrePiece(e.target.value)} className={champ} style={champStyle}>
              <option value="">Toutes</option>
              {pieces.map(p => <option key={p.id} value={p.id}>{p.nom}</option>)}
            </select>
          </label>
          <label className="flex flex-col text-[11px] gap-1" style={{ color: 'var(--f-muted)' }}>Magasin
            <select value={filtreMagasin} onChange={e => setFiltreMagasin(e.target.value)} className={champ} style={champStyle}>
              <option value="">Tous</option>
              {magasins.map(([cle, nom]) => <option key={cle} value={cle}>{nom}</option>)}
            </select>
          </label>
          <label className="flex flex-col text-[11px] gap-1" style={{ color: 'var(--f-muted)' }}>Du
            <input type="date" value={du} onChange={e => setDu(e.target.value)} className={champ} style={champStyle} />
          </label>
          <label className="flex flex-col text-[11px] gap-1" style={{ color: 'var(--f-muted)' }}>Au
            <input type="date" value={au} onChange={e => setAu(e.target.value)} className={champ} style={champStyle} />
          </label>
          {filtreActif && (
            <button onClick={effacer} className="flex items-center gap-1 text-xs px-2 py-2" style={{ color: 'var(--f-accent)' }}>
              <X size={13} /> Effacer les filtres
            </button>
          )}
        </div>
        {liste.length > 0 && (
          <p className="px-4 py-2 text-xs border-b" style={{ borderColor: 'var(--f-border)', background: 'var(--f-bg-subtle)', color: 'var(--f-text)' }}>
            {liste.length} relevé{s(liste.length)}
            {moyKg != null && filtrePiece && <> · moyenne <strong style={{ color: 'var(--f-heading)' }}>{moyKg.toFixed(2).replace('.', ',')} {enLitres ? '€/L' : '€/kg'}</strong></>}
            {moyPoids != null && filtrePiece && <> · {enLitres ? 'volume' : 'poids'} moyen <strong style={{ color: 'var(--f-heading)' }}>{Math.round(moyPoids)} {enLitres ? 'ml' : 'g'}</strong></>}
            {!filtrePiece && <span style={{ color: 'var(--f-muted)' }}> · choisissez une pièce pour voir ses moyennes</span>}
          </p>
        )}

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
                <span className="w-24 text-right">{o.prix_kg ? `${parseFloat(o.prix_kg).toFixed(2).replace('.', ',')} ${litre ? '€/L' : '€/kg'}` : '—'}</span>
                <span className="w-20 text-right">{o.poids_g ? `${o.poids_g} ${litre ? 'ml' : 'g'}` : '—'}</span>
                <span className="w-20 text-right">{o.prix_piece ? euros(o.prix_piece) : ''}</span>
                <button onClick={() => supprimer(o)} title="Supprimer ce relevé" style={{ color: 'var(--f-danger)' }}><Trash2 size={14} /></button>
              </div>
            )
          })}
        </div>
        {liste.length > nb && (
          <button onClick={() => setNb(n => n + PAR_PAGE)} className="w-full py-2 text-sm" style={{ color: 'var(--f-accent)' }}>
            Afficher {Math.min(PAR_PAGE, liste.length - nb)} relevé{s(Math.min(PAR_PAGE, liste.length - nb))} de plus
          </button>
        )}
      </section>
    </div>
  )
}

export default AdminReleves
