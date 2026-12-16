import { Suspense, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Inbox, Package, Beef, History, Receipt, House, HelpCircle, Mail,
  Users, Thermometer, FileText, Landmark, Calculator, Menu, X,
} from 'lucide-react'
import { useCompteursAdmin } from '../../hooks/useCompteursAdmin'
import { ONGLETS_CATALOGUE } from './ongletsCatalogue'

// `compteur` : nom du compteur affiché en pastille à côté du lien
const ADMIN_NAV = [
  {
    groupe: null,
    items: [
      { path: '/admin', label: "Aujourd'hui", Icon: LayoutDashboard, exact: true },
      { path: '/admin/commandes', label: 'Commandes', Icon: Package, compteur: 'commandes' },
      { path: '/admin/referentiel', label: 'Catalogue', Icon: Beef, actifSur: ONGLETS_CATALOGUE.map(o => o.path) },
      { path: '/admin/calcul-rapide', label: 'Calcul rapide', Icon: Calculator },
      { path: '/admin/messages', label: 'Messages', Icon: Inbox, compteur: 'messages' },
      { path: '/admin/clients', label: 'Clients', Icon: Users },
    ],
  },
  {
    groupe: 'Contenu du site',
    items: [
      { path: '/admin/accueil', label: "Page d'accueil", Icon: House },
      { path: '/admin/faq', label: 'Questions fréquentes', Icon: HelpCircle },
      { path: '/admin/contact', label: 'Page de contact', Icon: Mail },
      { path: '/admin/doc-sechage', label: 'Guide de séchage', Icon: Thermometer },
    ],
  },
  {
    groupe: 'Réglages',
    items: [
      { path: '/admin/factures', label: 'Factures', Icon: Receipt },
      { path: '/admin/comptabilite', label: 'Comptabilité', Icon: Landmark },
      { path: '/admin/parametres-facturation', label: 'Modèle de facture', Icon: FileText },
      { path: '/admin/statistiques', label: 'Statistiques', Icon: History },
    ],
  },
]

function lienStyle(isActive) {
  return {
    color: isActive ? 'var(--f-accent)' : 'var(--f-text)',
    background: isActive ? 'color-mix(in srgb, var(--f-accent) 12%, transparent)' : 'transparent',
    borderColor: isActive ? 'var(--f-accent)' : 'transparent',
  }
}

function AdminLayout() {
  const compteurs = useCompteursAdmin()
  const [menuOuvert, setMenuOuvert] = useState(false)
  const { pathname } = useLocation()

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl" style={{ color: 'var(--f-heading)' }}>Panel admin</h1>
        <button
          className="lg:hidden flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border"
          style={{ background: 'var(--f-card)', color: 'var(--f-heading)', borderColor: 'var(--f-border)' }}
          onClick={() => setMenuOuvert(v => !v)}
          aria-expanded={menuOuvert}
        >
          {menuOuvert ? <X size={16} /> : <Menu size={16} />} Menu admin
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 items-start">
        <nav
          className={`${menuOuvert ? 'flex' : 'hidden'} lg:flex flex-col gap-0.5 w-full lg:w-56 shrink-0 rounded-2xl border p-2 lg:sticky lg:top-4`}
          style={{ background: 'var(--f-sidebar)', borderColor: 'var(--f-border)' }}
        >
          {ADMIN_NAV.map((section, si) => (
            <div key={si} className="flex flex-col gap-0.5">
              {section.groupe && (
                <p className="text-[0.65rem] font-bold uppercase tracking-widest px-3 pt-3 pb-1" style={{ color: 'var(--f-muted)' }}>
                  {section.groupe}
                </p>
              )}
              {section.items.map(({ path, label, Icon, exact, compteur, actifSur }) => (
                <NavLink
                  key={path}
                  to={path}
                  end={exact}
                  onClick={() => setMenuOuvert(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium border-l-2 transition-colors hover:bg-[var(--f-hover)]"
                  style={({ isActive }) => lienStyle(isActive || !!actifSur?.some(p => pathname.startsWith(p)))}
                >
                  <Icon size={16} strokeWidth={2} className="shrink-0" />
                  <span className="flex-1">{label}</span>
                  {compteur && compteurs[compteur] > 0 && (
                    <span className="text-[0.7rem] font-bold px-1.5 rounded-full" style={{ background: 'var(--f-danger)', color: 'var(--f-on-accent)' }}>
                      {compteurs[compteur]}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <section className="flex-1 min-w-0 w-full rounded-2xl border p-4 md:p-6"
          style={{ background: 'var(--f-bg)', borderColor: 'var(--f-border)' }}>
          <Suspense fallback={<p className="text-sm" style={{ color: 'var(--f-muted)' }}>Chargement…</p>}><Outlet /></Suspense>
        </section>
      </div>
    </div>
  )
}

export default AdminLayout
