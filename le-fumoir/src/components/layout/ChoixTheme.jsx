import { useState } from 'react'
import { Moon, Sun, Eye } from 'lucide-react'

// Les trois thèmes d'affichage (les couleurs sont dans index.css, [data-theme="…"])
const THEMES = [
  { id: 'sombre', label: 'Sombre', Icon: Moon },
  { id: 'clair', label: 'Clair', Icon: Sun },
  { id: 'confort', label: 'Confort visuel', Icon: Eye, aide: 'Contraste renforcé, texte plus grand, sans animations' },
]

function ChoixTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'sombre')

  function choisir(id) {
    setTheme(id)
    document.documentElement.dataset.theme = id
    try { localStorage.setItem('fumoir-theme', id) } catch { /* navigation privée : tant pis */ }
  }

  return (
    <div className="px-4 py-3">
      <p className="text-[0.7rem] uppercase tracking-wider mb-2" style={{ color: 'var(--f-muted)' }}>Affichage</p>
      <div role="radiogroup" aria-label="Thème d'affichage" className="flex rounded-lg border p-0.5 gap-0.5" style={{ borderColor: 'var(--f-border)' }}>
        {THEMES.map(({ id, label, Icon, aide }) => {
          const actif = theme === id
          return (
            <button key={id} type="button" role="radio" aria-checked={actif} aria-label={label} title={aide ? `${label} : ${aide}` : label}
              onClick={() => choisir(id)}
              className="flex-1 flex items-center justify-center py-1.5 rounded-md transition-colors"
              style={actif ? { background: 'var(--f-accent)', color: 'var(--f-on-accent)' } : { color: 'var(--f-text)' }}>
              <Icon size={16} strokeWidth={2} />
            </button>
          )
        })}
      </div>
      <p className="text-xs mt-1.5 text-center" style={{ color: 'var(--f-muted)' }}>{THEMES.find(t => t.id === theme)?.label}</p>
    </div>
  )
}

export default ChoixTheme
