import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { supabase } from '../../supabase'

const adminNav = [
  {
    groupe: null,
    items: [
      { path: '/admin', label: 'Tableau de bord', icon: '📊', exact: true },
      { path: '/admin/messages', label: 'Messages reçus', icon: '📬', badge: true },
      { path: '/admin/commandes', label: 'Commandes en cours', icon: '📦' },
    ],
  },
  {
    groupe: 'Boutique',
    items: [
      { path: '/admin/produits', label: 'Mes produits', icon: '🥩' },
      { path: '/admin/calculateur', label: 'Calculer un prix', icon: '🧮' },
      { path: '/admin/historique-commandes', label: 'Commandes passées', icon: '📋' },
      { path: '/admin/factures', label: 'Factures', icon: '🧾' },
    ],
  },
  {
    groupe: 'Tutoriels',
    items: [
      { path: '/admin/tutoriels', label: 'Mes tutoriels', icon: '📖' },
      { path: '/admin/fichiers', label: 'Vendre des PDF', icon: '📄' },
      { path: '/admin/packs', label: 'Packs de tutoriels', icon: '🎁' },
    ],
  },
  {
    groupe: 'Site web',
    items: [
      { path: '/admin/accueil', label: "Page d'accueil", icon: '🏠' },
      { path: '/admin/faq', label: 'Questions fréquentes', icon: '❓' },
      { path: '/admin/contact', label: 'Page de contact', icon: '✉️' },
    ],
  },
  {
    groupe: 'Clients',
    items: [
      { path: '/admin/clients', label: 'Liste des clients', icon: '👥' },
      { path: '/admin/avis', label: 'Avis clients', icon: '⭐' },
      { path: '/admin/promos', label: 'Codes de réduction', icon: '🎟️' },
    ],
  },
  {
    groupe: 'Paramètres',
    items: [
      { path: '/admin/options', label: 'Épices & garnitures', icon: '🧂' },
      { path: '/admin/calculateur-config', label: 'Frais & suppléments', icon: '⚙️' },
      { path: '/admin/doc-sechage', label: 'Guide de séchage', icon: '🌡️' },
      { path: '/admin/referentiel', label: 'Bibliothèque des pièces', icon: '📚' },
      { path: '/admin/categories-tutoriels', label: 'Catégories de tutos', icon: '🏷️' },
      { path: '/admin/parametres-facturation', label: 'Modèle de facture', icon: '📝' },
    ],
  },
]

function AdminLayout() {
  const [messagesNonLus, setMessagesNonLus] = useState(0)
  const [sidebarOuverte, setSidebarOuverte] = useState(false)

  useEffect(() => { chargerCompteur() }, [])

  async function chargerCompteur() {
    const { count } = await supabase
      .from('messages_contact')
      .select('*', { count: 'exact', head: true })
      .eq('lu', false)
    setMessagesNonLus(count || 0)
  }

  const lienStyle = (isActive) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '8px 14px',
    borderRadius: '8px',
    fontSize: '0.875rem',
    fontWeight: '500',
    textDecoration: 'none',
    transition: 'background 0.15s',
    background: isActive ? 'var(--f-accent)' : 'transparent',
    color: isActive ? '#FFFFFF' : 'var(--f-heading)',
  })

  return (
    <div>
      {/* Titre + bouton menu mobile */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-medium" style={{ color: 'var(--f-heading)' }}>Panel Admin</h1>
        <button
          className="sm:hidden px-3 py-1.5 rounded-lg text-sm font-medium"
          style={{ background: 'var(--f-card)', color: 'var(--f-text)', border: '1px solid var(--f-border)' }}
          onClick={() => setSidebarOuverte(v => !v)}
        >
          {sidebarOuverte ? '✕ Fermer' : '☰ Menu'}
        </button>
      </div>

      <div className="flex gap-0" style={{ minHeight: '70vh' }}>
        {/* Sidebar */}
        <aside
          style={{
            width: '210px',
            minWidth: '210px',
            background: 'var(--f-sidebar)',
            borderRight: '1px solid var(--f-border)',
            borderRadius: '1rem 0 0 1rem',
            padding: '1rem 0.75rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
          className={sidebarOuverte ? '' : 'hidden sm:flex'}
        >
          {adminNav.map((section, si) => (
            <div key={si} style={{ marginBottom: section.groupe ? '4px' : '0' }}>
              {section.groupe && (
                <p style={{
                  fontSize: '0.65rem', fontWeight: '700', letterSpacing: '0.1em',
                  textTransform: 'uppercase', color: 'var(--f-muted)', padding: '12px 14px 4px', margin: 0,
                }}>
                  {section.groupe}
                </p>
              )}
              {!section.groupe && si > 0 && (
                <div style={{ height: '1px', background: 'var(--f-border)', margin: '8px 4px' }} />
              )}
              {section.items.map(item => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.exact}
                  style={({ isActive }) => lienStyle(isActive)}
                  onClick={() => setSidebarOuverte(false)}
                >
                  <span style={{ fontSize: '1rem' }}>{item.icon}</span>
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {item.badge && messagesNonLus > 0 && (
                    <span style={{
                      fontSize: '0.7rem', padding: '1px 7px', borderRadius: '999px',
                      background: 'var(--f-danger)', color: '#fff', fontWeight: '600',
                    }}>
                      {messagesNonLus}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </aside>

        {/* Contenu */}
        <main style={{
          flex: 1, minWidth: 0, padding: '1.5rem 1.75rem',
          background: 'var(--f-bg)', borderRadius: '0 1rem 1rem 0',
          border: '1px solid var(--f-border)', borderLeft: 'none',
        }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
