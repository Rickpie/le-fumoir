import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabase'
import { useNotifications } from '../../context/NotificationContext'
import { euros } from '../../utils/montant'

const STATUTS = [
  { valeur: 'en_attente',     label: 'Paiement non finalisé',     couleur: 'var(--f-amber)', bg: '#8B6F2018' },
  { valeur: 'autorisee',      label: 'Autorisée',      couleur: 'var(--f-purple)', bg: 'color-mix(in srgb, var(--f-purple) 9%, transparent)' },
  { valeur: 'confirmee',      label: 'Confirmée',      couleur: 'var(--f-accent)', bg: '#5C6E3F18' },
  { valeur: 'en_preparation', label: 'En préparation', couleur: 'var(--f-success)', bg: '#6B8E4E18' },
]

const ETAPES = ['confirmee', 'en_preparation', 'expediee']
const STATUTS_ACTIFS = ['en_attente', 'autorisee', 'confirmee', 'en_preparation']

function getStatut(valeur) {
  const tous = [...STATUTS, { valeur: 'expediee', label: 'Expédiée', couleur: 'var(--f-blue)', bg: 'color-mix(in srgb, var(--f-blue) 9%, transparent)' }]
  return tous.find(s => s.valeur === valeur) || { label: valeur, couleur: '#FFFFFF', bg: '#FFFFFF10' }
}

function initiales(profil) {
  if (!profil) return '?'
  return ((profil.prenom || '')[0] + (profil.nom || '')[0]).toUpperCase() || '?'
}

function Stepper({ statut, onChanger }) {
  const etapeActuelle = ETAPES.indexOf(statut)
  return (
    <div className="flex items-center gap-0">
      {ETAPES.map((e, i) => {
        const s = getStatut(e)
        const fait = i < etapeActuelle
        const actuel = i === etapeActuelle
        return (
          <div key={e} className="flex items-center" style={{ flex: i < ETAPES.length - 1 ? 1 : 'none' }}>
            <button onClick={() => onChanger(e)} title={s.label}
              style={{ width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                border: (actuel || fait) ? `2px solid ${s.couleur}` : '2px solid var(--f-border)',
                background: actuel ? s.couleur : fait ? s.couleur + '40' : 'var(--f-bg)',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}>
              {fait ? <span style={{ color: s.couleur, fontSize: '0.75rem', fontWeight: 700 }}>✓</span>
                : actuel ? <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--f-bg)', display: 'block' }} />
                : <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--f-border)', display: 'block' }} />}
            </button>
            <div style={{ fontSize: '0.6rem', position: 'absolute', marginTop: 38, width: 60, textAlign: 'center', marginLeft: -14,
              color: actuel ? s.couleur : fait ? s.couleur + 'AA' : 'var(--f-muted)', fontWeight: actuel ? 600 : 400 }}>
              {s.label}
            </div>
            {i < ETAPES.length - 1 && (
              <div style={{ flex: 1, height: 2, background: fait ? getStatut(ETAPES[i]).couleur + '60' : 'var(--f-border)', margin: '0 2px' }} />
            )}
          </div>
        )
      })}
    </div>
  )
}

function ModalConfirmRemboursement({ commande, onConfirmer, onAnnuler, enCours }) {
  const [saisie, setSaisie] = useState('')
  const estRemboursement = commande?.statut !== 'autorisee'
  const valide = saisie === 'CONFIRMER'
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }}>
      <div className="rounded-2xl border p-6 max-w-md w-full flex flex-col gap-4"
        style={{ background: 'var(--f-bg)', borderColor: 'var(--f-danger)' }}>
        <div className="flex items-center gap-3">
          <span className="text-3xl">⚠️</span>
          <div>
            <p className="text-base font-bold" style={{ color: 'var(--f-danger)' }}>
              {estRemboursement ? 'Remboursement irréversible' : 'Annulation sans frais'}
            </p>
            <p className="text-xs" style={{ color: 'var(--f-muted)' }}>Cette action ne peut pas être annulée</p>
          </div>
        </div>
        <div className="rounded-xl p-4" style={{ background: 'color-mix(in srgb, var(--f-danger) 10%, transparent)', border: '1px solid color-mix(in srgb, var(--f-danger) 30%, transparent)' }}>
          {estRemboursement ? (
            <p className="text-sm" style={{ color: 'var(--f-text)' }}>
              Tu vas rembourser <strong style={{ color: 'var(--f-accent)' }}>{euros(commande.total || 0)}</strong> sur la carte du client.
              Le montant apparaîtra sous <strong>5 à 10 jours ouvrés</strong>.
            </p>
          ) : (
            <p className="text-sm" style={{ color: 'var(--f-text)' }}>
              Tu vas annuler l'autorisation de <strong style={{ color: 'var(--f-accent)' }}>{euros(commande.total || 0)}</strong>.
              La carte du client <strong>ne sera pas débitée</strong>.
            </p>
          )}
        </div>
        <div>
          <p className="text-xs mb-2" style={{ color: 'var(--f-text)' }}>Tape <strong style={{ color: 'var(--f-accent)' }}>CONFIRMER</strong> pour valider :</p>
          <input value={saisie} onChange={e => setSaisie(e.target.value.toUpperCase())} placeholder="CONFIRMER"
            autoFocus className="w-full px-3 py-2 rounded-lg border text-sm outline-none font-mono tracking-widest"
            style={{ background: 'var(--f-card)', borderColor: valide ? 'var(--f-success)' : 'var(--f-border)', color: 'var(--f-heading)' }} />
        </div>
        <div className="flex gap-3">
          <button onClick={onAnnuler} disabled={enCours}
            className="flex-1 py-2 rounded-lg text-sm font-semibold"
            style={{ background: 'var(--f-card)', color: 'var(--f-text)', border: '1px solid var(--f-border)' }}>Annuler</button>
          <button onClick={onConfirmer} disabled={!valide || enCours}
            className="flex-1 py-2 rounded-lg text-sm font-semibold transition-opacity"
            style={{ background: valide ? 'var(--f-danger)' : 'var(--f-border)', color: 'var(--f-on-accent)', opacity: enCours ? 0.6 : 1, cursor: valide && !enCours ? 'pointer' : 'not-allowed' }}>
            {enCours ? 'Traitement…' : estRemboursement ? 'Rembourser' : '✗ Annuler sans frais'}
          </button>
        </div>
      </div>
    </div>
  )
}

function AdminCommandesActives() {
  const { confirmer, notifier } = useNotifications()
  const navigate = useNavigate()
  const [commandes, setCommandes] = useState([])
  const [chargement, setChargement] = useState(true)
  const [filtreStatut, setFiltreStatut] = useState('')
  const [recherche, setRecherche] = useState('')
  const [ouvertes, setOuvertes] = useState({})
  const [modalRemboursement, setModalRemboursement] = useState(null)
  const [remboursementEnCours, setRemboursementEnCours] = useState(false)
  const [nouvelleCommande, setNouvelleCommande] = useState(false)

  async function charger() {
    const { data: rows } = await supabase
      .from('commandes')
      .select('*')
      .in('statut', STATUTS_ACTIFS)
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

  useEffect(() => {
    charger()

    const canal = supabase
      .channel('commandes-actives-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'commandes' }, async (payload) => {
        if (STATUTS_ACTIFS.includes(payload.new?.statut)) {
          setNouvelleCommande(true)
          setTimeout(() => setNouvelleCommande(false), 10000)
          await charger()
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'commandes' }, () => {
        charger()
      })
      .subscribe()

    return () => { supabase.removeChannel(canal) }
  }, [])

  async function changerStatut(id, statut) {
    await supabase.from('commandes').update({ statut }).eq('id', id)
    if (statut === 'expediee') {
      setCommandes(prev => prev.filter(c => c.id !== id))
    } else {
      setCommandes(prev => prev.map(c => c.id === id ? { ...c, statut } : c))
    }
  }

  async function encaisser(id) {
    if (!(await confirmer('Valider et encaisser le paiement de cette commande ?', { titre: 'Encaisser le paiement', texteBouton: 'Encaisser' }))) return
    const { error } = await supabase.functions.invoke('capturer-paiement', { body: { commandeId: id } })
    if (error) { notifier('Erreur : ' + error.message, 'erreur'); return }
    setCommandes(prev => prev.map(c => c.id === id ? { ...c, statut: 'confirmee' } : c))
  }

  async function confirmerRemboursement() {
    if (!modalRemboursement) return
    setRemboursementEnCours(true)
    const { error } = await supabase.functions.invoke('rembourser-commande', { body: { commandeId: modalRemboursement.id } })
    setRemboursementEnCours(false)
    setModalRemboursement(null)
    if (error) { notifier('Erreur : ' + error.message, 'erreur'); return }
    setCommandes(prev => prev.filter(c => c.id !== modalRemboursement.id))
  }

  async function supprimer(id) {
    if (!(await confirmer('ATTENTION — Supprimer définitivement cette commande ?\n\nCette action est irréversible. Elle ne remboursera pas le client.', { danger: true }))) return
    await supabase.from('commandes').delete().eq('id', id)
    setCommandes(prev => prev.filter(c => c.id !== id))
  }

  const commandesFiltrees = commandes.filter(c => {
    if (filtreStatut && c.statut !== filtreStatut) return false
    if (recherche.trim()) {
      const q = recherche.toLowerCase()
      const nomClient = `${c.profils?.prenom || ''} ${c.profils?.nom || ''}`.toLowerCase()
      const idStr = String(c.id).toLowerCase()
      if (!nomClient.includes(q) && !idStr.includes(q)) return false
    }
    return true
  })
  // Le CA potentiel ne compte que les commandes payées (les « en_attente » n'ont jamais été réglées)
  const commandesPayees = commandes.filter(c => c.statut !== 'en_attente')
  const caPotentiel = commandesPayees.reduce((s, c) => s + (parseFloat(c.total) || 0), 0)

  if (chargement) return <div className="flex items-center justify-center h-48"><p style={{ color: 'var(--f-muted)', fontSize: '0.875rem' }}>Chargement…</p></div>

  return (
    <div className="flex flex-col gap-6">
      {modalRemboursement && (
        <ModalConfirmRemboursement commande={modalRemboursement}
          onConfirmer={confirmerRemboursement} onAnnuler={() => setModalRemboursement(null)} enCours={remboursementEnCours} />
      )}

      {/* Notification nouvelle commande */}
      {nouvelleCommande && (
        <div className="rounded-xl border px-4 py-3 flex items-center gap-3 animate-pulse"
          style={{ background: 'color-mix(in srgb, var(--f-success) 12%, transparent)', borderColor: 'color-mix(in srgb, var(--f-success) 40%, transparent)' }}>
          <span style={{ fontSize: '1.25rem' }}>🔔</span>
          <p className="text-sm font-semibold flex-1" style={{ color: 'var(--f-success)' }}>
            Nouvelle commande reçue ! La liste vient d'être mise à jour.
          </p>
          <button onClick={() => setNouvelleCommande(false)} className="text-xs" style={{ color: 'var(--f-muted)' }}>✕</button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: 'CA potentiel', valeur: euros(caPotentiel), sous: `${commandesPayees.length} commande${commandesPayees.length > 1 ? 's' : ''} payée${commandesPayees.length > 1 ? 's' : ''}`, couleur: 'var(--f-accent)' },
          { label: 'À préparer', valeur: commandes.filter(c => c.statut === 'en_preparation').length, sous: 'en cours de préparation', couleur: 'var(--f-success)' },
        ].map(({ label, valeur, sous, couleur }) => (
          <div key={label} className="rounded-xl p-4 border relative overflow-hidden" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, width: 3, bottom: 0, background: couleur, borderRadius: '12px 0 0 12px' }} />
            <p className="text-xs font-semibold uppercase tracking-widest mb-2 ml-1" style={{ color: 'var(--f-muted)' }}>{label}</p>
            <p className="text-3xl font-bold ml-1" style={{ color: couleur }}>{valeur}</p>
            <p className="text-xs mt-1 ml-1" style={{ color: 'var(--f-muted)' }}>{sous}</p>
          </div>
        ))}
      </div>

      {/* Recherche */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm" style={{ color: 'var(--f-muted)' }}>🔍</span>
        <input
          type="text"
          placeholder="Rechercher par nom de client ou n° de commande…"
          value={recherche}
          onChange={e => setRecherche(e.target.value)}
          className="w-full pl-9 pr-4 py-2 rounded-lg border text-sm outline-none"
          style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)', color: 'var(--f-heading)' }}
        />
        {recherche && (
          <button onClick={() => setRecherche('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: 'var(--f-muted)' }}>✕</button>
        )}
      </div>

      {/* Filtres */}
      <div className="flex gap-2 flex-wrap">
        <button onClick={() => setFiltreStatut('')}
          className="text-xs px-3 py-1.5 rounded-full font-medium"
          style={filtreStatut === '' ? { background: 'var(--f-accent)', color: 'var(--f-on-accent)' } : { background: 'var(--f-card)', color: 'var(--f-text)', border: '1px solid var(--f-border)' }}>
          Tout ({commandes.length})
        </button>
        {STATUTS.map(s => {
          const nb = commandes.filter(c => c.statut === s.valeur).length
          if (nb === 0) return null
          return (
            <button key={s.valeur} onClick={() => setFiltreStatut(s.valeur)}
              className="text-xs px-3 py-1.5 rounded-full font-medium"
              style={filtreStatut === s.valeur ? { background: s.couleur, color: 'var(--f-text)' } : { background: 'var(--f-card)', color: s.couleur, border: `1px solid ${s.couleur}44` }}>
              {s.label} ({nb})
            </button>
          )
        })}
      </div>

      {/* Liste */}
      {commandesFiltrees.length === 0 ? (
        <div className="text-center py-16" style={{ color: 'var(--f-muted)' }}>
          <p className="text-4xl mb-3">✅</p>
          <p className="text-sm">Aucune commande active en ce moment.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {commandesFiltrees.map(c => {
            const s = getStatut(c.statut)
            const ouvert = !!ouvertes[c.id]
            const nbLignes = (c.lignes || []).reduce((sum, l) => sum + (l.quantite || 1), 0)
            const prochaine = ETAPES[ETAPES.indexOf(c.statut) + 1]
            const prochaineS = prochaine ? getStatut(prochaine) : null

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
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <p className="text-base font-bold" style={{ color: 'var(--f-accent)' }}>{c.total != null ? euros(c.total) : '—'}</p>
                    <p className="text-xs" style={{ color: 'var(--f-muted)' }}>{new Date(c.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</p>
                  </div>
                  <span style={{ color: 'var(--f-muted)', fontSize: '0.65rem', marginLeft: 4 }}>{ouvert ? '▲' : '▼'}</span>
                </button>

                {ouvert && (
                  <div className="border-t px-4 pt-4 pb-5 flex flex-col gap-5" style={{ borderColor: 'var(--f-border)' }}>
                    {c.lignes?.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: 'var(--f-muted)' }}>Produits commandés</p>
                        <div className="rounded-lg overflow-hidden border" style={{ borderColor: 'var(--f-border)' }}>
                          {c.lignes.map((l, i) => (
                            <div key={i} className="flex items-center gap-3 px-3 py-2.5 border-b last:border-b-0"
                              style={{ borderColor: 'var(--f-border)', background: i % 2 === 0 ? 'var(--f-bg)' : 'var(--f-card)' }}>
                              <span className="flex-1 text-sm font-medium" style={{ color: 'var(--f-heading)' }}>
                                {l.nom || '—'}
                                {l.epices?.length > 0 && <span className="ml-2 text-xs font-normal" style={{ color: 'var(--f-muted)' }}>· {l.epices.map(e => e.nom).join(', ')}</span>}
                              </span>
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

                    {c.notes && (
                      <div className="rounded-lg px-3 py-2" style={{ background: 'var(--f-bg)', border: '1px solid var(--f-border)' }}>
                        <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--f-muted)' }}>Note client</p>
                        <p className="text-sm" style={{ color: 'var(--f-heading)' }}>{c.notes}</p>
                      </div>
                    )}

                    {c.adresse_livraison && (
                      <div className="rounded-lg px-3 py-2" style={{ background: 'var(--f-bg)', border: '1px solid var(--f-border)' }}>
                        <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--f-muted)' }}>Adresse de livraison</p>
                        <p className="text-sm" style={{ color: 'var(--f-heading)' }}>{c.adresse_livraison}</p>
                      </div>
                    )}

                    {c.statut === 'autorisee' && (
                      <div className="rounded-xl p-4 flex flex-col gap-3"
                        style={{ background: 'color-mix(in srgb, var(--f-purple) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--f-purple) 30%, transparent)' }}>
                        <p className="text-sm font-semibold" style={{ color: '#A78BFA' }}>⏳ Paiement pré-autorisé — carte non encore débitée</p>
                        <p className="text-xs" style={{ color: 'var(--f-text)' }}>Valide pour encaisser, ou annule si tu ne peux pas honorer la commande (aucun débit).</p>
                        <div className="flex gap-2 flex-wrap">
                          <button onClick={() => encaisser(c.id)} className="text-sm px-4 py-2 rounded-lg font-semibold"
                            style={{ background: 'var(--f-success)', color: 'var(--f-on-accent)' }}>Valider & Encaisser</button>
                          <button onClick={() => setModalRemboursement(c)} className="text-sm px-4 py-2 rounded-lg font-semibold"
                            style={{ background: 'color-mix(in srgb, var(--f-danger) 15%, transparent)', color: 'var(--f-danger)', border: '1px solid color-mix(in srgb, var(--f-danger) 30%, transparent)' }}>✗ Annuler sans frais</button>
                        </div>
                      </div>
                    )}

                    {['confirmee', 'en_preparation', 'expediee'].includes(c.statut) && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color: 'var(--f-muted)' }}>Avancement</p>
                        <div className="relative" style={{ paddingBottom: 24 }}>
                          <Stepper statut={c.statut} onChanger={(val) => changerStatut(c.id, val)} />
                        </div>
                        {prochaineS && (
                          <button onClick={() => changerStatut(c.id, prochaine)} className="mt-2 text-sm px-4 py-2 rounded-lg font-semibold"
                            style={{ background: prochaineS.couleur, color: 'var(--f-text)' }}>
                            → {prochaine === 'expediee' ? 'Marquer comme expédiée (→ Historique)' : `Passer à : ${prochaineS.label}`}
                          </button>
                        )}
                      </div>
                    )}

                    <div className="flex items-center gap-2 flex-wrap pt-1" style={{ borderTop: '1px solid var(--f-border)' }}>
                      <button onClick={() => navigate(`/admin/facture/${c.id}`)} className="text-sm px-3 py-1.5 rounded-lg font-medium"
                        style={{ background: 'var(--f-bg)', color: 'var(--f-heading)', border: '1px solid var(--f-border)' }}>Facture</button>
                      {['confirmee', 'en_preparation'].includes(c.statut) && (
                        <button onClick={() => setModalRemboursement(c)} className="text-sm px-3 py-1.5 rounded-lg font-medium"
                          style={{ background: 'color-mix(in srgb, var(--f-danger) 10%, transparent)', color: 'var(--f-danger)', border: '1px solid color-mix(in srgb, var(--f-danger) 30%, transparent)' }}>Rembourser</button>
                      )}
                      {c.statut === 'en_attente' && (
                        <button onClick={() => supprimer(c.id)} className="text-sm px-3 py-1.5 rounded-lg font-medium"
                          style={{ background: 'color-mix(in srgb, var(--f-danger) 15%, transparent)', color: 'var(--f-danger)', border: '1px solid color-mix(in srgb, var(--f-danger) 50%, transparent)' }}>Supprimer</button>
                      )}
                      <span className="text-xs ml-auto" style={{ color: 'var(--f-muted)' }}>#{c.id.slice(0, 8).toUpperCase()}</span>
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

export default AdminCommandesActives
