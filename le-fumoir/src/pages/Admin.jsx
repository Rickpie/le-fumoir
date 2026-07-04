import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'

function Admin() {
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)

  useEffect(() => { chargerStats() }, [])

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
      supabase.from('avis').select('*', { count: 'exact', head: true }).eq('statut', 'en_attente'),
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
      <p style={{ color: '#7A6A50', fontSize: '0.875rem' }}>Chargement...</p>
    </div>
  )

  const totalActif = stats.commandesEnAttente + stats.commandesAutorisees + stats.commandesEnPrepa
  const alertes = [
    stats.commandesAutorisees > 0 && {
      couleur: '#F0B429', bg: 'rgba(240,180,41,0.1)', border: 'rgba(240,180,41,0.35)',
      texte: `${stats.commandesAutorisees} commande${stats.commandesAutorisees > 1 ? 's' : ''} à encaisser`,
      sousTitre: 'Le client a payé — tu dois valider le paiement',
      lien: '/admin/commandes', cta: 'Voir les commandes →',
    },
    stats.commandesEnAttente > 0 && {
      couleur: '#A78BFA', bg: 'rgba(167,139,250,0.1)', border: 'rgba(167,139,250,0.35)',
      texte: `${stats.commandesEnAttente} commande${stats.commandesEnAttente > 1 ? 's' : ''} en attente`,
      sousTitre: 'Paiement pré-autorisé, non encore encaissé',
      lien: '/admin/commandes', cta: 'Voir les commandes →',
    },
    stats.messagesNonLus > 0 && {
      couleur: '#4A90D9', bg: 'rgba(74,144,217,0.1)', border: 'rgba(74,144,217,0.35)',
      texte: `${stats.messagesNonLus} message${stats.messagesNonLus > 1 ? 's' : ''} non lu${stats.messagesNonLus > 1 ? 's' : ''}`,
      sousTitre: 'Des clients ont écrit via le formulaire de contact',
      lien: '/admin/messages', cta: 'Lire les messages →',
    },
    stats.avisEnAttente > 0 && {
      couleur: '#EDD98A', bg: 'rgba(237,217,138,0.08)', border: 'rgba(237,217,138,0.3)',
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
                <p className="text-xs mt-0.5" style={{ color: '#FFFFFF' }}>{a.sousTitre}</p>
              </div>
              <span className="text-xs font-semibold shrink-0" style={{ color: a.couleur }}>{a.cta}</span>
            </button>
          ))}
        </div>
      )}

      {/* Raccourcis */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: '#7A6A50' }}>Accès rapide</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: 'Nouveau produit', icon: '🆕', lien: '/admin/produits' },
            { label: 'Commandes', icon: '📦', lien: '/admin/commandes', badge: totalActif || null },
            { label: 'Tutoriels', icon: '📖', lien: '/admin/tutoriels' },
            { label: 'Calculer un prix', icon: '🧮', lien: '/admin/calculateur' },
          ].map(item => (
            <button key={item.lien} onClick={() => navigate(item.lien)}
              className="relative rounded-xl border p-4 text-left hover:border-yellow-500/40 transition-colors"
              style={{ background: '#2C2518', borderColor: '#4A3820' }}>
              <span className="text-2xl block mb-2">{item.icon}</span>
              <span className="text-xs font-medium" style={{ color: '#FFFFFF' }}>{item.label}</span>
              {item.badge > 0 && (
                <span className="absolute top-2 right-2 text-xs px-1.5 py-0.5 rounded-full font-bold"
                  style={{ background: '#F0B429', color: '#1E1912', fontSize: '0.65rem' }}>
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: '#7A6A50' }}>Vue d'ensemble</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            { label: 'Produits en vente', val: stats.produitsActifs, sous: `${stats.produits} au total`, couleur: '#F0B429' },
            { label: 'Tutoriels publiés', val: stats.tutoriels, couleur: '#EDD98A' },
            { label: 'Clients inscrits', val: stats.inscrits, couleur: '#EDD98A' },
            { label: 'Commandes confirmées', val: stats.commandesConfirmees, sous: 'payées et validées', couleur: '#6B8E4E' },
            { label: 'En cours de préparation', val: stats.commandesEnPrepa, couleur: '#6B8E4E' },
            { label: 'Messages non lus', val: stats.messagesNonLus, couleur: stats.messagesNonLus > 0 ? '#4A90D9' : '#7A6A50' },
          ].map(s => (
            <div key={s.label} className="rounded-xl border p-4" style={{ background: '#2C2518', borderColor: '#4A3820' }}>
              <p className="text-xs font-medium mb-2" style={{ color: '#7A6A50' }}>{s.label}</p>
              <p className="text-3xl font-bold" style={{ color: s.couleur }}>{s.val}</p>
              {s.sous && <p className="text-xs mt-1" style={{ color: '#7A6A50' }}>{s.sous}</p>}
            </div>
          ))}
        </div>
      </div>

    </div>
  )
}

export default Admin
