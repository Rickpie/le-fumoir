import { supabase } from '../../../supabase'
import { calculerPrixSuggere } from '../../../utils/prixSuggere'
import { euros } from '../../../utils/montant'

// Charge en une fois tout ce dont l'écran Produits a besoin.
export async function chargerCatalogue() {
  const [produits, liensEpices, liensInserts, photos, categories, epices, inserts, morceaux, observations, config, frais, modelesConservation, formats, methodes] =
    await Promise.all([
      supabase.from('produits').select('*').order('nom'),
      supabase.from('produit_epices').select('produit_id, epice_id'),
      supabase.from('produit_inserts').select('produit_id, insert_id'),
      supabase.from('produit_photos').select('produit_id, photo_url, legende, ordre').order('ordre'),
      supabase.from('categories').select('*').order('ordre', { nullsFirst: false }).order('nom'),
      supabase.from('epices').select('*').order('nom'),
      supabase.from('inserts').select('*').order('nom'),
      supabase.from('morceaux').select('*').eq('actif', true).order('nom'),
      supabase.from('observations_marche').select('morceau_id, prix_kg, poids_g'),
      supabase.from('config_calculateur').select('*'),
      supabase.from('frais_variables_profil').select('*'),
      supabase.from('modeles_conservation').select('id, nom, texte').order('ordre').order('nom'),
      supabase.from('produit_formats').select('*').order('ordre'),
      supabase.from('profils_preparation').select('id, nom').order('nom'),
    ])

  const grouper = (lignes, cle) => (lignes || []).reduce((acc, l) => {
    (acc[l[cle]] ||= []).push(l)
    return acc
  }, {})
  const epicesParProduit = grouper(liensEpices.data, 'produit_id')
  const insertsParProduit = grouper(liensInserts.data, 'produit_id')
  const photosParProduit = grouper(photos.data, 'produit_id')
  const obsParMorceau = grouper(observations.data, 'morceau_id')
  const fraisParProfil = grouper(frais.data, 'profil_id')
  const formatsParProduit = grouper(formats.data, 'produit_id')

  // La pièce porte le réglage « accompagnement » de sa catégorie (pas de séance de fumoir dans le prix)
  // … et sa marge propre (vide = marge par défaut)
  const piece = id => {
    const m = (morceaux.data || []).find(x => x.id === id)
    const cat = m && (categories.data || []).find(c => c.id === m.categorie_id)
    return m && { ...m, accompagnement: !!cat?.accompagnement, marge_categorie: cat?.marge ?? null }
  }

  const prixSuggerePour = morceauId => {
    const m = piece(morceauId)
    return calculerPrixSuggere(m, {
      observations: obsParMorceau[morceauId] || [],
      fraisProfil: fraisParProfil[m?.profil_id] || [],
      config: config.data || [],
    })
  }

  // Prix conseillé d'un format (ex : 250 ml) : prix au kg / au litre de la pièce × quantité,
  // + son emballage (bouteille, pot…), + les frais de la méthode de la pièce, + son temps de travail, + fumage, marge, charges
  const prixSuggerePourFormat = (morceauId, format) => {
    const m = piece(morceauId)
    if (!m || !(parseFloat(format.quantite) > 0)) return null
    return calculerPrixSuggere({ ...m, temps_prep_min: parseInt(format.temps_min) || 0 }, {
      observations: obsParMorceau[morceauId] || [],
      fraisProfil: fraisParProfil[m.profil_id] || [], // frais communs de la méthode de la pièce (étiquette…)
      config: config.data || [],
    }, { poidsG: parseFloat(format.quantite), emballage: parseFloat(format.cout_emballage) || 0 })
  }

  return {
    produits: (produits.data || []).map(p => ({
      ...p,
      epices: (epicesParProduit[p.id] || []).map(l => l.epice_id),
      inserts: (insertsParProduit[p.id] || []).map(l => l.insert_id),
      photos: (photosParProduit[p.id] || []).map(l => ({ url: l.photo_url, legende: l.legende || '' })),
      formats: (formatsParProduit[p.id] || []).slice().sort((a, b) => (parseFloat(a.quantite) || 0) - (parseFloat(b.quantite) || 0)).map(f => ({ id: f.id, nom: f.nom, quantite: f.quantite, cout_emballage: f.cout_emballage ?? 0, temps_min: f.temps_min, prix: f.prix })),
    })),
    categories: categories.data || [],
    epices: epices.data || [],
    inserts: inserts.data || [],
    morceaux: morceaux.data || [],
    modelesConservation: modelesConservation.data || [],
    config: config.data || [],
    methodes: methodes.data || [],
    prixSuggerePour,
    prixSuggerePourFormat,
  }
}

// Enregistre un produit complet (création si pas d'id) avec ses épices, inserts, photos et formats.
// `p.formats` absent = formats inchangés ; tableau = remplace les formats (le prix du produit = le moins cher).
export async function enregistrerProduit(p) {
  const donnees = {
    nom: p.nom.trim(),
    description: p.description || null,
    allergenes: p.allergenes || null,
    conservation_modele_id: p.conservation_modele_id || null, // modèle de conservation (Catalogue → Conservation)
    prix: Array.isArray(p.formats) && p.formats.length
      ? Math.min(...p.formats.map(f => parseFloat(f.prix) || 0)) // « à partir de » en boutique
      : parseFloat(p.prix) || 0,
    photo_url: p.photo_url || null,
    photo_legende: p.photo_legende || null,
    categorie_id: p.categorie_id || null,
    morceau_id: p.morceau_id || null,
    visible: !!p.visible,
  }

  let id = p.id
  if (id) {
    const { error } = await supabase.from('produits').update(donnees).eq('id', id)
    if (error) throw error
    await Promise.all([
      supabase.from('produit_epices').delete().eq('produit_id', id),
      supabase.from('produit_inserts').delete().eq('produit_id', id),
      supabase.from('produit_photos').delete().eq('produit_id', id),
      Array.isArray(p.formats) && supabase.from('produit_formats').delete().eq('produit_id', id),
    ])
  } else {
    const { data, error } = await supabase.from('produits').insert(donnees).select('id').single()
    if (error) throw error
    id = data.id
  }

  const photos = (p.photos || []).filter(ph => ph.url)
  const resultats = await Promise.all([
    p.epices?.length && supabase.from('produit_epices').insert(p.epices.map(epice_id => ({ produit_id: id, epice_id }))),
    p.inserts?.length && supabase.from('produit_inserts').insert(p.inserts.map(insert_id => ({ produit_id: id, insert_id }))),
    photos.length && supabase.from('produit_photos').insert(photos.map((ph, ordre) => ({ produit_id: id, photo_url: ph.url, legende: ph.legende || null, ordre }))),
    // Formats rangés par taille (du plus petit au plus grand), quel que soit l'ordre de saisie
    Array.isArray(p.formats) && p.formats.length && supabase.from('produit_formats').insert([...p.formats].sort((a, b) => (parseFloat(a.quantite) || 0) - (parseFloat(b.quantite) || 0)).map((f, ordre) => ({
      produit_id: id, nom: f.nom.trim(), quantite: parseFloat(f.quantite) || 0, cout_emballage: parseFloat(f.cout_emballage) || 0,
      temps_min: parseInt(f.temps_min) || 0, prix: parseFloat(f.prix) || 0, ordre,
    }))),
  ])
  const erreur = resultats.find(r => r?.error)?.error
  if (erreur) throw erreur
  return id
}

// Formulaire vide pour un nouveau produit (`modele` = valeurs à reprendre, ex. « créer le suivant »)
export function produitVide(modele = {}) {
  return {
    nom: '', description: '', prix: '', categorie_id: '', morceau_id: '', visible: true,
    allergenes: '', conservation_modele_id: '', photos: [], epices: [], inserts: [],
    ...modele,
  }
}

// ── Options proposées selon la catégorie ───────────────────────────────────
// option.categories : null = toutes les catégories, [] = aucune, [ids] = celles-ci.
export const TABLES_OPTIONS = {
  epices: { lien: 'produit_epices', cle: 'epice_id' },
  inserts: { lien: 'produit_inserts', cle: 'insert_id' },
}

export function estProposee(option, categorieId) {
  if (option.visible === false) return false
  return option.categories == null || (!!categorieId && option.categories.includes(categorieId))
}

// Ids des options qu'un produit de cette catégorie propose automatiquement
export function optionsParDefaut(catalogue, categorieId) {
  return {
    epices: catalogue.epices.filter(o => estProposee(o, categorieId)).map(o => o.id),
    inserts: catalogue.inserts.filter(o => estProposee(o, categorieId)).map(o => o.id),
  }
}

// Change les catégories d'une option et met à jour les produits des catégories qui CHANGENT seulement :
// ajoutée aux produits des catégories nouvellement cochées, retirée de ceux des catégories décochées.
// Les produits des autres catégories gardent leurs réglages faits à la main (ajouts / retraits pour ce produit).
// `anciennes` : catégories avant le changement (lues en base si non fournies ; [] pour une option qui vient d'être créée).
export async function appliquerCategoriesOption(table, optionId, categories, anciennes) {
  const { lien, cle } = TABLES_OPTIONS[table]
  if (anciennes === undefined) {
    const { data, error } = await supabase.from(table).select('categories').eq('id', optionId).single()
    if (error) throw error
    anciennes = data.categories
  }
  const { error } = await supabase.from(table).update({ categories }).eq('id', optionId)
  if (error) throw error

  const [{ data: produits }, { data: liens }] = await Promise.all([
    supabase.from('produits').select('id, categorie_id'),
    supabase.from(lien).select('produit_id').eq(cle, optionId),
  ])
  const dejaLies = new Set((liens || []).map(l => l.produit_id))
  const dans = (liste, catId) => liste == null || liste.includes(catId)
  const gagne = p => dans(categories, p.categorie_id) && !dans(anciennes, p.categorie_id)
  const perd = p => !dans(categories, p.categorie_id) && dans(anciennes, p.categorie_id)
  const aAjouter = (produits || []).filter(p => gagne(p) && !dejaLies.has(p.id))
  const aRetirer = (produits || []).filter(p => perd(p) && dejaLies.has(p.id))

  if (aAjouter.length) {
    const r = await supabase.from(lien).insert(aAjouter.map(p => ({ produit_id: p.id, [cle]: optionId })))
    if (r.error) throw r.error
  }
  if (aRetirer.length) {
    const r = await supabase.from(lien).delete().eq(cle, optionId).in('produit_id', aRetirer.map(p => p.id))
    if (r.error) throw r.error
  }
  return { ajoutes: aAjouter.length, retires: aRetirer.length }
}

// ── Alignement des prix sur le prix conseillé ───────────────────────────────
// Renvoie les produits dont le prix diffère du prix conseillé de leur pièce,
// et ceux qu'on ne peut pas calculer (pas de pièce ou pas de relevé de prix).
export function calculerAlignements(catalogue, ids = catalogue.produits.map(p => p.id)) {
  const cibles = catalogue.produits.filter(p => ids.includes(p.id))
  const changements = []
  const sansCalcul = []
  for (const p of cibles) {
    if (p.formats?.length) {
      // Produit à formats (250 ml, 1 L…) : chaque format est aligné sur son propre prix conseillé
      for (const f of p.formats) {
        const s = p.morceau_id ? catalogue.prixSuggerePourFormat(p.morceau_id, f) : null
        if (!s?.donneesSuffisantes) { sansCalcul.push(`${p.nom} — ${f.nom}`); continue }
        if (s.prix !== parseFloat(f.prix)) {
          changements.push({ type: 'format', id: f.id, produitId: p.id, nom: `${p.nom} — ${f.nom}`, ancien: parseFloat(f.prix) || 0, nouveau: s.prix })
        }
      }
      continue
    }
    const s = p.morceau_id ? catalogue.prixSuggerePour(p.morceau_id) : null
    if (!s?.donneesSuffisantes) { sansCalcul.push(p.nom); continue }
    if (s.prix !== parseFloat(p.prix)) changements.push({ id: p.id, nom: p.nom, ancien: parseFloat(p.prix), nouveau: s.prix })
  }
  return { changements, sansCalcul }
}

export function texteAlignements({ changements, sansCalcul }) {
  const lignes = changements.slice(0, 15).map(c => `${c.nom} : ${euros(c.ancien)} → ${c.nouveau} €`)
  if (changements.length > 15) lignes.push(`… et ${changements.length - 15} autre(s)`)
  if (sansCalcul.length) lignes.push('', `${sansCalcul.length} produit(s) ignoré(s) : pas de pièce ou pas de relevé de prix.`)
  return lignes.join('\n')
}

export async function appliquerAlignements(changements) {
  const resultats = await Promise.all(changements.map(c => (c.type === 'format'
    ? supabase.from('produit_formats').update({ prix: c.nouveau }).eq('id', c.id)
    : supabase.from('produits').update({ prix: c.nouveau }).eq('id', c.id))))
  const erreur = resultats.find(r => r.error)?.error
  if (erreur) throw erreur
  // Produits à formats : le prix affiché « à partir de » = le format le moins cher
  const produitsAFormats = [...new Set(changements.filter(c => c.type === 'format').map(c => c.produitId))]
  for (const id of produitsAFormats) {
    const { data } = await supabase.from('produit_formats').select('prix').eq('produit_id', id)
    const min = Math.min(...(data || []).map(f => parseFloat(f.prix) || 0))
    if (Number.isFinite(min)) await supabase.from('produits').update({ prix: min }).eq('id', id)
  }
}
