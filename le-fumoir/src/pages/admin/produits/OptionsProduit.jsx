import { useState } from 'react'
import { Plus, X, RotateCcw, ChevronDown } from 'lucide-react'
import { supabase } from '../../../supabase'
import { optionsParDefaut } from './donnees'
import { useNotifications } from '../../../context/NotificationContext'
import { supplementConseille } from '../../../utils/prixSuggere'
import { euros } from '../../../utils/montant'
import { nb } from '../../../utils/texte'

const TABLES = [['epices', 'épice', 'Épices'], ['inserts', 'insert', 'Inserts']]
const pastille = actif => (actif
  ? { background: 'color-mix(in srgb, var(--f-accent) 18%, transparent)', borderColor: 'var(--f-accent)', color: 'var(--f-heading)' }
  : { background: 'transparent', borderColor: 'var(--f-border)', color: 'var(--f-muted)' })

// « Ce que le client pourra choisir » : les épices et inserts de la catégorie, résumés en une ligne,
// + ce qui est ajouté ou retiré pour ce produit seulement.
function OptionsProduit({ catalogue, categorieId, nomCategorie, selection, onChange, onCree }) {
  const { notifier } = useNotifications()
  const [voirListe, setVoirListe] = useState(false)
  const [ajout, setAjout] = useState(false)
  const [recherche, setRecherche] = useState('')
  const [tableNouvelle, setTableNouvelle] = useState('epices')
  const [cout, setCout] = useState({ cout_achat: '', temps_min: '' }) // insert créé : achat et temps → supplément conseillé
  const nombre = v => parseFloat(String(v).replace(',', '.')) || 0
  const suggestionInsert = supplementConseille({ cout_achat: nombre(cout.cout_achat), temps_min: Math.round(nombre(cout.temps_min)) }, catalogue.config || [])

  const defaut = optionsParDefaut(catalogue, categorieId)
  const nom = (table, id) => catalogue[table].find(o => o.id === id)?.nom || '?'
  const plus = t => selection[t].filter(id => !defaut[t].includes(id))
  const moins = t => defaut[t].filter(id => !selection[t].includes(id))
  const ajuste = TABLES.some(([t]) => plus(t).length || moins(t).length)

  const ajouter = (t, id) => onChange(t, [...selection[t], id])
  const retirer = (t, id) => onChange(t, selection[t].filter(x => x !== id))

  // Options pas encore proposées pour ce produit, filtrées par la recherche
  const terme = recherche.trim().toLowerCase()
  const disponibles = TABLES.flatMap(([t, mot]) => catalogue[t]
    .filter(o => o.visible !== false && !selection[t].includes(o.id) && (!terme || o.nom.toLowerCase().includes(terme)))
    .map(o => ({ t, mot, o })))
  const existeDeja = TABLES.some(([t]) => catalogue[t].some(o => o.nom.toLowerCase() === terme))

  // Nouvelle option créée pour ce produit seulement (proposée à aucune catégorie)
  async function creer() {
    const propre = recherche.trim()
    if (!propre) return
    const { data, error } = await supabase.from(tableNouvelle)
      .insert({
        nom: propre, visible: true, categories: [],
        ...(tableNouvelle === 'inserts'
          ? { cout_achat: nombre(cout.cout_achat), temps_min: Math.round(nombre(cout.temps_min)), prix_supplement: suggestionInsert?.prix || 0 }
          : { prix_supplement: 0 }),
      }).select().single()
    if (error) return notifier(`Impossible de créer « ${propre} » : ${error.message}`, 'erreur')
    onCree(tableNouvelle, data)
    ajouter(tableNouvelle, data.id)
    setRecherche('')
    setCout({ cout_achat: '', temps_min: '' })
  }

  if (!categorieId) {
    return <p className="text-xs" style={{ color: 'var(--f-muted)' }}>Choisissez une catégorie : ses épices et inserts seront proposés automatiquement.</p>
  }

  return (
    <div className="flex flex-col gap-3 text-sm" style={{ color: 'var(--f-text)' }}>
      {/* Résumé : la catégorie */}
      <div className="flex flex-wrap items-center gap-2">
        <span>Ceux de la catégorie <strong style={{ color: 'var(--f-heading)' }}>« {nomCategorie} »</strong> :</span>
        <span style={{ color: 'var(--f-heading)' }}>{nb(defaut.epices.length, 'épice')} · {nb(defaut.inserts.length, 'insert')}</span>
        <button type="button" onClick={() => setVoirListe(v => !v)} className="flex items-center gap-1 text-xs" style={{ color: 'var(--f-accent)' }}>
          {voirListe ? 'masquer' : 'voir / en retirer'} <ChevronDown size={12} style={{ transform: voirListe ? 'rotate(180deg)' : 'none' }} />
        </button>
      </div>

      {voirListe && (
        <div className="flex flex-col gap-2 rounded-lg p-2" style={{ background: 'var(--f-bg-subtle)' }}>
          {TABLES.map(([t, , titre]) => (
            <div key={t} className="flex flex-wrap items-center gap-1">
              <span className="text-xs w-14 shrink-0" style={{ color: 'var(--f-muted)' }}>{titre}</span>
              {defaut[t].length === 0 && <span className="text-xs" style={{ color: 'var(--f-muted)' }}>aucun</span>}
              {defaut[t].map(id => {
                const on = selection[t].includes(id)
                return (
                  <button key={id} type="button" onClick={() => (on ? retirer(t, id) : ajouter(t, id))}
                    className="text-xs px-2 py-0.5 rounded-full border" style={pastille(on)}
                    title={on ? 'Cliquer pour la retirer de ce produit seulement' : 'Retirée pour ce produit — cliquer pour la remettre'}>
                    {nom(t, id)}
                  </button>
                )
              })}
            </div>
          ))}
          <p className="text-[11px]" style={{ color: 'var(--f-muted)' }}>
            Gris = retirée pour ce produit seulement. Pour changer toute la catégorie : bouton « Épices & inserts » de la catégorie dans la Bibliothèque.
          </p>
        </div>
      )}

      {/* Différences propres à ce produit */}
      {TABLES.map(([t, mot]) => plus(t).length > 0 && (
        <div key={`plus-${t}`} className="flex flex-wrap items-center gap-1">
          <span className="text-xs" style={{ color: 'var(--f-success)' }}>En plus ({mot}s) :</span>
          {plus(t).map(id => (
            <span key={id} className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border" style={pastille(true)}>
              {nom(t, id)}
              <button type="button" onClick={() => retirer(t, id)} title="Retirer" aria-label="Retirer"><X size={11} /></button>
            </span>
          ))}
        </div>
      ))}
      {TABLES.map(([t, mot]) => moins(t).length > 0 && (
        <div key={`moins-${t}`} className="flex flex-wrap items-center gap-1">
          <span className="text-xs" style={{ color: 'var(--f-soft-danger)' }}>Retiré(e)s ({mot}s) :</span>
          {moins(t).map(id => (
            <span key={id} className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border line-through" style={pastille(false)}>
              {nom(t, id)}
              <button type="button" onClick={() => ajouter(t, id)} title="Remettre" aria-label="Remettre" className="no-underline"><RotateCcw size={11} /></button>
            </span>
          ))}
        </div>
      ))}

      {/* Ajouter une épice / un insert pour ce produit */}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setAjout(v => !v)} className="flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--f-accent)' }}>
          <Plus size={13} /> Ajouter une épice ou un insert pour ce produit
        </button>
        {ajuste && (
          <button type="button" onClick={() => { onChange('epices', defaut.epices); onChange('inserts', defaut.inserts) }}
            className="flex items-center gap-1 text-xs" style={{ color: 'var(--f-muted)' }}>
            <RotateCcw size={12} /> Tout remettre comme la catégorie
          </button>
        )}
      </div>

      {ajout && (
        <div className="flex flex-col gap-2 rounded-lg p-2" style={{ background: 'var(--f-bg-subtle)' }}>
          <input autoFocus value={recherche} onChange={e => setRecherche(e.target.value)} placeholder="Chercher (ex : figue, poivre…)"
            className="px-3 py-1.5 rounded-lg border text-xs outline-none"
            style={{ borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }} />
          <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto">
            {disponibles.map(({ t, mot, o }) => (
              <button key={`${t}-${o.id}`} type="button" onClick={() => ajouter(t, o.id)}
                className="text-xs px-2 py-0.5 rounded-full border hover:bg-[var(--f-hover)]" style={{ borderColor: 'var(--f-border)', color: 'var(--f-text)' }}>
                + {o.nom} <span style={{ color: 'var(--f-muted)' }}>({mot})</span>
              </button>
            ))}
            {disponibles.length === 0 && <span className="text-xs" style={{ color: 'var(--f-muted)' }}>Rien à ajouter{terme ? ' pour cette recherche' : ''}.</span>}
          </div>
          {terme && !existeDeja && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span style={{ color: 'var(--f-muted)' }}>Créer « {recherche.trim()} » comme</span>
              <select value={tableNouvelle} onChange={e => setTableNouvelle(e.target.value)} className="px-2 py-1 rounded border text-xs"
                style={{ borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }}>
                <option value="epices">épice</option>
                <option value="inserts">insert</option>
              </select>
              {tableNouvelle === 'inserts' && (
                <>
                  {[['cout_achat', 'achat', '€', '0.01'], ['temps_min', 'temps', 'min', '1']].map(([cle, label, unite, pas]) => (
                    <label key={cle} className="flex items-center gap-1" style={{ color: 'var(--f-muted)' }}>
                      {label}
                      <input type="number" step={pas} min="0" value={cout[cle]} onChange={e => setCout(c => ({ ...c, [cle]: e.target.value }))} placeholder="0"
                        className="w-14 px-2 py-1 rounded border text-xs text-right" style={{ borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }} /> {unite}
                    </label>
                  ))}
                  <span style={{ color: 'var(--f-muted)' }}>
                    → supplément <strong style={{ color: 'var(--f-accent)' }}>{suggestionInsert ? euros(suggestionInsert.prix) : '0,00 €'}</strong>
                  </span>
                </>
              )}
              <button type="button" onClick={creer} className="px-2 py-1 rounded font-semibold" style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)' }}>Créer et ajouter</button>
              <span style={{ color: 'var(--f-muted)' }}>(pour ce produit seulement)</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default OptionsProduit
