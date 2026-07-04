import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'

function Admin() {
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [showResetModal, setShowResetModal] = useState(false)
  const [resetSaisie, setResetSaisie] = useState('')
  const [resetEnCours, setResetEnCours] = useState(false)
  const [resetFait, setResetFait] = useState(false)

  useEffect(() => { chargerStats() }, [])

  async function remettreAZero() {
    if (resetSaisie !== 'LANCER') return
    setResetEnCours(true)
    await supabase.from('factures').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('commandes').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('messages_contact').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('avis').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('visites').delete().neq('visiteur_id', '__impossible__')
    const { data: { user } } = await supabase.auth.getUser()
    if (user) await supabase.from('profils').delete().neq('id', user.id)
    setResetEnCours(false)
    setResetFait(true)
    setShowResetModal(false)
    setResetSaisie('')
    await chargerStats()
  }

  async function chargerStats() {
    const [
      { count: produitsActifs },
      { count: produits },
      { count: tutoriels },
      { count: commandesEnAttente },
      { count: commandesAutorisees },
      { count: commandesEnPrepa },
      { count: commandesConfirmees },
      { count: inscrits },
      { count: messagesNonLus },
      { count: avisEnAttente },
    ] = await Promise.all([
      supabase.from('produits').select('*', { count: 'exact', head: true }).eq('visible', true),
      supabase.from('produits').select('*', { count: 'exact', head: true }),
      supabase.from('tutoriels').select('*', { count: 'exact', head: true }).eq('visible', true),
      supabase.from('commandes').select('*', { count: 'exact', head: true }).eq('statut', 'en_attente'),
      supabase.from('commandes').select('*', { count: 'exact', head: true }).eq('statut', 'autorisee'),
      supabase.from('commandes').select('*', { count: 'exact', head: true }).eq('statut', 'en_preparation'),
      supabase.from('commandes').select('*', { count: 'exact', head: true }).eq('statut', 'confirmee'),
      supabase.from('profils').select('*', { count: 'exact', head: true }),
      supabase.from('messages_contact').select('*', { count: 'exact', head: true }).eq('lu', false),
      supabase.from('avis').select('*', { count: 'exact', head: true }).eq('approuve', false),
    ])

    setStats({
      produitsActifs: produitsActifs || 0,
      produits: produits || 0,
      tutoriels: tutoriels || 0,
      commandesEnAttente: commandesEnAttente || 0,
      commandesAutorisees: commandesAutorisees || 0,
      commandesEnPrepa: commandesEnPrepa || 0,
      commandesConfirmees: commandesConfirmees || 0,
      inscrits: inscrits || 0,
      messagesNonLus: messagesNonLus || 0,
      avisEnAttente: avisEnAttente || 0,
    })
  }

  if (!stats) return (
    <div className="flex items-center justify-center h-40">
      <p style={{ color: 'var(--f-muted)', fontSize: '0.875rem' }}>Chargement...</p>
    </div>
  )

  const totalActif = stats.commandesEnAttente + stats.commandesAutorisees + stats.commandesEnPrepa
  const alertes = [
    stats.commandesAutorisees > 0 && {
      couleur: 'var(--f-purple)', bg: 'rgba(167,139,250,0.1)', border: 'rgba(167,139,250,0.35)',
      texte: `${stats.commandesAutorisees} commande${stats.commandesAutorisees > 1 ? 's' : ''} à encaisser`,
      sousTitre: 'Le client a payé — tu dois valider le paiement',
      lien: '/admin/commandes', cta: 'Voir les commandes →',
    },
    stats.commandesEnAttente > 0 && {
      couleur: 'var(--f-amber)', bg: 'rgba(139,111,32,0.1)', border: 'rgba(139,111,32,0.35)',
      texte: `${stats.commandesEnAttente} commande${stats.commandesEnAttente > 1 ? 's' : ''} en attente`,
      sousTitre: 'Commande créée — le client n\'a pas encore finalisé le paiement',
      lien: '/admin/commandes', cta: 'Voir les commandes →',
    },
    stats.messagesNonLus > 0 && {
      couleur: 'var(--f-blue)', bg: 'rgba(74,144,217,0.1)', border: 'rgba(74,144,217,0.35)',
      texte: `${stats.messagesNonLus} message${stats.messagesNonLus > 1 ? 's' : ''} non lu${stats.messagesNonLus > 1 ? 's' : ''}`,
      sousTitre: 'Des clients ont écrit via le formulaire de contact',
      lien: '/admin/messages', cta: 'Lire les messages →',
    },
    stats.avisEnAttente > 0 && {
      couleur: 'var(--f-amber)', bg: 'rgba(92,110,63,0.08)', border: 'rgba(92,110,63,0.3)',
      texte: `${stats.avisEnAttente} avis à modérer`,
      sousTitre: 'Des clients ont laissé un avis sur tes tutoriels',
      lien: '/admin/avis', cta: 'Modérer →',
    },
  ].filter(Boolean)

  return (
    <div className="flex flex-col gap-7 max-w-3xl">

      {/* Alertes / actions urgentes */}
      {alertes.length > 0 && (
        <div className="flex flex-col gap-2">
          {alertes.map((a, i) => (
            <button key={i} onClick={() => navigate(a.lien)}
              className="w-full text-left rounded-xl border p-4 flex items-center gap-4 transition-opacity hover:opacity-90"
              style={{ background: a.bg, borderColor: a.border }}>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold" style={{ color: a.couleur }}>{a.texte}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--f-text)' }}>{a.sousTitre}</p>
              </div>
              <span className="text-xs font-semibold shrink-0" style={{ color: a.couleur }}>{a.cta}</span>
            </button>
          ))}
        </div>
      )}

      {/* Raccourcis */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--f-muted)' }}>Accès rapide</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: 'Nouveau produit', icon: '🆕', lien: '/admin/produits' },
            { label: 'Commandes', icon: '📦', lien: '/admin/commandes', badge: totalActif || null },
            { label: 'Tutoriels', icon: '📖', lien: '/admin/tutoriels' },
            { label: 'Calculer un prix', icon: '🧮', lien: '/admin/calculateur' },
          ].map(item => (
            <button key={item.lien} onClick={() => navigate(item.lien)}
              className="relative rounded-xl border p-4 text-left hover:border-yellow-500/40 transition-colors"
              style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
              <span className="text-2xl block mb-2">{item.icon}</span>
              <span className="text-xs font-medium" style={{ color: 'var(--f-text)' }}>{item.label}</span>
              {item.badge > 0 && (
                <span className="absolute top-2 right-2 text-xs px-1.5 py-0.5 rounded-full font-bold"
                  style={{ background: 'var(--f-accent)', color: '#FFFFFF', fontSize: '0.65rem' }}>
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--f-muted)' }}>Vue d'ensemble</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            { label: 'Produits en vente', val: stats.produitsActifs, sous: `${stats.produits} au total`, couleur: 'var(--f-accent)' },
            { label: 'Tutoriels publiés', val: stats.tutoriels, couleur: 'var(--f-amber)' },
            { label: 'Clients inscrits', val: stats.inscrits, couleur: 'var(--f-amber)' },
            { label: 'Commandes confirmées', val: stats.commandesConfirmees, sous: 'payées et validées', couleur: 'var(--f-success)' },
            { label: 'En cours de préparation', val: stats.commandesEnPrepa, couleur: 'var(--f-success)' },
            { label: 'Messages non lus', val: stats.messagesNonLus, couleur: stats.messagesNonLus > 0 ? 'var(--f-blue)' : 'var(--f-muted)' },
          ].map(s => (
            <div key={s.label} className="rounded-xl border p-4" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
              <p className="text-xs font-medium mb-2" style={{ color: 'var(--f-muted)' }}>{s.label}</p>
              <p className="text-3xl font-bold" style={{ color: s.couleur }}>{s.val}</p>
              {s.sous && <p className="text-xs mt-1" style={{ color: 'var(--f-muted)' }}>{s.sous}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Zone lancement */}
      <div className="rounded-xl border p-5" style={{ borderColor: 'var(--f-border)', background: 'var(--f-sidebar)' }}>
        <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--f-muted)' }}>Préparation au lancement</p>
        <p className="text-sm mb-4" style={{ color: 'var(--f-text)' }}>
          Supprime toutes les données de test avant de rendre le site public : commandes, visites, messages, avis et comptes clients.
          Les produits, tutoriels et paramètres sont conservés.
        </p>
        {resetFait ? (
          <div className="rounded-lg px-4 py-3 text-sm font-medium" style={{ background: 'rgba(107,142,78,0.15)', color: 'var(--f-success)', border: '1px solid rgba(107,142,78,0.3)' }}>
            ✅ Remise à zéro effectuée — le site est prêt pour le lancement.
          </div>
        ) : (
          <button onClick={() => setShowResetModal(true)}
            className="px-4 py-2 rounded-lg text-sm font-semibold"
            style={{ background: 'rgba(176,58,46,0.15)', color: 'var(--f-danger)', border: '1px solid rgba(176,58,46,0.35)' }}>
            🚀 Remettre à zéro pour le lancement
          </button>
        )}
      </div>

      {/* Modale de confirmation reset */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)' }}>
          <div className="rounded-2xl border p-6 max-w-md w-full flex flex-col gap-4"
            style={{ background: 'var(--f-bg)', borderColor: 'var(--f-danger)' }}>
            <div className="flex items-start gap-3">
              <span className="text-3xl">🚨</span>
              <div>
                <p className="text-base font-bold" style={{ color: 'var(--f-danger)' }}>Action irréversible</p>
                <p className="text-xs mt-1" style={{ color: 'var(--f-muted)' }}>
                  Toutes les commandes, visites, messages, avis et comptes clients seront supprimés définitivement.
                </p>
              </div>
            </div>
            <div className="rounded-xl p-4" style={{ background: 'rgba(176,58,46,0.08)', border: '1px solid rgba(176,58,46,0.25)' }}>
              <p className="text-xs mb-1" style={{ color: 'var(--f-text)' }}>
                Tape <strong style={{ color: 'var(--f-danger)' }}>LANCER</strong> pour confirmer
              </p>
              <input
                value={resetSaisie}
                onChange={e => setResetSaisie(e.target.value)}
                placeholder="LANCER"
                className="w-full px-3 py-2 rounded-lg border text-sm outline-none mt-2"
                style={{ background: 'var(--f-bg)', borderColor: 'var(--f-border)', color: 'var(--f-heading)', letterSpacing: '0.05em' }}
              />
            </div>
            <div className="flex gap-2">
              <button onClick={() => { setShowResetModal(false); setResetSaisie('') }}
                className="flex-1 py-2 rounded-lg text-sm font-medium"
                style={{ background: 'var(--f-card)', color: 'var(--f-text)', border: '1px solid var(--f-border)' }}>
                Annuler
              </button>
              <button onClick={remettreAZero} disabled={resetSaisie !== 'LANCER' || resetEnCours}
                className="flex-1 py-2 rounded-lg text-sm font-semibold transition-opacity"
                style={{
                  background: resetSaisie === 'LANCER' ? 'var(--f-danger)' : 'var(--f-border)',
                  color: '#fff',
                  opacity: resetEnCours ? 0.6 : 1,
                  cursor: resetSaisie === 'LANCER' && !resetEnCours ? 'pointer' : 'not-allowed',
                }}>
                {resetEnCours ? 'Suppression...' : '🚀 Lancer'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default Admin
