import { useCallback, useEffect, useState } from 'react'
import { Plus, Trash2, Eye, EyeOff } from 'lucide-react'
import { supabase } from '../../supabase'
import { useNotifications } from '../../context/NotificationContext'
import Button from '../../components/ui/Button'

const champStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }

const TABLES = {
  epices: { titre: 'Épices', lien: 'produit_epices', cle: 'epice_id', exemple: 'Poivre noir, Paprika fumé, Ail des ours…' },
  inserts: { titre: 'Inserts & garnitures', lien: 'produit_inserts', cle: 'insert_id', exemple: 'Noisettes, Piment d’Espelette…' },
}

// Une liste d'options (épices ou inserts) : ajout rapide (y compris plusieurs à la fois),
// modification directe dans la liste, masquage et suppression.
function ListeOptions({ table, options, usages, nbProduits, recharger }) {
  const { notifier, confirmer } = useNotifications()
  const { titre, lien, cle, exemple } = TABLES[table]
  const [saisie, setSaisie] = useState('')
  const [prix, setPrix] = useState('')
  const [partout, setPartout] = useState(table === 'epices')

  async function ajouter() {
    // Plusieurs noms possibles : un par ligne, ou séparés par des virgules / points-virgules
    const existants = new Set(options.map(o => o.nom.toLowerCase()))
    const noms = [...new Set(saisie.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean))]
      .filter(n => !existants.has(n.toLowerCase()))
    if (!noms.length) { setSaisie(''); return notifier('Rien de nouveau à ajouter.', 'info') }

    const { data, error } = await supabase.from(table)
      .insert(noms.map(nom => ({ nom, prix_supplement: parseFloat(prix) || 0, visible: true })))
      .select('id')
    if (error) return notifier('Ajout impossible : ' + error.message, 'erreur')

    if (partout && nbProduits > 0) {
      const { data: produits } = await supabase.from('produits').select('id')
      const liens = (produits || []).flatMap(p => data.map(o => ({ produit_id: p.id, [cle]: o.id })))
      if (liens.length) await supabase.from(lien).insert(liens)
    }
    notifier(`${noms.length} ${noms.length > 1 ? 'options ajoutées' : 'option ajoutée'}${partout && nbProduits ? ` à tous les produits (${nbProduits})` : ''}`)
    setSaisie(''); setPrix('')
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
      `Supprimer « ${o.nom} » ?${n ? `\nElle sera retirée des ${n} produit(s) qui la proposent.` : ''}\nAstuce : « Masquer » la retire de la boutique sans la perdre.`,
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
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1 text-xs" style={{ color: 'var(--f-text)' }}>
            Supplément
            <input type="number" step="0.01" min="0" value={prix} onChange={e => setPrix(e.target.value)} placeholder="0"
              className="w-16 px-2 py-1 rounded border text-xs outline-none" style={champStyle} /> €
          </label>
          <label className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--f-text)' }}>
            <input type="checkbox" checked={partout} onChange={e => setPartout(e.target.checked)} style={{ accentColor: 'var(--f-accent)' }} />
            Proposer sur tous les produits existants
          </label>
          <Button size="sm" className="ml-auto" icon={<Plus size={14} />} onClick={ajouter} disabled={!saisie.trim()}>Ajouter</Button>
        </div>
      </div>

      {/* Liste éditable */}
      <div className="flex flex-col">
        {options.map(o => (
          <div key={o.id} className="flex items-center gap-2 py-1.5 border-b last:border-b-0" style={{ borderColor: 'var(--f-border)', opacity: o.visible === false ? 0.55 : 1 }}>
            <input defaultValue={o.nom} key={`n${o.id}${o.nom}`} aria-label="Nom"
              onBlur={e => { const v = e.target.value.trim(); if (v && v !== o.nom) modifier(o, { nom: v }) }}
              onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
              className="flex-1 min-w-0 px-2 py-1 rounded border text-sm outline-none focus:border-[var(--f-accent)]"
              style={{ borderColor: 'transparent', background: 'transparent', color: 'var(--f-heading)' }} />
            <span className="text-[11px] whitespace-nowrap" style={{ color: 'var(--f-muted)' }} title="Nombre de produits qui la proposent">
              {usages[o.id] || 0} produit{(usages[o.id] || 0) > 1 ? 's' : ''}
            </span>
            <input type="number" step="0.01" min="0" defaultValue={parseFloat(o.prix_supplement) || 0} key={`p${o.id}${o.prix_supplement}`}
              aria-label="Supplément"
              onBlur={e => { const v = parseFloat(e.target.value) || 0; if (v !== (parseFloat(o.prix_supplement) || 0)) modifier(o, { prix_supplement: v }) }}
              onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
              className="w-16 px-2 py-1 rounded border text-sm text-right outline-none" style={champStyle} />
            <span className="text-xs" style={{ color: 'var(--f-muted)' }}>€</span>
            <button onClick={() => modifier(o, { visible: o.visible === false })} title={o.visible === false ? 'Rendre visible' : 'Masquer'}
              className="p-1.5 rounded hover:bg-white/5" style={{ color: 'var(--f-text)' }}>
              {o.visible === false ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
            <button onClick={() => supprimer(o)} title="Supprimer" className="p-1.5 rounded hover:bg-white/5" style={{ color: 'var(--f-danger)' }}>
              <Trash2 size={15} />
            </button>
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
    const [e, i, le, li, p] = await Promise.all([
      supabase.from('epices').select('*'),
      supabase.from('inserts').select('*'),
      supabase.from('produit_epices').select('epice_id'),
      supabase.from('produit_inserts').select('insert_id'),
      supabase.from('produits').select('*', { count: 'exact', head: true }),
    ])
    const trier = l => (l || []).sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }))
    const compter = (l, c) => (l || []).reduce((acc, x) => ({ ...acc, [x[c]]: (acc[x[c]] || 0) + 1 }), {})
    setDonnees({
      epices: trier(e.data), inserts: trier(i.data),
      usagesEpices: compter(le.data, 'epice_id'), usagesInserts: compter(li.data, 'insert_id'),
      nbProduits: p.count || 0,
    })
  }, [])

  useEffect(() => { recharger() }, [recharger])

  if (!donnees) return <p style={{ color: 'var(--f-muted)' }}>Chargement…</p>

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-2xl" style={{ color: 'var(--f-heading)' }}>Épices & inserts</h2>
        <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
          Modifiez directement dans la liste (enregistré automatiquement). Vous pouvez aussi en ajouter depuis la fiche d'un produit.
        </p>
      </div>
      <div className="grid xl:grid-cols-2 gap-4 items-start">
        <ListeOptions table="epices" options={donnees.epices} usages={donnees.usagesEpices} nbProduits={donnees.nbProduits} recharger={recharger} />
        <ListeOptions table="inserts" options={donnees.inserts} usages={donnees.usagesInserts} nbProduits={donnees.nbProduits} recharger={recharger} />
      </div>
    </div>
  )
}

export default AdminOptions
