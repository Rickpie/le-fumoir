import { useRef, useState } from 'react'

// Bouclier anti-robots invisible pour les formulaires publics (contact, inscription) :
// - un champ piège caché qu'un humain ne voit pas, mais que les robots remplissent ;
// - un délai minimum : un humain met plus de 3 secondes à remplir un formulaire.
// Ne gêne jamais un vrai visiteur (aucune case à cocher, aucun captcha).
const DELAI_MIN_MS = 3000

export function useAntiRobot() {
  const [ouvertLe] = useState(() => Date.now())
  const piegeRef = useRef(null)

  const piege = (
    <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
      <label>Ne pas remplir ce champ<input ref={piegeRef} type="text" name="site_web" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
    </div>
  )

  const estRobot = () => !!piegeRef.current?.value || Date.now() - ouvertLe < DELAI_MIN_MS

  return { piege, estRobot }
}
