import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CreditCard, ChefHat, Flame, Inbox, ImageOff, FilePen, CheckCircle2, ArrowRight, TrendingUp, Users, Package } from 'lucide-react'
import { supabase } from '../../supabase'

const euros = n => `${(parseFloat(n) || 0).toFixed(2)} €`

// Page d'accueil de l'admin : ce qui demande une action, puis quelques chiffres du mois.
function Aujourdhui() {
  const [d, setD] = useState(null)

  useEffect(() => {
    const debutMois = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()
    const il30Jours = new Date(Date.now() - 30 * 864e5).toISOString()
    Promise.all([
      supabase.from('commandes').select('statut, total, created_at').in('statut', ['autorisee', 'confirmee', 'en_preparation', 'expediee']),
      supabase.from('messages_contact').select('id, nom, message, created_at').eq('lu', false).order('created_at', { ascending: false }),
      supabase.from('produits').select('visible, photo_url'),
      supabase.from('visites').select('visiteur_id').gte('created_at', il30Jours),
    ]).then(([cmd, msg, prod, vis]) => {
      const commandes = cmd.data || []
      const parStatut = s => commandes.filter(c => c.statut === s)
      const produits = prod.data || []
      setD({
        aValider: parStatut('autorisee'),
        aPreparer: parStatut('confirmee'),
        enPreparation: parStatut('en_preparation'),
        messages: msg.data || [],
        brouillons: produits.filter(p => !p.visible).length,
        sansPhoto: produits.filter(p => p.visible && !p.photo_url).length,
        enVente: produits.filter(p => p.visible).length,
        caMois: commandes.filter(c => c.statut !== 'autorisee' && c.created_at >= debutMois).reduce((s, c) => s + (parseFloat(c.total) || 0), 0),
        commandesMois: commandes.filter(c => c.created_at >= debutMois).length,
        visiteurs: new Set((vis.data || []).map(v => v.visiteur_id)).size,
      })
    })
  }, [])

  if (!d) return <p style={{ color: 'var(--f-muted)' }}>Chargement…</p>

  const taches = [
    d.aValider.length && { Icon: CreditCard, couleur: 'var(--f-purple)', lien: '/admin/commandes?onglet=autorisee',
      titre: `${d.aValider.length} commande${d.aValider.length > 1 ? 's' : ''} à valider`,
      detail: `${euros(d.aValider.reduce((s, c) => s + parseFloat(c.total || 0), 0))} à encaisser` },
    d.aPreparer.length && { Icon: ChefHat, couleur: 'var(--f-accent)', lien: '/admin/commandes?onglet=confirmee',
      titre: `${d.aPreparer.length} commande${d.aPreparer.length > 1 ? 's' : ''} à préparer`, detail: 'Encaissées, à lancer' },
    d.enPreparation.length && { Icon: Flame, couleur: 'var(--f-amber)', lien: '/admin/commandes?onglet=en_preparation',
      titre: `${d.enPreparation.length} en préparation`, detail: 'À expédier quand elles sont prêtes' },
    d.messages.length && { Icon: Inbox, couleur: 'var(--f-blue)', lien: '/admin/messages',
      titre: `${d.messages.length} message${d.messages.length > 1 ? 's' : ''} non lu${d.messages.length > 1 ? 's' : ''}`,
      detail: d.messages[0] ? `Dernier : ${d.messages[0].nom || 'anonyme'} — « ${(d.messages[0].message || '').slice(0, 60)}… »` : '' },
    d.sansPhoto && { Icon: ImageOff, couleur: 'var(--f-soft-danger)', lien: '/admin/referentiel?filtre=sans_photo',
      titre: `${d.sansPhoto} produit${d.sansPhoto > 1 ? 's' : ''} en vente sans photo`, detail: "Une illustration s'affiche en attendant — glissez une photo dans la Bibliothèque" },
    d.brouillons && { Icon: FilePen, couleur: 'var(--f-muted)', lien: '/admin/referentiel?filtre=brouillon',
      titre: `${d.brouillons} fiche${d.brouillons > 1 ? 's' : ''} produit en brouillon`, detail: 'Préparées mais pas encore en vente : allumez leur interrupteur dans la Bibliothèque' },
  ].filter(Boolean)

  const chiffres = [
    { Icon: TrendingUp, label: 'Encaissé ce mois', valeur: euros(d.caMois) },
    { Icon: Package, label: 'Commandes ce mois', valeur: d.commandesMois },
    { Icon: Users, label: 'Visiteurs (30 jours)', valeur: d.visiteurs },
    { Icon: Flame, label: 'Produits en vente', valeur: d.enVente },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-2xl" style={{ color: 'var(--f-heading)' }}>Aujourd'hui</h2>
        <p className="text-sm" style={{ color: 'var(--f-muted)' }}>
          {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
      </div>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm uppercase tracking-wider" style={{ color: 'var(--f-muted)' }}>À faire</h3>
        {taches.length === 0 ? (
          <div className="flex items-center gap-3 rounded-xl border p-5" style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)' }}>
            <CheckCircle2 size={24} style={{ color: 'var(--f-success)' }} />
            <p style={{ color: 'var(--f-heading)' }}>Rien en attente. Tout est à jour !</p>
          </div>
        ) : taches.map(t => (
          <Link key={t.titre} to={t.lien}
            className="flex items-center gap-4 rounded-xl border p-4 transition-colors hover:bg-[var(--f-hover)]"
            style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)', borderLeft: `3px solid ${t.couleur}` }}>
            <t.Icon size={22} style={{ color: t.couleur }} className="shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-semibold" style={{ color: 'var(--f-heading)' }}>{t.titre}</p>
              {t.detail && <p className="text-xs truncate" style={{ color: 'var(--f-muted)' }}>{t.detail}</p>}
            </div>
            <ArrowRight size={18} style={{ color: 'var(--f-muted)' }} />
          </Link>
        ))}
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {chiffres.map(c => (
          <div key={c.label} className="rounded-xl border p-4 flex flex-col gap-1" style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)' }}>
            <c.Icon size={16} style={{ color: 'var(--f-accent)' }} />
            <p className="text-2xl f-display" style={{ color: 'var(--f-heading)' }}>{c.valeur}</p>
            <p className="text-xs" style={{ color: 'var(--f-muted)' }}>{c.label}</p>
          </div>
        ))}
      </section>
      <Link to="/admin/statistiques" className="text-sm self-start flex items-center gap-1" style={{ color: 'var(--f-accent)' }}>
        Statistiques détaillées <ArrowRight size={14} />
      </Link>
    </div>
  )
}

export default Aujourdhui
