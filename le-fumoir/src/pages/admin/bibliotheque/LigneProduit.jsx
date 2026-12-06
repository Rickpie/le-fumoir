import { useRef, useState } from 'react'
import { Pencil, Copy, Trash2, Loader2, ImagePlus } from 'lucide-react'
import Interrupteur from '../../../components/admin/Interrupteur'
import { deuxDecimales } from '../../../utils/montant'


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
const formatPrix = v => {
  const n = parseFloat(v) || 0
  return `${Number.isInteger(n) ? n : n.toFixed(2).replace('.', ',')} €`
}

// Prix en boutique : affiché comme un prix (cliquer pour le modifier), avec l'écart au prix conseillé dessous
export function ChampPrix({ produit, prixConseille, onValide }) {
  const [edition, setEdition] = useState(false)
  const prix = parseFloat(produit.prix) || 0
  const ecart = prixConseille > 0 ? Math.round((prix - prixConseille) * 100) / 100 : null
  const couleur = ecart < 0 ? 'var(--f-soft-danger)' : 'var(--f-heading)'

  return (
    <span className="flex flex-col items-end leading-tight whitespace-nowrap">
      {edition ? (
        <input type="number" step="0.01" min="0" autoFocus defaultValue={deuxDecimales(produit.prix)}
          onBlur={e => { setEdition(false); if (parseFloat(e.target.value) !== parseFloat(produit.prix)) onValide(e.target.value) }}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setEdition(false) }}
          className="w-20 px-2 py-0.5 rounded border text-right text-sm font-semibold outline-none"
          style={{ borderColor: 'var(--f-accent)', background: 'var(--f-bg)', color: 'var(--f-heading)' }} />
      ) : (
        <button type="button" onClick={() => setEdition(true)} title="Cliquer pour modifier le prix en boutique"
          className="text-base font-semibold px-1 rounded hover:bg-[var(--f-hover)]" style={{ color: couleur }}>
          {formatPrix(prix)}
        </button>
      )}
      {ecart !== null && (
        <span className="text-[11px] px-1" style={{ color: ecart < 0 ? 'var(--f-soft-danger)' : ecart > 0 ? 'var(--f-success)' : 'var(--f-muted)' }}>
          {ecart === 0 ? '= conseillé' : ecart < 0 ? `−${formatPrix(-ecart)} / conseillé` : `+${formatPrix(ecart)} / conseillé`}
        </span>
      )}
    </span>
  )
}

// Pièce sans fiche produit : « — » cliquable ; le prix tapé crée la fiche en brouillon avec ce prix
export function PrixAFixer({ prixConseille, onValide }) {
  const [edition, setEdition] = useState(false)
  return edition ? (
    <input type="number" step="0.01" min="0" autoFocus defaultValue={deuxDecimales(prixConseille || '')}
      onBlur={e => { setEdition(false); if (parseFloat(e.target.value) > 0) onValide(e.target.value) }}
      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setEdition(false) }}
      className="w-20 px-2 py-0.5 rounded border text-right text-sm font-semibold outline-none"
      style={{ borderColor: 'var(--f-accent)', background: 'var(--f-bg)', color: 'var(--f-heading)' }} />
  ) : (
    <button type="button" onClick={() => setEdition(true)} className="text-base px-1 rounded hover:bg-[var(--f-hover)]"
      style={{ color: 'var(--f-muted)' }} title="Cliquer pour fixer un prix (la fiche se crée en brouillon)">—</button>
  )
}

// Un produit vendu : vignette, nom, prix, en vente, fiche, dupliquer, supprimer
export function LigneProduit({ produit, illustration, prixConseille, actions, etiquette }) {
  return (
    <div className="flex flex-wrap items-center gap-2 py-1">
      <Vignette photo={produit.photo_url} illustration={illustration} onFichier={f => actions.photo(produit, f)} taille="w-9 h-9" />
      <button onClick={() => actions.ouvrir(produit)} className="flex-1 min-w-[120px] text-left text-sm truncate hover:underline" style={{ color: 'var(--f-heading)' }}
        title="Ouvrir la fiche produit">
        {produit.nom}
        {!produit.visible && <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: 'var(--f-bg)', color: 'var(--f-muted)' }}>brouillon</span>}
        {etiquette && <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(217,113,43,0.15)', color: 'var(--f-accent)' }}>{etiquette}</span>}
      </button>
      {produit.formats?.length ? (
        <button onClick={() => actions.ouvrir(produit)} className="flex flex-col items-end leading-tight" title="Prix par format : ouvrir la fiche">
          <span className="text-base font-semibold" style={{ color: 'var(--f-heading)' }}>dès {Math.min(...produit.formats.map(f => parseFloat(f.prix) || 0)).toFixed(2)} €</span>
          <span className="text-[11px]" style={{ color: 'var(--f-muted)' }}>{produit.formats.length} format{produit.formats.length > 1 ? 's' : ''}</span>
        </button>
      ) : <ChampPrix produit={produit} prixConseille={prixConseille} onValide={v => actions.prix(produit, v)} />}
      <Interrupteur actif={produit.visible} onClick={() => actions.vente(produit)} />
      <button onClick={() => actions.ouvrir(produit)} title="Fiche produit (photos, description, épices…)" style={{ color: 'var(--f-text)' }}><Pencil size={14} /></button>
      <button onClick={() => actions.dupliquer(produit)} title="Dupliquer (copie en brouillon)" style={{ color: 'var(--f-text)' }}><Copy size={14} /></button>
      <button onClick={() => actions.supprimer(produit)} title="Supprimer ce produit" style={{ color: 'var(--f-danger)' }}><Trash2 size={14} /></button>
    </div>
  )
}
