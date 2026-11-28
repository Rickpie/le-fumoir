import { useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { creerOption } from './donnees'
import { useNotifications } from '../../../context/NotificationContext'

// Pastilles cliquables pour choisir les épices (ou inserts) d'un produit,
// avec création immédiate d'une nouvelle option : on tape son nom, Entrée → créée et cochée.
function ChoixOptions({ titre, table, options, selection, onChange, onCree, aide, categorieId = null }) {
  const { notifier } = useNotifications()
  const [nom, setNom] = useState('')
  const [prix, setPrix] = useState('')
  const [enCours, setEnCours] = useState(false)

  const visibles = options.filter(o => o.visible !== false)
  const toutCoche = visibles.length > 0 && visibles.every(o => selection.includes(o.id))

  function basculer(id) {
    onChange(selection.includes(id) ? selection.filter(x => x !== id) : [...selection, id])
  }

  async function ajouter() {
    const propre = nom.trim()
    if (!propre) return
    const existante = options.find(o => o.nom.toLowerCase() === propre.toLowerCase())
    if (existante) {
      if (!selection.includes(existante.id)) onChange([...selection, existante.id])
      setNom(''); setPrix('')
      return
    }
    setEnCours(true)
    try {
      const creee = await creerOption(table, propre, prix, categorieId)
      onCree(creee)
      onChange([...selection, creee.id])
      setNom(''); setPrix('')
    } catch (e) {
      notifier(`Impossible d'ajouter « ${propre} » : ${e.message}`, 'erreur')
    }
    setEnCours(false)
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold" style={{ color: 'var(--f-heading)' }}>
          {titre} <span className="font-normal" style={{ color: 'var(--f-muted)' }}>({selection.length}/{visibles.length})</span>
        </p>
        {visibles.length > 0 && (
          <button type="button" className="text-xs" style={{ color: 'var(--f-accent)' }}
            onClick={() => onChange(toutCoche ? [] : visibles.map(o => o.id))}>
            {toutCoche ? 'Tout décocher' : 'Tout cocher'}
          </button>
        )}
      </div>
      {aide && <p className="text-xs -mt-1" style={{ color: 'var(--f-muted)' }}>{aide}</p>}

      <div className="flex flex-wrap gap-1.5">
        {visibles.map(o => {
          const actif = selection.includes(o.id)
          return (
            <button key={o.id} type="button" onClick={() => basculer(o.id)}
              className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border transition-colors"
              style={actif
                ? { background: 'rgba(217,113,43,0.18)', borderColor: 'var(--f-accent)', color: 'var(--f-heading)' }
                : { background: 'transparent', borderColor: 'var(--f-border)', color: 'var(--f-muted)' }}>
              {actif && <Check size={12} />}
              {o.nom}
              {parseFloat(o.prix_supplement) > 0 && <span style={{ color: 'var(--f-amber)' }}>+{parseFloat(o.prix_supplement).toFixed(2)}€</span>}
            </button>
          )
        })}
      </div>

      <div className="flex gap-1.5">
        <input value={nom} onChange={e => setNom(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); ajouter() } }}
          placeholder={`Nouvelle option… (Entrée pour ajouter)`}
          className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border text-xs outline-none"
          style={{ borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }} />
        <input value={prix} onChange={e => setPrix(e.target.value)} type="number" step="0.01" min="0"
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); ajouter() } }}
          placeholder="+ €" title="Supplément de prix (facultatif)"
          className="w-16 px-2 py-1.5 rounded-lg border text-xs outline-none"
          style={{ borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }} />
        <button type="button" onClick={ajouter} disabled={enCours || !nom.trim()}
          className="px-2.5 rounded-lg border" aria-label="Ajouter"
          style={{ borderColor: 'var(--f-border)', color: 'var(--f-accent)', opacity: enCours || !nom.trim() ? 0.5 : 1 }}>
          <Plus size={15} />
        </button>
      </div>
    </div>
  )
}

export default ChoixOptions
