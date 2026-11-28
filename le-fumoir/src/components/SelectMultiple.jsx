import { useEffect, useRef, useState } from 'react'

const MAX_CHIPS = 3

function SelectMultiple({ label, options, selectionnes, onToggle, onSelectAll, onClearAll, afficherPrix = true }) {
  const [ouvert, setOuvert] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOuvert(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const inputStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }
  const selectionnesObjs = options.filter(o => selectionnes.includes(o.id))
  const visible = selectionnesObjs.slice(0, MAX_CHIPS)
  const reste = selectionnesObjs.length - MAX_CHIPS

  return (
    <div ref={ref} className="relative">
      <label className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>{label}</label>
      <button type="button" onClick={() => setOuvert(!ouvert)}
        className="w-full px-3 py-2 rounded-lg border text-sm outline-none text-left flex items-center gap-2"
        style={{ ...inputStyle, minHeight: '38px' }}>
        <span className="flex flex-wrap gap-1 flex-1">
          {selectionnes.length === 0 ? (
            <span style={{ color: 'var(--f-muted)' }}>Aucun sélectionné</span>
          ) : (
            <>
              {visible.map(o => (
                <span key={o.id} className="text-xs px-2 py-0.5 rounded-full font-medium"
                  style={{ background: 'var(--f-accent)', color: '#FFFFFF' }}>
                  {o.nom || o.titre}
                </span>
              ))}
              {reste > 0 && (
                <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                  style={{ background: 'var(--f-border)', color: 'var(--f-heading)' }}>
                  +{reste}
                </span>
              )}
            </>
          )}
        </span>
        <span style={{ color: 'var(--f-muted)', flexShrink: 0, fontSize: '0.65rem' }}>{ouvert ? '▲' : '▼'}</span>
      </button>

      {ouvert && (
        <div className="absolute z-10 mt-1 w-full max-h-56 overflow-y-auto rounded-lg border shadow-lg"
          style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          {(onSelectAll || onClearAll) && options.length > 0 && (
            <div className="flex gap-3 px-3 py-2" style={{ borderBottom: '1px solid var(--f-border)' }}>
              {onSelectAll && (
                <button type="button" onClick={onSelectAll}
                  className="text-xs" style={{ color: 'var(--f-accent)', textDecoration: 'underline' }}>
                  Tout cocher
                </button>
              )}
              {onClearAll && (
                <button type="button" onClick={onClearAll}
                  className="text-xs" style={{ color: 'var(--f-muted)', textDecoration: 'underline' }}>
                  Tout décocher
                </button>
              )}
            </div>
          )}
          {options.length === 0 ? (
            <p className="text-xs p-3" style={{ color: 'var(--f-text)' }}>Aucune option disponible.</p>
          ) : options.map(opt => (
            <label key={opt.id}
              className="flex items-center gap-2 px-3 py-2 text-sm cursor-pointer hover:bg-white/5"
              style={{ color: 'var(--f-heading)' }}>
              <input type="checkbox" checked={selectionnes.includes(opt.id)} onChange={() => onToggle(opt.id)} />
              {opt.nom || opt.titre}
              {afficherPrix && (opt.prix_supplement != null || opt.prix != null) && (
                <span style={{ color: 'var(--f-accent)' }}>
                  (+{opt.prix_supplement ?? opt.prix}€)
                </span>
              )}
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

export default SelectMultiple
