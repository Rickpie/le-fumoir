import { useRef, useState } from 'react'
import { Pencil, Copy, Trash2, Loader2, ImagePlus } from 'lucide-react'
import Interrupteur from '../../../components/admin/Interrupteur'


// Vignette photo : cliquer pour choisir une image, ou glisser une photo depuis l'Explorateur.
// Sans photo : l'illustration de la catégorie apparaît en transparence.
export function Vignette({ photo, illustration, onFichier, taille = 'w-11 h-11' }) {
  const [survol, setSurvol] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const input = useRef(null)

  async function envoyer(fichier) {
    if (!fichier?.type?.startsWith('image/')) return
    setEnvoi(true)
    try { await onFichier(fichier) } finally { setEnvoi(false) }
  }

  return (
    <button type="button" onClick={() => input.current?.click()}
      onDragOver={e => { e.preventDefault(); setSurvol(true) }} onDragLeave={() => setSurvol(false)}
      onDrop={e => { e.preventDefault(); setSurvol(false); envoyer([...e.dataTransfer.files].find(f => f.type.startsWith('image/'))) }}
      title={photo ? 'Changer la photo principale (cliquer ou glisser une image)' : 'Ajouter une photo (cliquer ou glisser une image)'}
      className={`relative ${taille} rounded-lg overflow-hidden shrink-0 border flex items-center justify-center`}
      style={{ borderColor: survol ? 'var(--f-accent)' : 'var(--f-border)', borderStyle: photo ? 'solid' : 'dashed', background: 'var(--f-bg)' }}>
      {envoi ? <Loader2 size={16} className="animate-spin" style={{ color: 'var(--f-accent)' }} />
        : photo ? <img src={photo} alt="" className="w-full h-full object-cover" />
          : (
            <>
              {illustration && <img src={illustration} alt="" className="absolute inset-0 w-full h-full object-cover" style={{ opacity: 0.3 }} />}
              <ImagePlus size={15} className="relative" style={{ color: 'var(--f-muted)' }} />
            </>
          )}
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={e => { envoyer(e.target.files?.[0]); e.target.value = '' }} />
    </button>
  )
}

// Champ prix enregistré quand on quitte le champ (ou Entrée)
export function ChampPrix({ produit, prixConseille, onValide }) {
  const sous = prixConseille && parseFloat(produit.prix) < prixConseille
  return (
    <span className="flex items-center gap-1">
      <input type="number" step="0.01" min="0" defaultValue={produit.prix ?? ''} key={String(produit.prix)}
        onBlur={e => { if (String(e.target.value) !== String(produit.prix ?? '')) onValide(e.target.value) }}
        onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
        title={`Prix de vente actuel en boutique — cliquer pour le modifier${sous ? ` (en dessous du prix conseillé : ${prixConseille} €)` : ''}`}
        className="w-16 px-1 py-0.5 rounded border text-right text-base font-semibold outline-none bg-transparent hover:border-[var(--f-border)] focus:border-[var(--f-accent)] focus:bg-[var(--f-bg)] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        style={{ borderColor: 'transparent', color: sous ? 'var(--f-soft-danger)' : 'var(--f-heading)' }} />
      <span className="text-base font-semibold" style={{ color: sous ? 'var(--f-soft-danger)' : 'var(--f-heading)' }}>€</span>
      {prixConseille > 0 && (() => {
        const ecart = Math.round((parseFloat(produit.prix) - prixConseille) * 100) / 100
        if (!ecart) return <span className="text-[11px] w-9" style={{ color: 'var(--f-success)' }} title="Égal au prix conseillé">✓</span>
        return (
          <span className="text-[11px] w-9 font-semibold" style={{ color: ecart < 0 ? 'var(--f-soft-danger)' : 'var(--f-success)' }}
            title={ecart < 0 ? `${Math.abs(ecart)} € sous le prix conseillé` : `${ecart} € au-dessus du prix conseillé`}>
            {ecart > 0 ? '+' : '−'}{Math.abs(ecart)}
          </span>
        )
      })()}
    </span>
  )
}

// Un produit vendu : vignette, nom, prix, en vente, fiche, dupliquer, supprimer
export function LigneProduit({ produit, illustration, prixConseille, actions }) {
  return (
    <div className="flex flex-wrap items-center gap-2 py-1">
      <Vignette photo={produit.photo_url} illustration={illustration} onFichier={f => actions.photo(produit, f)} taille="w-9 h-9" />
      <button onClick={() => actions.ouvrir(produit)} className="flex-1 min-w-[120px] text-left text-sm truncate hover:underline" style={{ color: 'var(--f-heading)' }}
        title="Ouvrir la fiche produit">
        {produit.nom}
        {!produit.visible && <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: 'var(--f-bg)', color: 'var(--f-muted)' }}>brouillon</span>}
      </button>
      <ChampPrix produit={produit} prixConseille={prixConseille} onValide={v => actions.prix(produit, v)} />
      <Interrupteur actif={produit.visible} onClick={() => actions.vente(produit)} />
      <button onClick={() => actions.ouvrir(produit)} title="Fiche produit (photos, description, épices…)" style={{ color: 'var(--f-text)' }}><Pencil size={14} /></button>
      <button onClick={() => actions.dupliquer(produit)} title="Dupliquer (copie en brouillon)" style={{ color: 'var(--f-text)' }}><Copy size={14} /></button>
      <button onClick={() => actions.supprimer(produit)} title="Supprimer ce produit" style={{ color: 'var(--f-danger)' }}><Trash2 size={14} /></button>
    </div>
  )
}
