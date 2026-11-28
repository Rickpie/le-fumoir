import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import Button from '../components/ui/Button'

// Remplace les fenêtres du navigateur (alert / confirm / prompt) par des messages
// intégrés au site :
//   const { notifier, confirmer, demanderTexte } = useNotifications()
//   notifier('Produit enregistré')                 → bandeau vert qui disparaît seul
//   notifier('Erreur : ...', 'erreur')             → bandeau rouge
//   if (!(await confirmer('Supprimer ?'))) return  → fenêtre Confirmer / Annuler
//   const url = await demanderTexte('URL du lien') → fenêtre avec un champ texte

const NotificationContext = createContext(null)

const STYLES = {
  succes: { Icon: CheckCircle2, couleur: 'var(--f-success)' },
  erreur: { Icon: XCircle, couleur: 'var(--f-danger)' },
  info: { Icon: Info, couleur: 'var(--f-blue)' },
}
const DUREE_MS = { succes: 3500, info: 4500, erreur: 7000 }

let prochainId = 1

export function NotificationProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const [dialogue, setDialogue] = useState(null) // { message, titre, danger, texteBouton, champ, resoudre }

  const fermerToast = useCallback(id => setToasts(t => t.filter(x => x.id !== id)), [])

  const notifier = useCallback((message, type = 'succes') => {
    const id = prochainId++
    setToasts(t => [...t, { id, message, type }])
    setTimeout(() => fermerToast(id), DUREE_MS[type] || 4000)
  }, [fermerToast])

  const confirmer = useCallback((message, options = {}) =>
    new Promise(resoudre => setDialogue({ message, ...options, resoudre })), [])

  const demanderTexte = useCallback((message, options = {}) =>
    new Promise(resoudre => setDialogue({ message, ...options, champ: options.valeur ?? '', resoudre })), [])

  function repondre(valeur) {
    dialogue?.resoudre(valeur)
    setDialogue(null)
  }

  return (
    <NotificationContext.Provider value={{ notifier, confirmer, demanderTexte }}>
      {children}

      {/* Bandeaux (en bas à droite) */}
      <div className="fixed bottom-4 right-4 left-4 sm:left-auto z-[100] flex flex-col gap-2 sm:w-96" aria-live="polite">
        <AnimatePresence>
          {toasts.map(({ id, message, type }) => {
            const { Icon, couleur } = STYLES[type] || STYLES.info
            return (
              <motion.div
                key={id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40 }}
                className="flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg"
                style={{ background: 'var(--f-card)', borderColor: couleur, color: 'var(--f-heading)' }}
                role={type === 'erreur' ? 'alert' : 'status'}
              >
                <Icon size={18} style={{ color: couleur, flexShrink: 0, marginTop: 1 }} />
                <p className="text-sm flex-1 whitespace-pre-line">{message}</p>
                <button onClick={() => fermerToast(id)} aria-label="Fermer" style={{ color: 'var(--f-muted)' }}>
                  <X size={16} />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      {/* Fenêtre de confirmation / saisie */}
      <AnimatePresence>
        {dialogue && <Dialogue dialogue={dialogue} repondre={repondre} />}
      </AnimatePresence>
    </NotificationContext.Provider>
  )
}

function Dialogue({ dialogue, repondre }) {
  const { message, titre, danger, texteBouton, champ } = dialogue
  const avecChamp = champ !== undefined
  const [texte, setTexte] = useState(champ ?? '')
  const refChamp = useRef(null)
  const annuler = useCallback(() => repondre(avecChamp ? null : false), [repondre, avecChamp])
  const valider = () => repondre(avecChamp ? texte : true)

  useEffect(() => {
    refChamp.current?.focus()
    const surTouche = e => { if (e.key === 'Escape') annuler() }
    window.addEventListener('keydown', surTouche)
    return () => window.removeEventListener('keydown', surTouche)
  }, [annuler])

  return (
    <motion.div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.6)' }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={annuler}
    >
      <motion.form
        role="dialog" aria-modal="true"
        initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-md rounded-2xl border p-6 flex flex-col gap-4"
        style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}
        onClick={e => e.stopPropagation()}
        onSubmit={e => { e.preventDefault(); valider() }}
      >
        <div className="flex items-start gap-3">
          {danger && <AlertTriangle size={22} style={{ color: 'var(--f-danger)', flexShrink: 0 }} />}
          <div className="flex flex-col gap-1">
            {titre && <h2 className="text-lg" style={{ color: 'var(--f-heading)' }}>{titre}</h2>}
            <p className="text-sm whitespace-pre-line" style={{ color: 'var(--f-text)' }}>{message}</p>
          </div>
        </div>
        {avecChamp && (
          <input
            ref={refChamp}
            value={texte}
            onChange={e => setTexte(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border text-sm outline-none"
            style={{ borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }}
          />
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={annuler}>Annuler</Button>
          <Button type="submit" variant={danger ? 'danger' : 'primary'} size="sm" autoFocus={!avecChamp}>
            {texteBouton || (avecChamp ? 'Valider' : danger ? 'Supprimer' : 'Confirmer')}
          </Button>
        </div>
      </motion.form>
    </motion.div>
  )
}

export function useNotifications() {
  return useContext(NotificationContext)
}
