import { useCallback, useEffect, useState } from 'react'
import { Plus, Trash2, Eye, EyeOff } from 'lucide-react'
import { supabase } from '../../supabase'
import { useNotifications } from '../../context/NotificationContext'
import { appliquerCategoriesOption, TABLES_OPTIONS } from './produits/donnees'
import Button from '../../components/ui/Button'
import { supplementConseille } from '../../utils/prixSuggere'
import { deuxDecimales, euros } from '../../utils/montant'
import { nb } from '../../utils/texte'

const champStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }

const TEXTES = {
  epices: { titre: 'Épices', exemple: 'Poivre noir, Paprika fumé, Ail des ours…' },
  inserts: { titre: 'Inserts & garnitures', exemple: 'Figue, Noisettes, Piment d’Espelette…' },
}

// Pastilles de catégories : null = toutes, [] = aucune, [ids] = celles-ci
function ChoixCategories({ valeur, categories, onChange, compact = false }) {
  const toutes = valeur == null
  const pastille = actif => (actif
    ? { background: 'color-mix(in srgb, var(--f-accent) 18%, transparent)', borderColor: 'var(--f-accent)', color: 'var(--f-heading)' }
    : { background: 'transparent', borderColor: 'var(--f-border)', color: 'var(--f-muted)' })
  const classe = `${compact ? 'text-[11px] px-2 py-0.5' : 'text-xs px-2.5 py-1'} rounded-full border`

  function basculer(id) {
    const actuelles = toutes ? categories.map(c => c.id) : valeur
    const suivantes = actuelles.includes(id) ? actuelles.filter(x => x !== id) : [...actuelles, id]
    onChange(suivantes.length === categories.length ? null : suivantes)
  }

  return (
    <div className="flex flex-wrap gap-1">
      <button type="button" className={classe} style={pastille(toutes)} onClick={() => onChange(toutes ? [] : null)}>Toutes</button>
      {categories.map(c => (
        <button key={c.id} type="button" className={classe} style={pastille(toutes || valeur.includes(c.id))} onClick={() => basculer(c.id)}>
          {c.nom}
        </button>
      ))}
    </div>
  )
}

// Coût d'un insert (achat + temps de travail) et supplément conseillé, comme pour les pièces de la Bibliothèque
function CoutInsert({ o, config, modifier }) {
  const s = supplementConseille(o, config)
  const actuel = parseFloat(o.prix_supplement) || 0
  const champ = (cle, label, unite, pas) => (
    <label className="flex items-center gap-1" title={label}>
      {label}
      <input type="number" step={pas} min="0" defaultValue={cle === 'cout_achat' ? deuxDecimales(o[cle] ?? 0) : (o[cle] ?? 0)} key={`${cle}${o.id}${o[cle]}`}
        onBlur={e => { const v = parseFloat(e.target.value) || 0; if (v !== (parseFloat(o[cle]) || 0)) modifier(o, { [cle]: cle === 'temps_min' ? Math.round(v) : v }) }}
        onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
        className="w-14 px-1.5 py-0.5 rounded border text-xs text-right outline-none" style={champStyle} />
      {unite}
    </label>
  )
  return (
    <div className="flex flex-wrap items-center gap-3 pl-2 text-xs" style={{ color: 'var(--f-muted)' }}>
      {champ('cout_achat', 'Achat', '€', '0.01')}
      {champ('temps_min', 'Temps', 'min', '1')}
      {s ? (
        <span className="flex items-center gap-2" title={`Revient ${euros(s.revient)} (achat ${euros(s.cout)} + ${euros(s.mainOeuvre)} de travail à ${s.tauxHoraire} €/h), + ${s.marge} % de marge et les charges`}>
          → conseillé <strong style={{ color: 'var(--f-accent)' }}>{euros(s.prix)}</strong>
          {Math.abs(s.prix - actuel) >= 0.01 && (
            <button type="button" onClick={() => modifier(o, { prix_supplement: s.prix })}
              className="px-1.5 py-0.5 rounded border" style={{ borderColor: 'var(--f-accent)', color: 'var(--f-accent)' }}>
              Appliquer
            </button>
          )}
        </span>
      ) : <span>→ indiquez l'achat et/ou le temps pour avoir un supplément conseillé</span>}
    </div>
  )
}

// Une liste d'options (épices ou inserts) : ajout rapide (plusieurs à la fois), catégories où
// l'option est proposée au client, modification sur place, masquage et suppression.
function ListeOptions({ config, table, options, usages, categories, recharger }) {
  const { notifier, confirmer } = useNotifications()
  const { titre, exemple } = TEXTES[table]
  const { lien, cle } = TABLES_OPTIONS[table]
  const [saisie, setSaisie] = useState('')
  const [prix, setPrix] = useState('')
  const [categoriesNouvelles, setCategoriesNouvelles] = useState(table === 'epices' ? null : [])

  async function ajouter() {
    // Plusieurs noms possibles : un par ligne, ou séparés par des virgules / points-virgules
    const existants = new Set(options.map(o => o.nom.toLowerCase()))
    const noms = [...new Set(saisie.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean))]
      .filter(n => !existants.has(n.toLowerCase()))
    if (!noms.length) { setSaisie(''); return notifier('Rien de nouveau à ajouter.', 'info') }
    if (Array.isArray(categoriesNouvelles) && !categoriesNouvelles.length) {
      return notifier('Choisissez au moins une catégorie où la proposer (ou « Toutes »).', 'erreur')
    }

    const { data, error } = await supabase.from(table)
      .insert(noms.map(nom => ({ nom, prix_supplement: parseFloat(prix) || 0, visible: true, categories: categoriesNouvelles })))
      .select('id')
    if (error) return notifier('Ajout impossible : ' + error.message, 'erreur')
    try {
      for (const o of data) await appliquerCategoriesOption(table, o.id, categoriesNouvelles, [])
    } catch (e) { notifier('Ajoutée, mais pas encore proposée sur les produits : ' + e.message, 'erreur') }

    notifier(`${noms.length > 1 ? `${noms.length} options ajoutées` : `« ${noms[0]} » ajoutée`} et proposée${noms.length > 1 ? 's' : ''} sur les produits concernés`)
    setSaisie(''); setPrix('')
    recharger()
  }

  async function changerCategories(o, valeur) {
    try {
      const { ajoutes, retires } = await appliquerCategoriesOption(table, o.id, valeur)
      const details = [ajoutes && `ajoutée à ${nb(ajoutes, 'produit')}`, retires && `retirée de ${nb(retires, 'produit')}`].filter(Boolean).join(', ')
      notifier(`« ${o.nom} » : ${details || 'à jour'}`)
    } catch (e) { notifier('Modification impossible : ' + e.message, 'erreur') }
    recharger()
  }

  async function modifier(o, champs) {
    const { error } = await supabase.from(table).update(champs).eq('id', o.id)
    if (error) notifier('Modification non enregistrée : ' + error.message, 'erreur')
    recharger()
  }

  async function supprimer(o) {
    const n = usages[o.id] || 0
    const ok = await confirmer(
      `Supprimer « ${o.nom} » ?${n ? `\nElle ne sera plus proposée sur ${n > 1 ? `les ${n} produits concernés` : 'le produit concerné'}.` : ''}\nAstuce : l'œil (masquer) la retire de la boutique sans la perdre.`,
      { danger: true })
    if (!ok) return
    await supabase.from(lien).delete().eq(cle, o.id)
    const { error } = await supabase.from(table).delete().eq('id', o.id)
    if (error) return notifier('Suppression impossible : ' + error.message, 'erreur')
    notifier(`« ${o.nom} » supprimée`)
    recharger()
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border p-4" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
      <h3 className="text-lg" style={{ color: 'var(--f-heading)' }}>{titre} <span className="text-sm" style={{ color: 'var(--f-muted)' }}>({options.length})</span></h3>

      {/* Ajout rapide */}
      <div className="flex flex-col gap-2 rounded-xl p-3" style={{ background: 'var(--f-bg-subtle)' }}>
        <textarea value={saisie} onChange={e => setSaisie(e.target.value)} rows={2}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ajouter() } }}
          placeholder={`Ajouter… (${exemple}) — plusieurs possibles, séparées par des virgules`}
          className="w-full px-3 py-2 rounded-lg border text-sm outline-none resize-y" style={champStyle} />
        <div className="flex flex-col gap-1">
          <span className="text-xs" style={{ color: 'var(--f-text)' }}>Proposée au client pour :</span>
          <ChoixCategories valeur={categoriesNouvelles} categories={categories} onChange={setCategoriesNouvelles} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Les épices ont un prix fixe (1re gratuite, +0,20 € les suivantes) : pas de supplément par épice */}
          {table === 'epices' ? (
            <span className="text-xs" style={{ color: 'var(--f-muted)' }}>Prix : 1ʳᵉ épice gratuite, +0,20 € par épice en plus</span>
          ) : (
            <label className="flex items-center gap-1 text-xs" style={{ color: 'var(--f-text)' }}>
              Supplément
              <input type="number" step="0.01" min="0" value={prix} onChange={e => setPrix(e.target.value)} placeholder="0"
                className="w-16 px-2 py-1 rounded border text-xs outline-none" style={champStyle} /> €
            </label>
          )}
          <Button size="sm" className="ml-auto" icon={<Plus size={14} />} onClick={ajouter} disabled={!saisie.trim()}>Ajouter</Button>
        </div>
      </div>

      {/* Liste éditable */}
      <div className="flex flex-col">
        {options.map(o => (
          <div key={o.id} className="flex flex-col gap-1.5 py-2 border-b last:border-b-0"
            style={{ borderColor: 'var(--f-border)', opacity: o.visible === false ? 0.55 : 1 }}>
            <div className="flex items-center gap-2">
              <input defaultValue={o.nom} key={`n${o.id}${o.nom}`} aria-label="Nom"
                onBlur={e => { const v = e.target.value.trim(); if (v && v !== o.nom) modifier(o, { nom: v }) }}
                onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
                className="flex-1 min-w-0 px-2 py-1 rounded border text-sm font-medium outline-none focus:border-[var(--f-accent)]"
                style={{ borderColor: 'transparent', background: 'transparent', color: 'var(--f-heading)' }} />
              <span className="text-[11px] whitespace-nowrap" style={{ color: 'var(--f-muted)' }} title="Nombre de produits qui la proposent">
                {usages[o.id] || 0} produit{(usages[o.id] || 0) > 1 ? 's' : ''}
              </span>
              {table !== 'epices' && (<>
              <input type="number" step="0.01" min="0" defaultValue={deuxDecimales(o.prix_supplement || 0)} key={`p${o.id}${o.prix_supplement}`}
                aria-label="Supplément" title="Supplément de prix pour le client"
                onBlur={e => { const v = parseFloat(e.target.value) || 0; if (v !== (parseFloat(o.prix_supplement) || 0)) modifier(o, { prix_supplement: v }) }}
                onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
                className="w-16 px-2 py-1 rounded border text-sm text-right outline-none" style={champStyle} />
              <span className="text-xs" style={{ color: 'var(--f-muted)' }}>€</span>
              </>)}
              <button onClick={() => modifier(o, { visible: o.visible === false })} title={o.visible === false ? 'Rendre visible' : 'Masquer de la boutique'}
                className="p-1.5 rounded hover:bg-[var(--f-hover)]" style={{ color: 'var(--f-text)' }}>
                {o.visible === false ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
              <button onClick={() => supprimer(o)} title="Supprimer" aria-label={`Supprimer ${o.nom}`} className="p-1.5 rounded hover:bg-[var(--f-hover)]" style={{ color: 'var(--f-danger)' }}>
                <Trash2 size={15} />
              </button>
            </div>
            {table === 'inserts' && <CoutInsert o={o} config={config} modifier={modifier} />}
            <div className="pl-2">
              <ChoixCategories compact valeur={o.categories} categories={categories} onChange={v => changerCategories(o, v)} />
            </div>
          </div>
        ))}
        {!options.length && <p className="text-sm py-4 text-center" style={{ color: 'var(--f-muted)' }}>Aucune pour le moment.</p>}
      </div>
    </section>
  )
}

function AdminOptions() {
  const [donnees, setDonnees] = useState(null)

  const recharger = useCallback(async () => {
    const [e, i, le, li, c, cfg] = await Promise.all([
      supabase.from('epices').select('*'),
      supabase.from('inserts').select('*'),
      supabase.from('produit_epices').select('epice_id'),
      supabase.from('produit_inserts').select('insert_id'),
      supabase.from('categories').select('id, nom').order('ordre', { nullsFirst: false }).order('nom'),
      supabase.from('config_calculateur').select('*'),
    ])
    const trier = l => (l || []).sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }))
    const compter = (l, k) => (l || []).reduce((acc, x) => ({ ...acc, [x[k]]: (acc[x[k]] || 0) + 1 }), {})
    setDonnees({
      epices: trier(e.data), inserts: trier(i.data), categories: c.data || [], config: cfg.data || [],
      usagesEpices: compter(le.data, 'epice_id'), usagesInserts: compter(li.data, 'insert_id'),
    })
  }, [])

  useEffect(() => { recharger() }, [recharger])

  if (!donnees) return <p style={{ color: 'var(--f-muted)' }}>Chargement…</p>

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-2xl" style={{ color: 'var(--f-heading)' }}>Épices & inserts</h2>
        <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
          Ce que le client peut choisir en commandant. Cliquez sur les catégories d'une option pour décider où elle est proposée
          (ex : Figue → Canard) : tous les produits de ces catégories sont mis à jour, y compris ceux créés plus tard.
        </p>
      </div>
      <div className="grid xl:grid-cols-2 gap-4 items-start">
        <ListeOptions table="epices" options={donnees.epices} usages={donnees.usagesEpices} categories={donnees.categories} recharger={recharger} />
        <ListeOptions table="inserts" config={donnees.config} options={donnees.inserts} usages={donnees.usagesInserts} categories={donnees.categories} recharger={recharger} />
      </div>
    </div>
  )
}

export default AdminOptions
