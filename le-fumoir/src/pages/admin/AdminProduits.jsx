import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../../supabase'
import UploadPhoto from '../../components/UploadPhoto'
import SelectMultiple from '../../components/SelectMultiple'
import { useNotifications } from '../../context/NotificationContext'

const FORM_VIDE = {
  nom: '', description: '', allergenes: '', conservation: '', prix: '', photo_url: '', photo_legende: '',
  categorie_id: '', morceau_id: '',
  epicesSelectionnees: [], insertsSelectionnes: [],
}

function fourchettePoids(g) {
  if (!g || g <= 0) return null
  const step = g < 200 ? 50 : 100
  const bas = Math.floor(g / step) * step
  const haut = bas + step
  if (bas >= 1000) return `${(bas / 1000).toFixed(1)}–${(haut / 1000).toFixed(1)} kg`
  return `${bas}–${haut} g`
}

function AdminProduits() {
  const { confirmer, notifier } = useNotifications()
  const [searchParams, setSearchParams] = useSearchParams()

  const [produits, setProduits] = useState([])
  const [categories, setCategories] = useState([])
  const [epices, setEpices] = useState([])
  const [inserts, setInserts] = useState([])
  const [morceaux, setMorceaux] = useState([])
  const [obsParMorceau, setObsParMorceau] = useState({})
  const [configItems, setConfigItems] = useState([])
  const [configCalc, setConfigCalc] = useState({})
  const [fraisParProfil, setFraisParProfil] = useState({})
  const [chargement, setChargement] = useState(true)

  const [recherche, setRecherche] = useState('')
  const [formulaire, setFormulaire] = useState(null) // null | 'nouveau' | produit objet
  const [form, setForm] = useState(FORM_VIDE)
  const [photosSupp, setPhotosSupp] = useState([])
  const [prixSuggere, setPrixSuggere] = useState(null)
  const [sauvegarde, setSauvegarde] = useState(false)
  const [succes, setSucces] = useState(false)

  useEffect(() => { chargerDonnees() }, [])

  async function chargerDonnees() {
    const [
      { data: prods },
      { data: cats },
      { data: eps },
      { data: ins },
      { data: morcs },
      { data: obs },
      { data: cfg },
      { data: frais },
    ] = await Promise.all([
      supabase.from('produits').select('*, categories(nom)').order('nom'),
      supabase.from('categories').select('*').order('ordre', { nullsFirst: false }).order('nom'),
      supabase.from('epices').select('*').eq('visible', true).order('nom'),
      supabase.from('inserts').select('*').eq('visible', true).order('nom'),
      supabase.from('morceaux').select('*').eq('actif', true).order('nom'),
      supabase.from('observations_marche').select('morceau_id, prix_kg, poids_g'),
      supabase.from('config_calculateur').select('*'),
      supabase.from('frais_variables_profil').select('*'),
    ])

    setProduits(prods || [])
    setCategories(cats || [])
    setEpices(eps || [])
    setInserts(ins || [])
    setMorceaux(morcs || [])

    const om = {}
    ;(obs || []).forEach(o => { om[o.morceau_id] = [...(om[o.morceau_id] || []), o] })
    setObsParMorceau(om)

    const cfgItems = cfg || []
    setConfigItems(cfgItems)
    const cfgMap = {}
    cfgItems.forEach(c => { cfgMap[c.cle] = parseFloat(c.valeur) || 0 })
    setConfigCalc(cfgMap)

    const fp = {}
    ;(frais || []).forEach(f => { fp[f.profil_id] = [...(fp[f.profil_id] || []), f] })
    setFraisParProfil(fp)

    setChargement(false)

    const editId = searchParams.get('edit')
    if (editId && prods) {
      const p = prods.find(x => x.id === editId)
      if (p) await ouvrirEdition(p)
    }
  }

  function calculerPrixSuggere(morceauId) {
    const m = morceaux.find(x => x.id === morceauId)
    if (!m) { setPrixSuggere(null); return }

    const obs = obsParMorceau[morceauId] || []
    const obsKg = obs.filter(o => o.prix_kg)
    const obsPoids = obs.filter(o => o.poids_g)
    const avgPrixKg = obsKg.length > 0 ? obsKg.reduce((s, o) => s + parseFloat(o.prix_kg), 0) / obsKg.length : 0
    const avgPoidsG = obsPoids.length > 0 ? obsPoids.reduce((s, o) => s + parseInt(o.poids_g), 0) / obsPoids.length : 0
    const coutMatiere = (avgPrixKg * avgPoidsG) / 1000

    const fraisVariables = fraisParProfil[m.profil_id] || []
    const totalVariables = fraisVariables.reduce((s, f) => {
      const montant = parseFloat(f.montant || 0)
      return s + (f.type_calcul === 'poids' ? (avgPoidsG / 1000) * montant : montant)
    }, 0)

    const totalTournee = configItems.filter(c => c.type === 'tournee').reduce((s, c) => s + parseFloat(c.valeur || 0), 0)
    const nbPieces = configCalc['nb_pieces_tournee'] || 5
    const fraisFixesPiece = nbPieces > 0 ? totalTournee / nbPieces : 0
    const coutMain = ((m.temps_prep_min || 0) / 60) * (configCalc['taux_horaire'] || 0)
    const marge = configCalc['marge_defaut'] || 30
    const prixRevient = coutMatiere + fraisFixesPiece + totalVariables + coutMain
    const prix = Math.ceil(prixRevient * (1 + marge / 100))

    setPrixSuggere({ prix, prixRevient, marge, avgPrixKg, avgPoidsG: Math.round(avgPoidsG) })
  }

  function nouveauProduit() {
    setFormulaire('nouveau')
    setForm({ ...FORM_VIDE, epicesSelectionnees: epices.map(e => e.id) })
    setPrixSuggere(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function ouvrirEdition(produit) {
    const [{ data: pe }, { data: pi }, { data: ph }] = await Promise.all([
      supabase.from('produit_epices').select('epice_id').eq('produit_id', produit.id),
      supabase.from('produit_inserts').select('insert_id').eq('produit_id', produit.id),
      supabase.from('produit_photos').select('photo_url, legende, ordre').eq('produit_id', produit.id).order('ordre'),
    ])
    setPhotosSupp((ph || []).map(p => ({ url: p.photo_url, legende: p.legende || '' })))
    setFormulaire(produit)
    setForm({
      nom: produit.nom,
      description: produit.description || '',
      allergenes: produit.allergenes || '',
      conservation: produit.conservation || '',
      prix: produit.prix,
      photo_url: produit.photo_url || '',
      photo_legende: produit.photo_legende || '',
      categorie_id: produit.categorie_id || '',
      morceau_id: produit.morceau_id || '',
      epicesSelectionnees: (pe || []).map(e => e.epice_id),
      insertsSelectionnes: (pi || []).map(i => i.insert_id),
    })
    if (produit.morceau_id) calculerPrixSuggere(produit.morceau_id)
    else setPrixSuggere(null)
    setSearchParams({})
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function annuler() {
    setFormulaire(null)
    setForm(FORM_VIDE)
    setPhotosSupp([])
    setPrixSuggere(null)
  }

  async function sauvegarder(e) {
    e.preventDefault()
    if (!form.categorie_id) { notifier('Choisissez une catégorie.', 'erreur'); return }
    setSauvegarde(true)

    const payload = {
      nom: form.nom,
      description: form.description,
      allergenes: form.allergenes || null,
      conservation: form.conservation || null,
      prix: parseFloat(form.prix) || 0,
      photo_url: form.photo_url || null,
      photo_legende: form.photo_legende || null,
      categorie_id: form.categorie_id,
      morceau_id: form.morceau_id || null,
      visible: true,
    }

    let produitId
    if (formulaire === 'nouveau') {
      const { data } = await supabase.from('produits').insert(payload).select().single()
      produitId = data?.id
    } else {
      produitId = formulaire.id
      await supabase.from('produits').update(payload).eq('id', produitId)
    }

    if (produitId) {
      await supabase.from('produit_epices').delete().eq('produit_id', produitId)
      await supabase.from('produit_inserts').delete().eq('produit_id', produitId)
      await supabase.from('produit_photos').delete().eq('produit_id', produitId)
      if (form.epicesSelectionnees.length > 0) {
        await supabase.from('produit_epices').insert(form.epicesSelectionnees.map(epice_id => ({ produit_id: produitId, epice_id })))
      }
      if (form.insertsSelectionnes.length > 0) {
        await supabase.from('produit_inserts').insert(form.insertsSelectionnes.map(insert_id => ({ produit_id: produitId, insert_id })))
      }
      const photosValides = photosSupp.filter(p => p.url)
      if (photosValides.length > 0) {
        await supabase.from('produit_photos').insert(photosValides.map((p, ordre) => ({ produit_id: produitId, photo_url: p.url, legende: p.legende || null, ordre })))
      }
    }

    setSauvegarde(false)
    setSucces(true)
    setTimeout(() => setSucces(false), 3000)
    annuler()
    chargerDonnees()
  }

  async function toggleVisible(produit) {
    const newVisible = !produit.visible
    await supabase.from('produits').update({ visible: newVisible }).eq('id', produit.id)
    setProduits(prev => prev.map(p => p.id === produit.id ? { ...p, visible: newVisible } : p))
  }

  async function supprimer(id) {
    if (!(await confirmer('Supprimer ce produit définitivement ?', { danger: true }))) return
    await supabase.from('produits').delete().eq('id', id)
    setProduits(prev => prev.filter(p => p.id !== id))
    if (formulaire?.id === id) annuler()
  }

  const morceauxPourCat = form.categorie_id
    ? morceaux.filter(m => m.categorie_id === form.categorie_id).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
    : []

  if (chargement) return <p style={{ color: 'var(--f-text)' }}>Chargement...</p>

  const inputStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }

  return (
    <div>
      {/* En-tête */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-medium" style={{ color: 'var(--f-heading)' }}>
          Mes produits
          <span className="text-sm font-normal ml-2" style={{ color: 'var(--f-muted)' }}>
            {produits.filter(p => p.visible).length} en vente · {produits.length} au total
          </span>
        </h2>
        {!formulaire && (
          <button onClick={nouveauProduit}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold"
            style={{ background: 'var(--f-accent)', color: '#FFFFFF' }}>
            + Nouveau produit
          </button>
        )}
      </div>

      {succes && (
        <div className="mb-4 p-3 rounded-lg text-sm" style={{ background: 'rgba(107,142,78,0.15)', color: 'var(--f-success)', border: '1px solid rgba(107,142,78,0.3)' }}>
          ✓ Produit enregistré avec succès.
        </div>
      )}

      {/* Formulaire créer / modifier */}
      {formulaire && (
        <form onSubmit={sauvegarder}
          className="rounded-xl border p-5 mb-6 max-w-2xl flex flex-col gap-4"
          style={{ background: 'var(--f-card)', borderColor: 'var(--f-accent)' }}>

          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--f-accent)' }}>
              {formulaire === 'nouveau' ? '+ Nouveau produit' : `Modifier — ${formulaire.nom}`}
            </h3>
            <button type="button" onClick={annuler}
              className="text-xs px-3 py-1 rounded-md"
              style={{ color: 'var(--f-muted)', background: 'var(--f-bg)', border: '1px solid var(--f-border)' }}>
              ✕ Annuler
            </button>
          </div>

          <div>
            <label className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Nom du produit *</label>
            <input value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })} required
              placeholder="ex : Poitrine de porc fumée"
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>

          <div>
            <label className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Description</label>
            <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
              rows={2} placeholder="Décrivez le produit…"
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none resize-none" style={inputStyle} />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Allergènes</label>
              <textarea value={form.allergenes} onChange={e => setForm({ ...form, allergenes: e.target.value })}
                rows={2} placeholder="ex : moutarde, céleri, sulfites — ou « Aucun allergène majeur »"
                className="w-full px-3 py-2 rounded-lg border text-sm outline-none resize-none" style={inputStyle} />
            </div>
            <div>
              <label className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Conservation / DLC</label>
              <textarea value={form.conservation} onChange={e => setForm({ ...form, conservation: e.target.value })}
                rows={2} placeholder="ex : 3 semaines sous vide entre 0 et 4 °C, 3 jours après ouverture"
                className="w-full px-3 py-2 rounded-lg border text-sm outline-none resize-none" style={inputStyle} />
            </div>
          </div>

          <div className={morceauxPourCat.length > 0 ? 'flex gap-3' : ''}>
            <div className="flex-1">
              <label className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Catégorie *</label>
              <select value={form.categorie_id}
                onChange={e => {
                  setForm({ ...form, categorie_id: e.target.value, morceau_id: '' })
                  setPrixSuggere(null)
                }}
                className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle}>
                <option value="">— Choisir une catégorie —</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
              </select>
            </div>

            {morceauxPourCat.length > 0 && (
              <div className="flex-1">
                <label className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>
                  Morceau <span style={{ color: 'var(--f-muted)' }}>(suggère un prix)</span>
                </label>
                <select value={form.morceau_id}
                  onChange={e => {
                    setForm({ ...form, morceau_id: e.target.value })
                    if (e.target.value) calculerPrixSuggere(e.target.value)
                    else setPrixSuggere(null)
                  }}
                  className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle}>
                  <option value="">— Optionnel —</option>
                  {morceauxPourCat.map(m => <option key={m.id} value={m.id}>{m.nom}</option>)}
                </select>
              </div>
            )}
          </div>

          {prixSuggere && (
            <div className="p-3 rounded-lg" style={{ background: 'rgba(217,113,43,0.1)', border: '1px solid rgba(217,113,43,0.3)' }}>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
                    Revient {prixSuggere.prixRevient.toFixed(2)} € + marge {prixSuggere.marge}%
                  </p>
                  <p className="text-lg font-bold" style={{ color: 'var(--f-accent)' }}>{prixSuggere.prix} €</p>
                </div>
                <button type="button"
                  onClick={() => setForm(f => ({ ...f, prix: prixSuggere.prix }))}
                  className="text-xs px-3 py-1.5 rounded-lg font-semibold"
                  style={{ background: 'var(--f-accent)', color: '#FFFFFF' }}>
                  Utiliser →
                </button>
              </div>
              <div className="flex gap-4 text-xs pt-2 border-t" style={{ borderColor: 'rgba(217,113,43,0.2)', color: 'var(--f-muted)' }}>
                {prixSuggere.avgPrixKg > 0 && <span>Marché : <strong style={{ color: 'var(--f-heading)' }}>{prixSuggere.avgPrixKg.toFixed(2)} €/kg</strong></span>}
                {prixSuggere.avgPoidsG > 0 && <span>Poids estimé : <strong style={{ color: 'var(--f-heading)' }}>{fourchettePoids(prixSuggere.avgPoidsG)}</strong></span>}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Prix de vente (€) *</label>
            <input type="number" step="0.01" min="0" value={form.prix}
              onChange={e => setForm({ ...form, prix: e.target.value })} required
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>

          <div>
            <label className="block text-xs mb-1 font-medium" style={{ color: 'var(--f-text)' }}>Photo principale <span style={{ color: 'var(--f-muted)', fontWeight: 400 }}>(utilisée sur la card boutique)</span></label>
            <UploadPhoto valeur={form.photo_url} onChange={url => setForm({ ...form, photo_url: url })} />
            <input value={form.photo_legende} onChange={e => setForm({ ...form, photo_legende: e.target.value })}
              placeholder="Légende de la photo principale (optionnel)"
              className="w-full mt-2 px-3 py-1.5 rounded-lg border text-xs outline-none"
              style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)', color: 'var(--f-heading)' }} />
          </div>

          <div>
            <label className="block text-xs mb-2 font-medium" style={{ color: 'var(--f-text)' }}>
              Photos supplémentaires <span style={{ color: 'var(--f-muted)', fontWeight: 400 }}>(carousel sur la fiche produit)</span>
            </label>
            <div className="flex flex-col gap-2">
              {photosSupp.map((photo, i) => (
                <div key={i} className="flex flex-col gap-1 p-3 rounded-lg" style={{ background: 'var(--f-bg)', border: '1px solid var(--f-border)' }}>
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <UploadPhoto valeur={photo.url} onChange={u => setPhotosSupp(prev => prev.map((x, j) => j === i ? { ...x, url: u } : x))} />
                    </div>
                    <button type="button" onClick={() => setPhotosSupp(prev => prev.filter((_, j) => j !== i))}
                      style={{ color: 'var(--f-danger)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.3rem', lineHeight: 1, flexShrink: 0 }}>×</button>
                  </div>
                  <input value={photo.legende} onChange={e => setPhotosSupp(prev => prev.map((x, j) => j === i ? { ...x, legende: e.target.value } : x))}
                    placeholder="Légende (ex : tranche avec insert foie gras)"
                    className="w-full px-3 py-1.5 rounded-lg border text-xs outline-none"
                    style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)', color: 'var(--f-heading)' }} />
                </div>
              ))}
              <button type="button" onClick={() => setPhotosSupp(prev => [...prev, { url: '', legende: '' }])}
                className="text-xs px-3 py-1.5 rounded-lg self-start"
                style={{ background: 'rgba(217,113,43,0.12)', color: 'var(--f-accent)', border: '1px dashed rgba(217,113,43,0.4)' }}>
                + Ajouter une photo
              </button>
            </div>
          </div>

          <SelectMultiple
            label="Épices proposées au client (toutes cochées par défaut)"
            options={epices}
            selectionnes={form.epicesSelectionnees}
            onToggle={id => setForm(f => ({
              ...f,
              epicesSelectionnees: f.epicesSelectionnees.includes(id)
                ? f.epicesSelectionnees.filter(e => e !== id)
                : [...f.epicesSelectionnees, id]
            }))}
            onSelectAll={() => setForm(f => ({ ...f, epicesSelectionnees: epices.map(e => e.id) }))}
            onClearAll={() => setForm(f => ({ ...f, epicesSelectionnees: [] }))}
          />

          <SelectMultiple
            label="Inserts proposés au client"
            options={inserts}
            selectionnes={form.insertsSelectionnes}
            onToggle={id => setForm(f => ({
              ...f,
              insertsSelectionnes: f.insertsSelectionnes.includes(id)
                ? f.insertsSelectionnes.filter(i => i !== id)
                : [...f.insertsSelectionnes, id]
            }))}
            onSelectAll={() => setForm(f => ({ ...f, insertsSelectionnes: inserts.map(i => i.id) }))}
            onClearAll={() => setForm(f => ({ ...f, insertsSelectionnes: [] }))}
          />

          <div className="flex gap-2 pt-2 border-t" style={{ borderColor: 'var(--f-border)' }}>
            <button type="submit" disabled={sauvegarde}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold transition-opacity"
              style={{ background: 'var(--f-accent)', color: '#FFFFFF', opacity: sauvegarde ? 0.6 : 1 }}>
              {sauvegarde ? 'Enregistrement...' : formulaire === 'nouveau' ? 'Mettre en vente' : 'Enregistrer les modifications'}
            </button>
            <button type="button" onClick={annuler}
              className="px-4 py-2.5 rounded-lg text-sm font-medium"
              style={{ background: 'var(--f-bg)', color: 'var(--f-text)', border: '1px solid var(--f-border)' }}>
              Annuler
            </button>
          </div>
        </form>
      )}

      {/* Liste */}
      {produits.length === 0 ? (
        <div className="text-center py-16 rounded-xl border" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          <p className="text-3xl mb-3">🥩</p>
          <p className="text-sm font-medium mb-1" style={{ color: 'var(--f-heading)' }}>Aucun produit en vente</p>
          <p className="text-xs" style={{ color: 'var(--f-muted)' }}>Cliquez sur "+ Nouveau produit" pour commencer.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2 max-w-2xl">
          {/* Barre de recherche */}
          <div className="relative mb-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm" style={{ color: 'var(--f-muted)' }}>🔍</span>
            <input
              type="text"
              placeholder="Rechercher un produit…"
              value={recherche}
              onChange={e => setRecherche(e.target.value)}
              className="w-full pl-9 pr-9 py-2 rounded-lg border text-sm outline-none"
              style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)', color: 'var(--f-heading)' }}
            />
            {recherche && (
              <button onClick={() => setRecherche('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: 'var(--f-muted)' }}>✕</button>
            )}
          </div>
          {produits.filter(p => !recherche.trim() || p.nom.toLowerCase().includes(recherche.toLowerCase())).map(p => (
            <div key={p.id}
              className="flex items-center gap-3 rounded-xl border px-3 py-3"
              style={{
                background: 'var(--f-card)',
                borderColor: formulaire?.id === p.id ? 'var(--f-accent)' : 'var(--f-border)',
                opacity: p.visible ? 1 : 0.55,
              }}>
              {p.photo_url
                ? <img src={p.photo_url} alt="" className="w-11 h-11 rounded-lg object-cover shrink-0" />
                : <div className="w-11 h-11 rounded-lg shrink-0 flex items-center justify-center"
                    style={{ background: 'var(--f-bg)', fontSize: '1.2rem' }}>🥩</div>
              }
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate" style={{ color: 'var(--f-heading)' }}>{p.nom}</p>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  <span className="text-xs font-semibold" style={{ color: 'var(--f-accent)' }}>
                    {parseFloat(p.prix).toFixed(2)} €
                  </span>
                  {p.categories?.nom && (
                    <span className="text-xs px-1.5 py-0.5 rounded-full"
                      style={{ background: 'rgba(217,113,43,0.12)', color: 'var(--f-accent)', border: '1px solid rgba(217,113,43,0.2)' }}>
                      {p.categories.nom}
                    </span>
                  )}
                  {!p.visible && <span className="text-xs" style={{ color: 'var(--f-muted)' }}>masqué</span>}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button onClick={() => toggleVisible(p)}
                  className="text-xs px-2 py-1 rounded-md"
                  title={p.visible ? 'Cacher de la boutique' : 'Remettre en vente'}
                  style={{
                    background: p.visible ? 'rgba(107,142,78,0.15)' : 'var(--f-bg)',
                    color: p.visible ? 'var(--f-success)' : 'var(--f-muted)',
                    border: `1px solid ${p.visible ? 'rgba(107,142,78,0.3)' : 'var(--f-border)'}`,
                  }}>
                  {p.visible ? '👁 Visible' : '🚫 Caché'}
                </button>
                <button onClick={() => ouvrirEdition(p)}
                  className="text-xs px-2 py-1 rounded-md"
                  style={{ background: 'var(--f-bg)', color: 'var(--f-text)', border: '1px solid var(--f-border)' }}>
                  ✏️ Modifier
                </button>
                <button onClick={() => supprimer(p.id)}
                  className="text-xs px-2 py-1 rounded-md"
                  style={{ background: 'rgba(176,58,46,0.12)', color: 'var(--f-danger)', border: '1px solid rgba(176,58,46,0.25)' }}>
                  🗑
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default AdminProduits
