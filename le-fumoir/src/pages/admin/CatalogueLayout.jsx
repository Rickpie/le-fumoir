import { Suspense } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { ONGLETS_CATALOGUE } from './ongletsCatalogue'

function CatalogueLayout() {
  return (
    <div className="flex flex-col gap-5">
      <nav className="flex gap-1 border-b pb-2 -mt-1 overflow-x-auto lg:flex-wrap lg:overflow-visible [scrollbar-width:thin] [scrollbar-color:var(--f-border)_transparent]" style={{ borderColor: 'var(--f-border)' }}>
        {ONGLETS_CATALOGUE.map(({ path, label, Icon }) => (
          <NavLink key={path} to={path}
            className="flex items-center gap-1.5 text-sm px-2.5 py-1.5 rounded-lg border transition-colors hover:bg-[var(--f-hover)] whitespace-nowrap shrink-0"
            style={({ isActive }) => (isActive
              ? { borderColor: 'var(--f-accent)', background: 'color-mix(in srgb, var(--f-accent) 12%, transparent)', color: 'var(--f-heading)' }
              : { borderColor: 'transparent', color: 'var(--f-text)' })}>
            <Icon size={15} strokeWidth={2} /> {label}
          </NavLink>
        ))}
      </nav>
      <Suspense fallback={<p className="text-sm" style={{ color: 'var(--f-muted)' }}>Chargement…</p>}><Outlet /></Suspense>
    </div>
  )
}

export default CatalogueLayout
