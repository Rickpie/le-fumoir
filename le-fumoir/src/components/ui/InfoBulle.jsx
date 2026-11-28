import { useEffect, useRef, useState } from 'react'
import { Info } from 'lucide-react'

// Petit (i) : explication au survol (ordinateur) ou au toucher (téléphone)
function InfoBulle({ texte, taille = 14 }) {
  const [ouvert, setOuvert] = useState(false)
  const ref = useRef(null)

  // Fermer en touchant ailleurs (téléphone)
  useEffect(() => {
    if (!ouvert) return
    const fermer = e => { if (!ref.current?.contains(e.target)) setOuvert(false) }
    document.addEventListener('pointerdown', fermer)
    return () => document.removeEventListener('pointerdown', fermer)
  }, [ouvert])

  return (
    <span ref={ref} className="relative inline-flex align-middle"
      onMouseEnter={() => setOuvert(true)} onMouseLeave={() => setOuvert(false)}>
      <button type="button" aria-label="Plus d'informations" aria-expanded={ouvert}
        onClick={e => { e.preventDefault(); e.stopPropagation(); setOuvert(o => !o) }}
        className="inline-flex p-0.5 rounded-full" style={{ color: 'currentColor', opacity: 0.8 }}>
        <Info size={taille} strokeWidth={2} />
      </button>
      {ouvert && (
        <span role="tooltip"
          className="absolute z-30 bottom-full mb-2 left-1/2 -translate-x-1/2 w-64 rounded-xl px-3 py-2.5 text-xs leading-relaxed text-left font-normal shadow-xl"
          style={{ background: 'var(--f-heading)', color: 'var(--f-card)' }}>
          {texte}
        </span>
      )}
    </span>
  )
}

export default InfoBulle
