import { useEffect, useState } from 'react'
import { NavLink, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ShoppingBag, BookOpen, Calculator, Flame, HelpCircle, Mail, Settings, ShoppingCart, User, LogOut, LogIn } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { usePanier } from '../../context/PanierContext'
import { supabase } from '../../supabase'

const navItems = [
  { path: '/boutique', label: 'Boutique', Icon: ShoppingBag },
  { path: '/guide', label: 'Guide', Icon: BookOpen },
  { path: '/calculatrice', label: 'Calculatrice', Icon: Calculator },
  { path: '/a-propos', label: 'À propos', Icon: Flame },
  { path: '/faq', label: 'FAQ', Icon: HelpCircle },
  { path: '/contact', label: 'Nous contacter', Icon: Mail },
]

function navLinkStyle(isActive) {
  return {
    color: isActive ? 'var(--f-accent)' : 'var(--f-heading)',
    background: isActive ? 'rgba(217,113,43,0.1)' : 'transparent',
    borderColor: isActive ? 'var(--f-accent)' : 'transparent',
  }
}

// Sur téléphone : menu coulissant (ouvert/fermé par Layout) ; sur ordinateur : colonne fixe
function Sidebar({ ouvert = false }) {
  const { utilisateur, profil, seDeconnecter } = useAuth()
  const { nombreArticles } = usePanier()
  const navigate = useNavigate()
  const [notifAdmin, setNotifAdmin] = useState(0)
  const estAdmin = profil?.role === 'admin'

  async function chargerNotifs() {
    const [{ count: msgs }, { count: cmds }] = await Promise.all([
      supabase.from('messages_contact').select('*', { count: 'exact', head: true }).eq('lu', false),
      // Seules les commandes payées (« autorisee ») attendent une action ; « en_attente » = paiement non finalisé
      supabase.from('commandes').select('*', { count: 'exact', head: true }).eq('statut', 'autorisee'),
    ])
    setNotifAdmin((msgs || 0) + (cmds || 0))
  }

  useEffect(() => {
    if (!estAdmin) return
    chargerNotifs()
  }, [estAdmin])

  async function handleDeconnexion() {
    try {
      await seDeconnecter()
    } finally {
      navigate('/')
    }
  }

  return (
    <aside
      className={`fixed md:sticky top-0 left-0 z-40 w-60 md:w-48 h-screen shrink-0 flex flex-col border-r overflow-y-auto transition-transform duration-300 md:translate-x-0 ${ouvert ? 'translate-x-0' : '-translate-x-full'}`}
      style={{ background: 'var(--f-sidebar)', borderColor: 'var(--f-border)' }}>

      {/* Logo */}
      <Link to="/" className="px-4 py-3 border-b flex justify-center shrink-0" style={{ borderColor: 'var(--f-border)' }}>
        <svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" style={{ width: '90px', height: '90px' }}>
          <circle cx="200" cy="200" r="185" fill="var(--f-sidebar)" stroke="var(--f-accent)" strokeWidth="6" />
          <circle cx="200" cy="200" r="170" fill="none" stroke="var(--f-accent)" strokeWidth="1.5" />
          <text x="200" y="190" textAnchor="middle" fontFamily="'Oswald', sans-serif" fontSize="92" fontWeight="700" fill="var(--f-accent)">PC</text>
          <text x="100" y="265" fontFamily="'Oswald', sans-serif" fontSize="38" fontWeight="500" fill="var(--f-accent)">Le Fumo</text>
          <text x="264" y="265" fontFamily="'Oswald', sans-serif" fontSize="38" fontWeight="500" fill="var(--f-accent)">r</text>
          <rect x="260" y="247" width="4" height="18" rx="1.6" fill="var(--f-accent)" />
          <path d="M262 244 Q256 232 262 223 Q268 232 262 244 Z" fill="var(--f-amber)" />
          <path d="M262 239 Q259 232 262 227 Q265 232 262 239 Z" fill="var(--f-accent)" />
        </svg>
      </Link>

      {/* Navigation */}
      <nav className="flex flex-col mt-3 flex-1">
        {navItems.map(({ path, label, Icon }) => (
          <NavLink
            key={path}
            to={path}
            className="flex items-center gap-3 px-4 py-2.5 text-sm transition-all border-l-2"
            style={({ isActive }) => navLinkStyle(isActive)}
          >
            <Icon size={17} strokeWidth={2} />
            <span>{label}</span>
          </NavLink>
        ))}

        {/* Lien Admin si admin */}
        {estAdmin && (
          <NavLink
            to="/admin"
            className="flex items-center gap-3 px-4 py-2.5 text-sm transition-all border-l-2"
            style={({ isActive }) => navLinkStyle(isActive)}
          >
            <Settings size={17} strokeWidth={2} />
            <span className="flex-1">Admin</span>
            {notifAdmin > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                style={{
                  fontSize: '0.65rem', padding: '1px 6px', borderRadius: '999px',
                  background: 'var(--f-danger)', color: '#fff', fontWeight: '700', lineHeight: 1.4,
                }}>
                {notifAdmin > 99 ? '99+' : notifAdmin}
              </motion.span>
            )}
          </NavLink>
        )}
      </nav>

      {/* Bas de sidebar */}
      <div className="border-t flex flex-col mt-auto" style={{ borderColor: 'var(--f-border)' }}>
        <NavLink
          to="/panier"
          className="flex items-center gap-3 px-4 py-2.5 text-sm border-l-2 border-transparent hover:bg-white/5 transition-all"
          style={{ color: 'var(--f-text)' }}
        >
          <ShoppingCart size={17} strokeWidth={2} />
          <span>Panier</span>
          {nombreArticles > 0 && (
            <span className="ml-auto text-xs font-medium rounded-full px-2 py-0.5" style={{ background: 'var(--f-accent)', color: '#FFFFFF' }}>{nombreArticles}</span>
          )}
        </NavLink>

        {utilisateur ? (
          <>
            <NavLink
              to="/profil"
              className="flex items-center gap-3 px-4 py-2.5 text-sm transition-all border-l-2"
              style={({ isActive }) => navLinkStyle(isActive)}
            >
              <User size={17} strokeWidth={2} />
              <span className="truncate">{profil?.prenom || 'Mon compte'}</span>
            </NavLink>
            <button
              onClick={handleDeconnexion}
              className="flex items-center gap-3 px-4 py-2.5 text-sm border-l-2 border-transparent hover:bg-white/5 transition-all text-left"
              style={{ color: 'var(--f-text)' }}
            >
              <LogOut size={17} strokeWidth={2} />
              <span>Déconnexion</span>
            </button>
          </>
        ) : (
          <NavLink
            to="/connexion"
            className="flex items-center gap-3 px-4 py-2.5 text-sm transition-all border-l-2"
            style={({ isActive }) => navLinkStyle(isActive)}
          >
            <LogIn size={17} strokeWidth={2} />
            <span>Connexion</span>
          </NavLink>
        )}
      </div>

    </aside>
  )
}

export default Sidebar
