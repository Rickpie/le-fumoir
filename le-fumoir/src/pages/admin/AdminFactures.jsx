import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabase'

const STATUTS = {
  autorisee:      { label: 'Autorisée',      couleur: 'var(--f-purple)' },
  confirmee:      { label: 'Confirmée',      couleur: 'var(--f-accent)' },
  en_preparation: { label: 'En préparation', couleur: 'var(--f-success)' },
  expediee:       { label: 'Expédiée',       couleur: 'var(--f-blue)' },
  annulee:        { label: 'Annulée',        couleur: 'var(--f-danger)' },
}

function AdminFactures() {
  const [commandes, setCommandes] = useState([])
  const [profils, setProfils] = useState({})
  const [chargement, setChargement] = useState(true)
  const [filtreStatut, setFiltreStatut] = useState('tous')
  const [recherche, setRecherche] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    charger()
  }, [])

  async function charger() {
    const { data: cmds } = await supabase
      .from('commandes')
      .select('*')
      .not('statut', 'eq', 'en_attente')
      .order('created_at', { ascending: false })

    const coms = cmds || []
    setCommandes(coms)

    const profilIds = [...new Set(coms.map(c => c.profil_id).filter(Boolean))]
    if (profilIds.length > 0) {
      const { data: profs } = await supabase
        .from('profils').select('id, prenom, nom').in('id', profilIds)
      const map = {}
      for (const p of profs || []) map[p.id] = p
      setProfils(map)
    }

    setChargement(false)
  }

  const commandesFiltrees = commandes.filter(c => {
    if (filtreStatut !== 'tous' && c.statut !== filtreStatut) return false
    if (recherche.trim()) {
      const p = profils[c.profil_id]
      const texte = [p?.prenom, p?.nom, c.adresse_livraison].filter(Boolean).join(' ').toLowerCase()
      if (!texte.includes(recherche.toLowerCase())) return false
    }
    return true
  })

  const totalCA = commandesFiltrees
    .filter(c => c.statut === 'expediee')
    .reduce((sum, c) => sum + parseFloat(c.total || 0), 0)

  if (chargement) return <p style={{ color: 'var(--f-text)' }}>Chargement...</p>

  return (
    <div>
      <h2 className="text-lg font-medium mb-4" style={{ color: 'var(--f-heading)' }}>🧾 Factures</h2>

      {/* Filtres */}
      <div className="flex flex-wrap gap-2 mb-4">
        <input
          placeholder="Rechercher un client..."
          value={recherche}
          onChange={e => setRecherche(e.target.value)}
          className="px-3 py-1.5 rounded-lg border text-sm outline-none"
          style={{ background: 'var(--f-bg)', borderColor: 'var(--f-border)', color: 'var(--f-heading)', minWidth: '200px' }}
        />
        <select value={filtreStatut} onChange={e => setFiltreStatut(e.target.value)}
          className="px-3 py-1.5 rounded-lg border text-sm outline-none"
          style={{ background: 'var(--f-bg)', borderColor: 'var(--f-border)', color: 'var(--f-heading)' }}>
          <option value="tous">Tous les statuts</option>
          {Object.entries(STATUTS).map(([val, s]) => (
            <option key={val} value={val}>{s.label}</option>
          ))}
        </select>
        {filtreStatut === 'expediee' && (
          <div className="px-3 py-1.5 rounded-lg text-sm font-semibold"
            style={{ background: 'rgba(74,144,217,0.15)', color: 'var(--f-blue)', border: '1px solid rgba(74,144,217,0.3)' }}>
            CA : {totalCA.toFixed(2)} €
          </div>
        )}
      </div>

      {commandesFiltrees.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--f-text)' }}>Aucune facture trouvée.</p>
      ) : (
        <div className="rounded-xl overflow-hidden border" style={{ borderColor: 'var(--f-border)' }}>
          <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--f-card)' }}>
                {['Date', 'Client', 'Total', 'Statut', 'Facture'].map(h => (
                  <th key={h} className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--f-muted)', borderBottom: '1px solid var(--f-border)' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {commandesFiltrees.map((c, i) => {
                const p = profils[c.profil_id]
                const s = STATUTS[c.statut] || { label: c.statut, couleur: '#FFFFFF' }
                return (
                  <tr key={c.id}
                    style={{ borderBottom: '1px solid #C4B0A022', background: i % 2 === 0 ? 'var(--f-bg)' : 'var(--f-card)' }}>
                    <td className="px-3 py-2.5 whitespace-nowrap" style={{ color: 'var(--f-heading)' }}>
                      {new Date(c.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                    </td>
                    <td className="px-3 py-2.5" style={{ color: 'var(--f-text)' }}>
                      {p ? (`${p.prenom || ''} ${p.nom || ''}`.trim() || '—') : '—'}
                    </td>
                    <td className="px-3 py-2.5 font-semibold whitespace-nowrap" style={{ color: 'var(--f-accent)' }}>
                      {parseFloat(c.total || 0).toFixed(2)} €
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                        style={{ background: s.couleur + '22', color: s.couleur, border: `1px solid ${s.couleur}44` }}>
                        {s.label}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <button
                        onClick={() => navigate(`/admin/facture/${c.id}`)}
                        className="text-xs px-2 py-1 rounded-md font-medium"
                        style={{ background: 'rgba(217,113,43,0.15)', color: 'var(--f-accent)', border: '1px solid rgba(217,113,43,0.3)' }}>
                        Voir →
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default AdminFactures
