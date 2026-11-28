import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Menu, ShoppingCart } from 'lucide-react'
import Sidebar from './Sidebar'
import { usePanier } from '../../context/PanierContext'
import { PAGES_LEGALES_ACTIVES } from '../../config/entreprise'

function Layout() {
  const [menuOuvert, setMenuOuvert] = useState(false)
  const { pathname } = useLocation()
  const { nombreArticles } = usePanier()

  // Sur téléphone, le menu se referme à chaque changement de page
  useEffect(() => { setMenuOuvert(false) }, [pathname])

  return (
    <div className="flex min-h-screen" style={{ background: 'var(--f-bg)' }}>
      <Sidebar ouvert={menuOuvert} />

      {/* Voile derrière le menu ouvert (téléphone) */}
      {menuOuvert && (
        <div className="fixed inset-0 z-30 md:hidden" style={{ background: 'rgba(0,0,0,0.55)' }}
          onClick={() => setMenuOuvert(false)} />
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Barre du haut (téléphone uniquement) */}
        <header className="md:hidden sticky top-0 z-20 flex items-center justify-between px-4 py-3 border-b"
          style={{ background: 'var(--f-sidebar)', borderColor: 'var(--f-border)' }}>
          <button onClick={() => setMenuOuvert(true)} aria-label="Ouvrir le menu" style={{ color: 'var(--f-heading)' }}>
            <Menu size={24} />
          </button>
          <Link to="/" className="f-display text-lg tracking-wide" style={{ color: 'var(--f-accent)' }}>PC Le Fumoir</Link>
          <Link to="/panier" aria-label="Panier" className="relative" style={{ color: 'var(--f-heading)' }}>
            <ShoppingCart size={22} />
            {nombreArticles > 0 && (
              <span className="absolute -top-2 -right-2 text-[10px] font-bold rounded-full px-1.5"
                style={{ background: 'var(--f-accent)', color: '#fff' }}>{nombreArticles}</span>
            )}
          </Link>
        </header>

        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>

        <footer className="px-4 md:px-6 py-5 border-t text-xs flex flex-wrap gap-x-5 gap-y-2 justify-center"
          style={{ borderColor: 'var(--f-border)', color: 'var(--f-muted)' }}>
          <span>© {new Date().getFullYear()} PC Le Fumoir</span>
          {PAGES_LEGALES_ACTIVES && (
            <>
              <Link to="/mentions-legales" className="hover:underline">Mentions légales</Link>
              <Link to="/cgv" className="hover:underline">Conditions générales de vente</Link>
              <Link to="/confidentialite" className="hover:underline">Confidentialité</Link>
            </>
          )}
          <Link to="/contact" className="hover:underline">Contact</Link>
        </footer>
      </div>
    </div>
  )
}

export default Layout
