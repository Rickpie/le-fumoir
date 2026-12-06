import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { euros } from '../utils/montant'

// Statistiques détaillées (les actions à mener sont sur la page « Aujourd'hui »).
function Admin() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    const now = new Date()
    const debutJour = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
    const debutSemaine = new Date(now.getTime() - 7 * 864e5).toISOString()
    const debutMois = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
    const compter = requete => requete.then(r => r.count || 0)
    const compterTable = table => supabase.from(table).select('*', { count: 'exact', head: true })

    Promise.all([
      compter(compterTable('produits').eq('visible', true)),
      compter(compterTable('produits')),
      compter(compterTable('commandes').eq('statut', 'en_preparation')),
      compter(compterTable('commandes').eq('statut', 'confirmee')),
      compter(compterTable('profils')),
      compter(compterTable('visites')),
      compter(compterTable('visites').gte('created_at', debutJour)),
      compter(compterTable('visites').gte('created_at', debutSemaine)),
      compter(compterTable('visites').gte('created_at', debutMois)),
      supabase.from('visites').select('visiteur_id, created_at').gte('created_at', debutSemaine),
      supabase.from('produits').select('nom, nbr_clics').eq('visible', true).order('nbr_clics', { ascending: false }).limit(5),
      // Chiffre d'affaires : toutes les commandes encaissées, quelle que soit leur étape ensuite
      supabase.from('commandes').select('total').in('statut', ['confirmee', 'en_preparation', 'expediee']),
    ]).then(([produitsActifs, produits, commandesEnPrepa, commandesConfirmees, inscrits,
      visitesTotales, visitesJour, visitesSemaine, visitesMois, { data: visitesRaw }, { data: topProduits }, { data: commandesCA }]) => {
      const visites = visitesRaw || []
      // Barres des 7 derniers jours
      const jours = Array.from({ length: 7 }, (_, i) => new Date(now.getTime() - (6 - i) * 864e5).toISOString().slice(0, 10))
      setStats({
        produitsActifs, produits, commandesEnPrepa, commandesConfirmees, inscrits,
        visitesTotales, visitesJour, visitesSemaine, visitesMois,
        visiteursUniques: new Set(visites.map(v => v.visiteur_id)).size,
        visitesParJour: jours.map(j => ({
          label: new Date(j).toLocaleDateString('fr-FR', { weekday: 'short' }),
          count: visites.filter(v => v.created_at?.slice(0, 10) === j).length,
        })),
        topProduits: topProduits || [],
        caTotal: (commandesCA || []).reduce((s, c) => s + (parseFloat(c.total) || 0), 0),
      })
    })
  }, [])

  if (!stats) return <p style={{ color: 'var(--f-muted)' }}>Chargement…</p>

  const maxVisites = Math.max(...stats.visitesParJour.map(j => j.count), 1)
  const maxClics = Math.max(...stats.topProduits.map(x => x.nbr_clics || 0), 1)

  return (
    <div className="flex flex-col gap-7 max-w-3xl">
      <h2 className="text-2xl" style={{ color: 'var(--f-heading)' }}>Statistiques</h2>

      {/* Visites — barres 7 jours */}
      <div className="rounded-xl border p-4" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
        <div className="flex items-start justify-between mb-4 flex-wrap gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--f-muted)' }}>Visites</p>
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl font-bold" style={{ color: 'var(--f-accent)' }}>{stats.visitesJour}</span>
              <span className="text-xs" style={{ color: 'var(--f-muted)' }}>aujourd'hui</span>
              <span className="text-xl font-semibold" style={{ color: 'var(--f-heading)' }}>{stats.visitesSemaine}</span>
              <span className="text-xs" style={{ color: 'var(--f-muted)' }}>sur 7 jours</span>
              <span className="text-xl font-semibold" style={{ color: 'var(--f-heading)' }}>{stats.visitesMois}</span>
              <span className="text-xs" style={{ color: 'var(--f-muted)' }}>ce mois</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs" style={{ color: 'var(--f-muted)' }}>Total</p>
            <p className="text-lg font-bold" style={{ color: 'var(--f-heading)' }}>{stats.visitesTotales}</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--f-muted)' }}>{stats.visiteursUniques} visiteurs uniques / 7 j</p>
          </div>
        </div>

        <div className="flex items-end gap-1.5" style={{ height: 56 }}>
          {stats.visitesParJour.map((j, i) => (
            <div key={i} className="flex flex-col items-center flex-1 gap-1">
              <div className="w-full rounded-t-sm"
                title={`${j.count} visite${j.count > 1 ? 's' : ''}`}
                style={{
                  height: j.count === 0 ? 3 : Math.max(6, Math.round((j.count / maxVisites) * 44)),
                  background: i === 6 ? 'var(--f-accent)' : 'color-mix(in srgb, var(--f-accent) 35%, transparent)',
                }} />
              <span className="text-center" style={{ fontSize: '0.6rem', color: 'var(--f-muted)' }}>{j.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Boutique et commandes */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--f-muted)' }}>Boutique et commandes</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            { label: 'Produits en vente', val: stats.produitsActifs, sous: `${stats.produits} au total`, couleur: 'var(--f-accent)' },
            { label: 'Clients inscrits', val: stats.inscrits, couleur: 'var(--f-amber)' },
            { label: 'À préparer', val: stats.commandesConfirmees, sous: 'encaissées', couleur: 'var(--f-success)' },
            { label: 'En préparation', val: stats.commandesEnPrepa, couleur: 'var(--f-success)' },
            { label: 'Encaissé au total', val: euros(stats.caTotal), couleur: stats.caTotal > 0 ? 'var(--f-success)' : 'var(--f-muted)' },
          ].map(s => (
            <div key={s.label} className="rounded-xl border p-4" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
              <p className="text-xs font-medium mb-2" style={{ color: 'var(--f-muted)' }}>{s.label}</p>
              <p className="text-3xl font-bold" style={{ color: s.couleur }}>{s.val}</p>
              {s.sous && <p className="text-xs mt-1" style={{ color: 'var(--f-muted)' }}>{s.sous}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Top produits par clics */}
      {stats.topProduits.length > 0 && (
        <div className="rounded-xl border p-4" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--f-muted)' }}>Produits les plus consultés</p>
          <div className="flex flex-col gap-2">
            {stats.topProduits.map((p, i) => (
              <div key={p.nom} className="flex items-center gap-3">
                <span className="text-xs w-4 text-right shrink-0" style={{ color: 'var(--f-muted)' }}>{i + 1}</span>
                <span className="text-sm flex-1 truncate" style={{ color: 'var(--f-heading)' }}>{p.nom}</span>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 rounded-full" style={{ width: 80, background: 'var(--f-bg-subtle)' }}>
                    <div className="h-full rounded-full" style={{ width: `${Math.round(((p.nbr_clics || 0) / maxClics) * 100)}%`, background: 'var(--f-accent)' }} />
                  </div>
                  <span className="text-xs w-8 text-right" style={{ color: 'var(--f-muted)' }}>{p.nbr_clics || 0}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default Admin
