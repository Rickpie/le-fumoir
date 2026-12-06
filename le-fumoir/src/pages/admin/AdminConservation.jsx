import { useCallback, useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { supabase } from '../../supabase'
import { useNotifications } from '../../context/NotificationContext'
import { TEXTE_CONSERVATION_DEFAUT } from '../../utils/conservation'

const champStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }

// Modèles de conservation (ex : Viande, Poisson) : choisis dans la fiche produit, affichés sur la fiche boutique.
// Modifier un modèle met à jour toutes les fiches qui l'utilisent.
function AdminConservation() {
  const { notifier, confirmer } = useNotifications()
  const [modeles, setModeles] = useState(null)
  const [usages, setUsages] = useState({})
  const [nouveau, setNouveau] = useState('')

  const charger = useCallback(async () => {
    const [m, p] = await Promise.all([
      supabase.from('modeles_conservation').select('*').order('ordre').order('nom'),
      supabase.from('produits').select('conservation_modele_id'),
    ])
    if (m.error) return notifier('Modèles introuvables : lancez le SQL 20261129_modeles_conservation.sql', 'erreur')
    setModeles(m.data || [])
    setUsages((p.data || []).reduce((acc, x) => (x.conservation_modele_id ? { ...acc, [x.conservation_modele_id]: (acc[x.conservation_modele_id] || 0) + 1 } : acc), {}))
  }, [notifier])

  useEffect(() => { charger() }, [charger])

  async function modifier(m, champs) {
    const { error } = await supabase.from('modeles_conservation').update(champs).eq('id', m.id)
    if (error) return notifier('Modification non enregistrée : ' + error.message, 'erreur')
    notifier(`« ${champs.nom || m.nom} » enregistré${usages[m.id] ? ` (${usages[m.id]} fiche${usages[m.id] > 1 ? 's' : ''} mise${usages[m.id] > 1 ? 's' : ''} à jour)` : ''}`)
    charger()
  }

  async function ajouter() {
    const nom = nouveau.trim()
    if (!nom) return
    const ordre = Math.max(0, ...(modeles || []).map(m => m.ordre || 0)) + 1
    const { error } = await supabase.from('modeles_conservation').insert({ nom, texte: '', ordre })
    if (error) return notifier('Ajout impossible : ' + error.message, 'erreur')
    setNouveau('')
    notifier(`Modèle « ${nom} » ajouté : écrivez son texte`)
    charger()
  }

  async function supprimer(m) {
    const n = usages[m.id] || 0
    if (!(await confirmer(`Supprimer le modèle « ${m.nom} » ?${n ? `\n${n > 1 ? `${n} fiches l'utilisent : elles afficheront` : `1 fiche l'utilise : elle affichera`} le texte par défaut.` : ''}`, { danger: true }))) return
    const { error } = await supabase.from('modeles_conservation').delete().eq('id', m.id)
    if (error) return notifier('Suppression impossible : ' + error.message, 'erreur')
    notifier('Modèle supprimé')
    charger()
  }

  if (!modeles) return <p style={{ color: 'var(--f-muted)' }}>Chargement…</p>

  return (
    <div className="flex flex-col gap-4 max-w-3xl">
      <div>
        <h2 className="text-2xl" style={{ color: 'var(--f-heading)' }}>Conservation</h2>
        <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
          Des textes types (ex : Viande, Poisson) à choisir dans chaque fiche produit. Modifier un modèle met à jour toutes les fiches qui l'utilisent.
        </p>
      </div>

      {modeles.map(m => (
        <section key={m.id} className="flex flex-col gap-2 rounded-2xl border p-4" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          <div className="flex items-center gap-2">
            <input defaultValue={m.nom} key={`n${m.id}${m.nom}`} aria-label="Nom du modèle"
              onBlur={e => { const v = e.target.value.trim(); if (v && v !== m.nom) modifier(m, { nom: v }) }}
              onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
              className="flex-1 px-2 py-1 rounded border text-lg f-display outline-none focus:border-[var(--f-accent)]"
              style={{ borderColor: 'transparent', background: 'transparent', color: 'var(--f-accent)' }} />
            <span className="text-xs" style={{ color: 'var(--f-muted)' }}>{usages[m.id] || 0} fiche{usages[m.id] > 1 ? 's' : ''}</span>
            <button onClick={() => supprimer(m)} title="Supprimer le modèle" aria-label="Supprimer le modèle" style={{ color: 'var(--f-danger)' }}><Trash2 size={15} /></button>
          </div>
          <textarea defaultValue={m.texte} key={`t${m.id}${m.texte}`} rows={3} placeholder="Texte affiché au client sur la fiche produit…"
            onBlur={e => { if (e.target.value !== m.texte) modifier(m, { texte: e.target.value.trim() }) }}
            className="w-full px-3 py-2 rounded-lg border text-sm outline-none resize-y focus:border-[var(--f-accent)]" style={champStyle} />
        </section>
      ))}

      <div className="flex gap-2">
        <input value={nouveau} onChange={e => setNouveau(e.target.value)} onKeyDown={e => e.key === 'Enter' && ajouter()}
          placeholder="Nouveau modèle (ex : Épicerie)… (Entrée)" className="flex-1 px-3 py-2 rounded-lg border text-sm outline-none" style={champStyle} />
        <button onClick={ajouter} className="flex items-center gap-1 px-3 rounded-lg text-sm font-semibold" style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)' }}>
          <Plus size={15} /> Ajouter
        </button>
      </div>

      <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
        Fiche sans modèle : « {TEXTE_CONSERVATION_DEFAUT} »
      </p>
    </div>
  )
}

export default AdminConservation
