import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabase'
import { useNotifications } from '../../context/NotificationContext'
import { euros } from '../../utils/montant'

const STATUTS = [
  { valeur: 'expediee', label: 'Expédiée',  couleur: 'var(--f-blue)', bg: 'color-mix(in srgb, var(--f-blue) 9%, transparent)' },
  { valeur: 'annulee',  label: 'Annulée',   couleur: 'var(--f-danger)', bg: '#B03A2E18' },
]

function getStatut(valeur) {
  return STATUTS.find(s => s.valeur === valeur) || { label: valeur, couleur: '#FFFFFF', bg: '#FFFFFF10' }
}

function initiales(profil) {
  if (!profil) return '?'
  return ((profil.prenom || '')[0] + (profil.nom || '')[0]).toUpperCase() || '?'
}

function AdminCommandesHistorique() {
  const { confirmer } = useNotifications()
  const navigate = useNavigate()
  const [commandes, setCommandes] = useState([])
  const [chargement, setChargement] = useState(true)
  const [filtreStatut, setFiltreStatut] = useState('')
  const [recherche, setRecherche] = useState('')
  const [ouvertes, setOuvertes] = useState({})

  async function charger() {
    const { data: rows } = await supabase
      .from('commandes')
      .select('*')
      .in('statut', ['expediee', 'annulee'])
      .order('created_at', { ascending: false })
    if (!rows) { setChargement(false); return }

    const profilIds = [...new Set(rows.map(r => r.profil_id).filter(Boolean))]
    let profilsMap = {}
    if (profilIds.length > 0) {
      const { data: profils } = await supabase.from('profils').select('id, prenom, nom').in('id', profilIds)
      ;(profils || []).forEach(p => { profilsMap[p.id] = p })
    }
    setCommandes(rows.map(r => ({ ...r, profils: profilsMap[r.profil_id] || null })))
    setChargement(false)
  }

  useEffect(() => { charger() }, [])

  async function supprimer(id) {
    if (!(await confirmer('Supprimer définitivement cette commande de l\'historique ?', { danger: true }))) return
    await supabase.from('commandes').delete().eq('id', id)
    setCommandes(prev => prev.filter(c => c.id !== id))
  }

  async function reactiver(id) {
    await supabase.from('commandes').update({ statut: 'en_attente' }).eq('id', id)
    setCommandes(prev => prev.filter(c => c.id !== id))
  }

  const terme = recherche.toLowerCase().trim()
  const commandesFiltrees = commandes.filter(c => {
    const matchStatut = !filtreStatut || c.statut === filtreStatut
    const nomClient = `${c.profils?.prenom || ''} ${c.profils?.nom || ''}`.toLowerCase()
    const idCourt = c.id.slice(0, 8).toLowerCase()
    const matchTexte = !terme || nomClient.includes(terme) || idCourt.includes(terme)
    return matchStatut && matchTexte
  })

  const caRealise = commandes.filter(c => c.statut === 'expediee').reduce((s, c) => s + (parseFloat(c.total) || 0), 0)
  const nbExpediees = commandes.filter(c => c.statut === 'expediee').length

  if (chargement) return <div className="flex items-center justify-center h-48"><p style={{ color: 'var(--f-muted)', fontSize: '0.875rem' }}>Chargement…</p></div>

  return (
    <div className="flex flex-col gap-6">

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: 'CA réalisé', valeur: euros(caRealise), sous: `${nbExpediees} commande${nbExpediees > 1 ? 's' : ''} expédiée${nbExpediees > 1 ? 's' : ''}`, couleur: 'var(--f-success)' },
          { label: 'Total historique', valeur: commandes.length, sous: 'commandes terminées', couleur: 'var(--f-amber)' },
        ].map(({ label, valeur, sous, couleur }) => (
          <div key={label} className="rounded-xl p-4 border relative overflow-hidden" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, width: 3, bottom: 0, background: couleur, borderRadius: '12px 0 0 12px' }} />
            <p className="text-xs font-semibold uppercase tracking-widest mb-2 ml-1" style={{ color: 'var(--f-muted)' }}>{label}</p>
            <p className="text-3xl font-bold ml-1" style={{ color: couleur }}>{valeur}</p>
            <p className="text-xs mt-1 ml-1" style={{ color: 'var(--f-muted)' }}>{sous}</p>
          </div>
        ))}
      </div>

      {/* Recherche + Filtres */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <input type="text" placeholder="Rechercher par nom ou numéro de commande…"
            value={recherche} onChange={e => setRecherche(e.target.value)}
            className="w-full px-3 py-2 pl-8 rounded-lg border text-sm outline-none"
            style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)', color: 'var(--f-heading)' }} />
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs" style={{ color: 'var(--f-muted)' }}>🔍</span>
          {recherche && (
            <button onClick={() => setRecherche('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs" style={{ color: 'var(--f-muted)' }}>✕</button>
          )}
        </div>
        <div className="flex gap-2">
          {[['', 'Tout'], ['expediee', 'Expédiées'], ['annulee', 'Annulées']].map(([v, l]) => (
            <button key={v} onClick={() => setFiltreStatut(v)}
              className="text-xs px-3 py-1.5 rounded-full font-medium whitespace-nowrap"
              style={filtreStatut === v ? { background: 'var(--f-accent)', color: 'var(--f-on-accent)' } : { background: 'var(--f-card)', color: 'var(--f-text)', border: '1px solid var(--f-border)' }}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* Liste */}
      {commandesFiltrees.length === 0 ? (
        <div className="text-center py-16" style={{ color: 'var(--f-muted)' }}>
          <p className="text-4xl mb-3">{terme ? '🔍' : '📭'}</p>
          <p className="text-sm">{terme ? `Aucun résultat pour « ${recherche} »` : 'Aucune commande dans l\'historique.'}</p>
          {terme && <button onClick={() => setRecherche('')} className="mt-2 text-xs underline" style={{ color: 'var(--f-accent)' }}>Effacer la recherche</button>}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {commandesFiltrees.map(c => {
            const s = getStatut(c.statut)
            const ouvert = !!ouvertes[c.id]
            const nbLignes = (c.lignes || []).reduce((sum, l) => sum + (l.quantite || 1), 0)

            return (
              <div key={c.id} className="rounded-xl border overflow-hidden"
                style={{ background: 'var(--f-card)', borderColor: ouvert ? s.couleur + '80' : 'var(--f-border)', transition: 'border-color 0.2s' }}>
                <div style={{ height: 3, background: s.couleur }} />
                <button onClick={() => setOuvertes(prev => ({ ...prev, [c.id]: !prev[c.id] }))}
                  className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-[var(--f-hover)] transition-all">
                  <div className="flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold"
                    style={{ background: s.couleur + '22', color: s.couleur, border: `1px solid ${s.couleur}44` }}>
                    {initiales(c.profils)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold" style={{ color: 'var(--f-heading)' }}>
                        {c.profils ? `${c.profils.prenom || ''} ${c.profils.nom || ''}`.trim() || 'Client' : 'Client anonyme'}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                        style={{ background: s.bg, color: s.couleur, border: `1px solid ${s.couleur}33` }}>{s.label}</span>
                      {nbLignes > 0 && <span className="text-xs" style={{ color: 'var(--f-muted)' }}>{nbLignes} produit{nbLignes > 1 ? 's' : ''}</span>}
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--f-muted)' }}>#{c.id.slice(0, 8).toUpperCase()}</p>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <p className="text-base font-bold" style={{ color: 'var(--f-accent)' }}>{c.total != null ? euros(c.total) : '—'}</p>
                    <p className="text-xs" style={{ color: 'var(--f-muted)' }}>{new Date(c.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                  </div>
                  <span style={{ color: 'var(--f-muted)', fontSize: '0.65rem', marginLeft: 4 }}>{ouvert ? '▲' : '▼'}</span>
                </button>

                {ouvert && (
                  <div className="border-t px-4 pt-4 pb-5 flex flex-col gap-4" style={{ borderColor: 'var(--f-border)' }}>
                    {c.lignes?.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: 'var(--f-muted)' }}>Produits commandés</p>
                        <div className="rounded-lg overflow-hidden border" style={{ borderColor: 'var(--f-border)' }}>
                          {c.lignes.map((l, i) => (
                            <div key={i} className="flex items-center gap-3 px-3 py-2.5 border-b last:border-b-0"
                              style={{ borderColor: 'var(--f-border)', background: i % 2 === 0 ? 'var(--f-bg)' : 'var(--f-card)' }}>
                              <span className="flex-1 text-sm font-medium" style={{ color: 'var(--f-heading)' }}>{l.nom || '—'}</span>
                              <span className="text-xs font-medium px-2" style={{ color: 'var(--f-text)' }}>× {l.quantite || 1}</span>
                              <span className="text-sm font-semibold" style={{ color: 'var(--f-accent)', minWidth: 60, textAlign: 'right' }}>
                                {l.prix_unitaire != null ? euros(l.prix_unitaire) : ''}
                              </span>
                            </div>
                          ))}
                          <div className="flex justify-end px-3 py-2.5" style={{ background: 'var(--f-sidebar)', borderTop: '1px solid var(--f-border)' }}>
                            <span className="text-sm font-bold" style={{ color: 'var(--f-accent)' }}>Total : {euros(c.total || 0)}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {c.adresse_livraison && (
                      <div className="rounded-lg px-3 py-2" style={{ background: 'var(--f-bg)', border: '1px solid var(--f-border)' }}>
                        <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--f-muted)' }}>Adresse de livraison</p>
                        <p className="text-sm" style={{ color: 'var(--f-heading)' }}>{c.adresse_livraison}</p>
                      </div>
                    )}

                    <div className="flex items-center gap-2 flex-wrap pt-1" style={{ borderTop: '1px solid var(--f-border)' }}>
                      <button onClick={() => navigate(`/admin/facture/${c.id}`)} className="text-sm px-3 py-1.5 rounded-lg font-medium"
                        style={{ background: 'var(--f-bg)', color: 'var(--f-heading)', border: '1px solid var(--f-border)' }}>Facture</button>
                      {c.statut === 'annulee' && (
                        <>
                          <button onClick={() => reactiver(c.id)} className="text-sm px-3 py-1.5 rounded-lg font-medium"
                            style={{ background: 'var(--f-bg)', color: 'var(--f-heading)', border: '1px solid var(--f-border)' }}>↺ Réactiver</button>
                          <button onClick={() => supprimer(c.id)} className="text-sm px-3 py-1.5 rounded-lg font-medium"
                            style={{ background: 'color-mix(in srgb, var(--f-danger) 15%, transparent)', color: 'var(--f-danger)', border: '1px solid color-mix(in srgb, var(--f-danger) 50%, transparent)' }}>Supprimer</button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default AdminCommandesHistorique
