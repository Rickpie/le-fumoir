import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabase'
import { euros } from '../../utils/montant'
import { ETAPES, etape } from './commandes/statuts'

// Une facture par commande payée (les paiements jamais finalisés n'en ont pas)
const STATUTS = ETAPES.filter(e => e.id !== 'en_attente')

function AdminFactures() {
  const [commandes, setCommandes] = useState([])
  const [autres, setAutres] = useState([]) // factures hors site (ventes du livre des recettes, factures libres)
  const [profils, setProfils] = useState({})
  const [chargement, setChargement] = useState(true)
  const [filtreStatut, setFiltreStatut] = useState('tous')
  const [recherche, setRecherche] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    (async () => {
      const { data: cmds } = await supabase.from('commandes').select('*')
        .neq('statut', 'en_attente').order('created_at', { ascending: false })
      const coms = cmds || []
      setCommandes(coms)
      const { data: horsSite } = await supabase.from('factures')
        .select('id, numero, date_emission, client_nom, lignes, mouvement_id')
        .is('commande_id', null).order('numero', { ascending: false })
      setAutres(horsSite || [])
      const profilIds = [...new Set(coms.map(c => c.profil_id).filter(Boolean))]
      if (profilIds.length > 0) {
        const { data: profs } = await supabase.from('profils').select('id, prenom, nom').in('id', profilIds)
        setProfils(Object.fromEntries((profs || []).map(p => [p.id, p])))
      }
      setChargement(false)
    })()
  }, [])

  const commandesFiltrees = commandes.filter(c => {
    if (filtreStatut !== 'tous' && c.statut !== filtreStatut) return false
    if (recherche.trim()) {
      const p = profils[c.profil_id]
      const texte = [p?.prenom, p?.nom, c.adresse_livraison].filter(Boolean).join(' ').toLowerCase()
      if (!texte.includes(recherche.trim().toLowerCase())) return false
    }
    return true
  })

  const totalCA = commandesFiltrees.filter(c => c.statut === 'expediee').reduce((sum, c) => sum + (parseFloat(c.total) || 0), 0)

  if (chargement) return <p style={{ color: 'var(--f-muted)' }}>Chargement…</p>

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 className="text-lg font-medium" style={{ color: 'var(--f-heading)' }}>Factures</h2>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => navigate('/admin/facture/libre/nouvelle')} className="text-sm px-3 py-1.5 rounded-lg border hover:bg-[var(--f-hover)]"
            style={{ borderColor: 'var(--f-accent)', color: 'var(--f-accent)' }}
            title="Facture faite à la main, ex. pour un professionnel qui paiera plus tard">
            + Nouvelle facture
          </button>
          <button onClick={() => navigate('/admin/facture/exemple')} className="text-sm px-3 py-1.5 rounded-lg border hover:bg-[var(--f-hover)]"
            style={{ borderColor: 'var(--f-border)', color: 'var(--f-text)' }}>
            Voir un exemple de facture
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <input
          placeholder="Rechercher un client…"
          aria-label="Rechercher un client"
          value={recherche}
          onChange={e => setRecherche(e.target.value)}
          className="px-3 py-1.5 rounded-lg border text-sm outline-none"
          style={{ background: 'var(--f-bg)', borderColor: 'var(--f-border)', color: 'var(--f-heading)', minWidth: '200px' }}
        />
        <select value={filtreStatut} onChange={e => setFiltreStatut(e.target.value)} aria-label="Filtrer par statut"
          className="px-3 py-1.5 rounded-lg border text-sm outline-none"
          style={{ background: 'var(--f-bg)', borderColor: 'var(--f-border)', color: 'var(--f-heading)' }}>
          <option value="tous">Tous les statuts</option>
          {STATUTS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        {filtreStatut === 'expediee' && (
          <div className="px-3 py-1.5 rounded-lg text-sm font-semibold"
            style={{ background: 'color-mix(in srgb, var(--f-blue) 15%, transparent)', color: 'var(--f-blue)' }}>
            Total : {euros(totalCA)}
          </div>
        )}
      </div>

      {commandesFiltrees.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--f-text)' }}>Aucune facture trouvée.</p>
      ) : (
        <div className="rounded-xl overflow-x-auto border" style={{ borderColor: 'var(--f-border)' }}>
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
                const s = etape(c.statut)
                return (
                  <tr key={c.id}
                    style={{ borderBottom: '1px solid var(--f-border)', background: i % 2 === 0 ? 'var(--f-bg)' : 'var(--f-card)' }}>
                    <td className="px-3 py-2.5 whitespace-nowrap" style={{ color: 'var(--f-heading)' }}>
                      {new Date(c.created_at).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-3 py-2.5" style={{ color: 'var(--f-text)' }}>
                      {`${p?.prenom || ''} ${p?.nom || ''}`.trim() || '—'}
                    </td>
                    <td className="px-3 py-2.5 font-semibold whitespace-nowrap" style={{ color: 'var(--f-accent)' }}>
                      {euros(c.total)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap"
                        style={{ background: `color-mix(in srgb, ${s.couleur} 15%, transparent)`, color: s.couleur }}>
                        {s.label}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <button
                        onClick={() => navigate(`/admin/facture/${c.id}`)}
                        className="text-xs px-2 py-1 rounded-md font-medium"
                        style={{ background: 'color-mix(in srgb, var(--f-accent) 15%, transparent)', color: 'var(--f-accent)' }}>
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

      {autres.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-semibold mb-2" style={{ color: 'var(--f-heading)' }}>Factures hors site</h3>
          <div className="rounded-xl overflow-x-auto border" style={{ borderColor: 'var(--f-border)' }}>
            <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
              <tbody>
                {autres.map((f, i) => (
                  <tr key={f.id} style={{ borderBottom: '1px solid var(--f-border)', background: i % 2 === 0 ? 'var(--f-bg)' : 'var(--f-card)' }}>
                    <td className="px-3 py-2.5 whitespace-nowrap" style={{ color: 'var(--f-heading)' }}>
                      {f.date_emission ? new Date(f.date_emission + 'T12:00:00').toLocaleDateString('fr-FR') : '—'}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap" style={{ color: 'var(--f-muted)' }}>{f.numero}</td>
                    <td className="px-3 py-2.5" style={{ color: 'var(--f-text)' }}>{f.client_nom || '—'}</td>
                    <td className="px-3 py-2.5 font-semibold whitespace-nowrap" style={{ color: 'var(--f-accent)' }}>
                      {euros((f.lignes || []).reduce((s, l) => s + (parseFloat(l.prix_ht) || 0) * (parseInt(l.quantite) || 1), 0))}
                    </td>
                    <td className="px-3 py-2.5">
                      <button
                        onClick={() => navigate(f.mouvement_id ? `/admin/facture/vente/${f.mouvement_id}` : `/admin/facture/libre/${f.id}`)}
                        className="text-xs px-2 py-1 rounded-md font-medium"
                        style={{ background: 'color-mix(in srgb, var(--f-accent) 15%, transparent)', color: 'var(--f-accent)' }}>
                        Voir →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminFactures
