import { Plus, Trash2, Sparkles } from 'lucide-react'
import { deuxDecimales } from '../../../utils/montant'

const champ = 'px-2 py-1.5 rounded-lg border text-sm outline-none focus:border-[var(--f-accent)]'
const champStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }

// Contenances d'un produit (ex : Huile 250 ml / 1 L, Sel 100 g / 1 kg).
// Chaque format : nom, quantité (g ou ml selon la pièce), méthode (emballage), temps, prix — avec son prix conseillé.
function FormatsProduit({ formats, onChange, catalogue, morceauId }) {
  const piece = catalogue.morceaux.find(m => m.id === morceauId)
  const unite = piece?.unite === 'L' ? 'ml' : 'g'

  const maj = (i, cle, valeur) => onChange(formats.map((f, j) => (j === i ? { ...f, [cle]: valeur } : f)))

  // Nom lisible d'une quantité : 250 → « 250 ml », 1000 → « 1 L » (ou g / kg)
  const nomAuto = q => {
    const n = parseFloat(q)
    if (!(n > 0)) return ''
    const grand = unite === 'ml' ? 'L' : 'kg'
    return n >= 1000 ? `${String(+(n / 1000).toFixed(2)).replace('.', ',')} ${grand}` : `${String(n).replace('.', ',')} ${unite}`
  }
  // La quantité remplit le nom tant qu'il est vide ou qu'il suit la quantité ; un nom fait d'un seul nombre reçoit son unité
  function majQuantite(i, q) {
    onChange(formats.map((f, j) => {
      if (j !== i) return f
      const suitLaQuantite = !f.nom.trim() || f.nom === nomAuto(f.quantite) || /^\d+([.,]\d+)?$/.test(f.nom.trim())
      return { ...f, quantite: q, ...(suitLaQuantite ? { nom: nomAuto(q) } : {}) }
    }))
  }
  const completerNom = (i, nom) => (/^\d+([.,]\d+)?$/.test(nom.trim()) ? maj(i, 'nom', nomAuto(nom.trim().replace(',', '.'))) : null)
  const ajouter = () => onChange([...formats, { nom: '', quantite: '', cout_emballage: '', temps_min: '', prix: '' }])
  const retirer = i => onChange(formats.filter((_, j) => j !== i))

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
        Vendu en plusieurs contenances (huile, sel…) ? Ajoutez un format par taille : le client choisira sur la fiche.
        Sans format, le produit a un seul prix (vente à la pièce). Les frais de la méthode de la pièce (étiquette…) s'ajoutent à chaque format.
        {!piece && formats.length > 0 && ' Reliez le produit à une pièce pour obtenir un prix conseillé.'}
      </p>

      {piece?.fume_avance && !(parseFloat(piece.cout_fumage_kg) > 0) && formats.length > 0 && (
        <p className="text-xs rounded-lg px-3 py-2" style={{ background: 'rgba(232,148,74,0.12)', color: 'var(--f-amber)' }}>
          ⚠ Pièce fumée d'avance sans coût de fumage : indiquez-le dans la Bibliothèque (flèche de la pièce), sinon le fumage n'est pas compté.
        </p>
      )}
      {formats.map((f, i) => {
        const s = piece ? catalogue.prixSuggerePourFormat(piece.id, f) : null
        return (
          <div key={i} className="flex flex-col gap-2 rounded-lg border p-3" style={{ borderColor: 'var(--f-border)', background: 'var(--f-bg-subtle)' }}>
            <div className="flex items-start gap-2">
              <label className="flex-1 min-w-0 flex flex-col gap-1">
                <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--f-muted)' }}>Nom affiché</span>
                <input value={f.nom} onChange={e => maj(i, 'nom', e.target.value)} onBlur={e => completerNom(i, e.target.value)} placeholder={unite === 'ml' ? 'ex : 250 ml' : 'ex : Pot de 100 g'}
                  className={champ} style={champStyle} />
              </label>
              <label className="w-24 flex flex-col gap-1">
                <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--f-muted)' }}>Quantité ({unite})</span>
                <input type="number" min="0" value={f.quantite} onChange={e => majQuantite(i, e.target.value)} placeholder={unite === 'ml' ? '250' : '100'}
                  className={`${champ} text-right`} style={champStyle} />
              </label>
              <button type="button" onClick={() => retirer(i)} title="Retirer ce format" className="mt-5 p-1" style={{ color: 'var(--f-danger)' }}>
                <Trash2 size={15} />
              </button>
            </div>
            <div className="flex items-start gap-2">
              <label className="flex-1 min-w-0 flex flex-col gap-1">
                <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--f-muted)' }}>Emballage (€)</span>
                <input type="number" step="0.01" min="0" value={f.cout_emballage ?? ''} onChange={e => maj(i, 'cout_emballage', e.target.value)}
                  onBlur={e => maj(i, 'cout_emballage', deuxDecimales(e.target.value))} placeholder="0.00 (bouteille, pot…)"
                  className={`${champ} text-right`} style={champStyle} />
              </label>
              <label className="w-20 flex flex-col gap-1">
                <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--f-muted)' }}>Temps (min)</span>
                <input type="number" min="0" value={f.temps_min} onChange={e => maj(i, 'temps_min', e.target.value)} placeholder="0"
                  className={`${champ} text-right`} style={champStyle} />
              </label>
              <label className="w-24 flex flex-col gap-1">
                <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--f-muted)' }}>Prix (€)</span>
                <input type="number" step="0.01" min="0" value={f.prix} onChange={e => maj(i, 'prix', e.target.value)} onBlur={e => maj(i, 'prix', deuxDecimales(e.target.value))} placeholder="0.00"
                  className={`${champ} text-right`} style={champStyle} />
              </label>
            </div>
            {s && (
              <div className="flex flex-wrap items-center gap-2 text-xs pl-1" style={{ color: 'var(--f-muted)' }}>
                {s.donneesSuffisantes ? (
                  <>
                    <span title={`Revient ${s.prixRevient.toFixed(2)} € (matière ${s.detail.coutMatiere.toFixed(2)} €, frais ${s.detail.fraisPreparation.toFixed(2)} €, tournée ${s.detail.fraisTournee.toFixed(2)} €, travail ${s.detail.mainOeuvre.toFixed(2)} €) + ${s.marge} %`}>
                      Conseillé : <strong style={{ color: 'var(--f-accent)' }}>{s.prix} €</strong>
                      {' '}(matière {s.detail.coutMatiere.toFixed(2)} € + frais et travail)
                    </span>
                    {parseFloat(f.prix) !== s.prix && (
                      <button type="button" onClick={() => maj(i, 'prix', deuxDecimales(s.prix))} className="flex items-center gap-1 font-semibold" style={{ color: 'var(--f-accent)' }}>
                        <Sparkles size={12} /> Appliquer {s.prix} €
                      </button>
                    )}
                  </>
                ) : <span>Pas de prix conseillé : ajoutez un relevé de prix à la pièce.</span>}
              </div>
            )}
          </div>
        )
      })}

      <button type="button" onClick={ajouter} className="self-start flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--f-accent)' }}>
        <Plus size={13} /> Ajouter un format
      </button>
    </div>
  )
}

export default FormatsProduit
