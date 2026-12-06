import { useEffect, useState } from 'react'
import { Moon, Sun, Eye } from 'lucide-react'

// Les trois thèmes d'affichage (les couleurs sont dans index.css, [data-theme="…"])
const THEMES = [
  { id: 'sombre', label: 'Sombre', Icon: Moon },
  { id: 'clair', label: 'Clair', Icon: Sun },
  { id: 'confort', label: 'Confort visuel', Icon: Eye, aide: 'Contraste renforcé, texte plus grand, sans animations' },
]

function ChoixTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'sombre')

  // Applique le thème à la page ; il n'est mémorisé que lorsqu'on le choisit (voir choisir)
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])

  function choisir(id) {
    setTheme(id)
    try { localStorage.setItem('fumoir-theme', id) } catch { /* navigation privée : tant pis */ }
  }

  return (
    <div className="px-4 py-2.5">
      <p className="text-[0.7rem] uppercase tracking-wider mb-1.5" style={{ color: 'var(--f-muted)' }}>
        Affichage <span className="normal-case tracking-normal" style={{ color: 'var(--f-text)' }}>· {THEMES.find(t => t.id === theme)?.label}</span>
      </p>
      <div role="radiogroup" aria-label="Thème d'affichage" className="flex rounded-lg border p-0.5 gap-0.5" style={{ borderColor: 'var(--f-border)' }}>
        {THEMES.map(({ id, label, Icon, aide }) => {
          const actif = theme === id
          return (
            <button key={id} type="button" role="radio" aria-checked={actif} aria-label={label} title={aide ? `${label} : ${aide}` : label}
              onClick={() => choisir(id)}
              className="flex-1 flex items-center justify-center py-1 rounded-md transition-colors"
              style={actif ? { background: 'var(--f-accent)', color: 'var(--f-on-accent)' } : { color: 'var(--f-text)' }}>
              <Icon size={16} strokeWidth={2} />
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default ChoixTheme
