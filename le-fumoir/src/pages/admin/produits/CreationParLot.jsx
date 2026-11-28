import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { X, Layers } from 'lucide-react'
import { enregistrerProduit, optionsParDefaut } from './donnees'
import Button from '../../../components/ui/Button'
import { useNotifications } from '../../../context/NotificationContext'

const champStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }

// Met en vente plusieurs pièces de la bibliothèque d'un coup : une fiche par pièce
// (vente à la demande, sans stock). Nom et prix conseillé pré-remplis ; les épices et
// inserts proposés au client suivent la catégorie de chaque pièce.
function CreationParLot({ catalogue, onFerme, onTermine }) {
  const { notifier } = useNotifications()
  const dejaEnVente = useMemo(() => new Set(catalogue.produits.map(p => p.morceau_id).filter(Boolean)), [catalogue.produits])

  const [lignes, setLignes] = useState(() => Object.fromEntries(catalogue.morceaux.map(m => {
    const s = catalogue.prixSuggerePour(m.id)
    return [m.id, { coche: false, nom: m.nom, prix: s?.donneesSuffisantes ? s.prix : '' }]
  })))
  const [communs, setCommuns] = useState({ allergenes: '', conservation: '', visible: false })
  const [voirDejaEnVente, setVoirDejaEnVente] = useState(false)
  const [enCours, setEnCours] = useState(null) // { fait, total }

  const majLigne = (id, champ, valeur) => setLignes(l => ({ ...l, [id]: { ...l[id], [champ]: valeur } }))
  const cochees = Object.entries(lignes).filter(([, l]) => l.coche)

  const parCategorie = catalogue.categories
    .map(c => ({ ...c, pieces: catalogue.morceaux.filter(m => m.categorie_id === c.id && (voirDejaEnVente || !dejaEnVente.has(m.id))) }))
    .filter(c => c.pieces.length)

  function cocherCategorie(cat, valeur) {
    setLignes(l => {
      const n = { ...l }
      cat.pieces.forEach(m => { n[m.id] = { ...n[m.id], coche: valeur } })
      return n
    })
  }

  async function creer() {
    const incompletes = cochees.filter(([, l]) => !l.nom.trim() || !(parseFloat(l.prix) > 0))
    if (incompletes.length) return notifier(`${incompletes.length} ligne(s) sans nom ou sans prix.`, 'erreur')

    setEnCours({ fait: 0, total: cochees.length })
    let reussis = 0
    for (const [morceauId, l] of cochees) {
      const piece = catalogue.morceaux.find(m => m.id === morceauId)
      try {
        await enregistrerProduit({
          ...communs, ...optionsParDefaut(catalogue, piece.categorie_id),
          nom: l.nom, prix: l.prix, morceau_id: morceauId, categorie_id: piece.categorie_id, photos: [],
        })
        reussis++
      } catch (e) {
        notifier(`« ${l.nom} » non créé : ${e.message}`, 'erreur')
      }
      setEnCours(c => ({ ...c, fait: c.fait + 1 }))
    }
    notifier(`${reussis} produit${reussis > 1 ? 's' : ''} créé${reussis > 1 ? 's' : ''}${communs.visible ? '' : ' en brouillon — ajoutez les photos puis mettez-les en vente'}`)
    onTermine()
  }

  return (
    <>
      <motion.div className="fixed inset-0 z-40" style={{ background: 'rgba(0,0,0,0.55)' }}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onFerme} />
      <motion.div
        className="fixed inset-2 sm:inset-6 z-50 rounded-2xl border flex flex-col overflow-hidden"
        style={{ background: 'var(--f-bg)', borderColor: 'var(--f-border)' }}
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
      >
        <header className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--f-border)' }}>
          <div>
            <h2 className="text-xl" style={{ color: 'var(--f-heading)' }}>Ajouter depuis la bibliothèque</h2>
            <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
              Cochez les pièces à mettre en vente — une fiche par pièce. Nom et prix conseillé sont pré-remplis,
              les épices et inserts proposés au client suivent la catégorie.
            </p>
          </div>
          <button onClick={onFerme} aria-label="Fermer" style={{ color: 'var(--f-muted)' }}><X size={22} /></button>
        </header>

        <div className="flex-1 overflow-y-auto grid lg:grid-cols-[1fr_320px]">
          <div className="p-5 flex flex-col gap-5">
            <label className="flex items-center gap-2 text-xs self-end" style={{ color: 'var(--f-muted)' }}>
              <input type="checkbox" checked={voirDejaEnVente} onChange={e => setVoirDejaEnVente(e.target.checked)} style={{ accentColor: 'var(--f-accent)' }} />
              Afficher aussi les pièces déjà en vente
            </label>
            {parCategorie.length === 0 && (
              <p className="text-sm" style={{ color: 'var(--f-muted)' }}>
                {catalogue.morceaux.length ? 'Toutes vos pièces sont déjà en vente.' : 'Aucune pièce dans la bibliothèque. Ajoutez-en dans Bibliothèque des pièces.'}
              </p>
            )}
            {parCategorie.map(cat => (
              <section key={cat.id} className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm uppercase tracking-wider" style={{ color: 'var(--f-accent)' }}>{cat.nom}</h3>
                  <div className="flex gap-3 text-xs">
                    <button onClick={() => cocherCategorie(cat, true)} style={{ color: 'var(--f-text)' }}>Tout cocher</button>
                    <button onClick={() => cocherCategorie(cat, false)} style={{ color: 'var(--f-muted)' }}>Aucun</button>
                  </div>
                </div>
                {cat.pieces.map(m => {
                  const l = lignes[m.id]
                  return (
                    <div key={m.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5"
                      style={{ background: l.coche ? 'rgba(217,113,43,0.08)' : 'transparent' }}>
                      <input type="checkbox" checked={l.coche} onChange={e => majLigne(m.id, 'coche', e.target.checked)}
                        className="w-4 h-4 shrink-0" style={{ accentColor: 'var(--f-accent)' }} />
                      <input value={l.nom} onChange={e => majLigne(m.id, 'nom', e.target.value)} disabled={!l.coche}
                        className="flex-1 min-w-0 px-2 py-1 rounded border text-sm outline-none disabled:opacity-60" style={champStyle} />
                      <input type="number" step="0.01" min="0" value={l.prix} onChange={e => majLigne(m.id, 'prix', e.target.value)}
                        disabled={!l.coche} placeholder="Prix"
                        className="w-24 px-2 py-1 rounded border text-sm outline-none text-right disabled:opacity-60" style={champStyle} />
                      <span className="text-xs w-4" style={{ color: 'var(--f-muted)' }}>€</span>
                      {dejaEnVente.has(m.id) && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full shrink-0" style={{ background: 'var(--f-bg-subtle)', color: 'var(--f-muted)' }}>
                          déjà en vente
                        </span>
                      )}
                    </div>
                  )
                })}
              </section>
            ))}
          </div>

          <aside className="p-5 border-t lg:border-t-0 lg:border-l flex flex-col gap-4" style={{ borderColor: 'var(--f-border)', background: 'var(--f-sidebar)' }}>
            <p className="text-sm font-semibold" style={{ color: 'var(--f-heading)' }}>Infos communes (facultatif)</p>
            <label className="flex flex-col gap-1 text-xs" style={{ color: 'var(--f-text)' }}>Allergènes
              <textarea rows={2} value={communs.allergenes} onChange={e => setCommuns(c => ({ ...c, allergenes: e.target.value }))}
                className="px-2 py-1.5 rounded border text-sm outline-none" style={champStyle} />
            </label>
            <label className="flex flex-col gap-1 text-xs" style={{ color: 'var(--f-text)' }}>Conservation / DLC
              <textarea rows={2} value={communs.conservation} onChange={e => setCommuns(c => ({ ...c, conservation: e.target.value }))}
                className="px-2 py-1.5 rounded border text-sm outline-none" style={champStyle} />
            </label>
            <label className="flex items-center gap-2 text-sm" style={{ color: 'var(--f-text)' }}>
              <input type="checkbox" checked={communs.visible} onChange={e => setCommuns(c => ({ ...c, visible: e.target.checked }))}
                style={{ accentColor: 'var(--f-accent)' }} />
              Mettre en vente directement
            </label>
          </aside>
        </div>

        <footer className="flex items-center justify-between gap-3 px-5 py-3 border-t" style={{ borderColor: 'var(--f-border)', background: 'var(--f-sidebar)' }}>
          <span className="text-sm" style={{ color: 'var(--f-text)' }}>
            {enCours ? `Création… ${enCours.fait}/${enCours.total}` : `${cochees.length} produit${cochees.length > 1 ? 's' : ''} sélectionné${cochees.length > 1 ? 's' : ''}`}
          </span>
          <Button onClick={creer} disabled={!cochees.length || !!enCours} icon={<Layers size={16} />}>
            Créer {cochees.length || ''} produit{cochees.length > 1 ? 's' : ''}
          </Button>
        </footer>
      </motion.div>
    </>
  )
}

export default CreationParLot
