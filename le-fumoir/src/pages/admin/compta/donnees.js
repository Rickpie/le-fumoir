// Comptabilité : chargement d'une année, listes de choix, export pour Excel.
import { supabase } from '../../../supabase'
import { compresser } from '../../../utils/photos'

export const CATEGORIES = {
  achat: [
    { id: 'viande', label: 'Viandes et poissons' },
    { id: 'ingredients', label: 'Sel, épices, ingrédients' },
    { id: 'emballage', label: 'Emballages' },
    { id: 'envoi', label: "Frais d'envoi" },
    { id: 'materiel', label: 'Matériel' },
    { id: 'frais_bancaires', label: 'Frais bancaires (Stripe…)' },
    { id: 'autre', label: 'Autre' },
  ],
  recette: [
    { id: 'vente', label: 'Vente de produits' },
    { id: 'autre', label: 'Autre' },
  ],
}

export const MODES = [
  { id: 'carte', label: 'Carte bancaire' },
  { id: 'especes', label: 'Espèces' },
  { id: 'virement', label: 'Virement' },
  { id: 'wero', label: 'Wero' },
  { id: 'cheque', label: 'Chèque' },
  { id: 'prelevement', label: 'Prélèvement' },
  { id: 'autre', label: 'Autre' },
]

const libelleDe = (liste, id) => liste.find(x => x.id === id)?.label || id
export const libelleCategorie = (type, id) => libelleDe(CATEGORIES[type], id)
export const libelleMode = id => libelleDe(MODES, id)

// Trimestre d'une date « 2026-05-14 » : 0 à 3
export const trimestre = jour => Math.floor((parseInt(jour.slice(5, 7)) - 1) / 3)
export const NOMS_TRIMESTRES = ['1er trimestre', '2e trimestre', '3e trimestre', '4e trimestre']

export const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']

// Date et heure en base → « 2026-12-06 » à l'heure française
const jourLocal = horodatage => new Date(horodatage).toLocaleDateString('sv-SE')
export const dateFr = jour => jour.split('-').reverse().join('/')

// Ce qui a été vendu, en une ligne : « 2 × Filet mignon fumé, Magret de canard fumé »
function nature(lignes) {
  const produits = (lignes || []).filter(l => l.type !== 'remise' && l.type !== 'frais')
  return produits.map(l => `${l.quantite > 1 ? `${l.quantite} × ` : ''}${l.nom}`).join(', ') || 'Commande en ligne'
}

// Charge tout ce qui concerne une année. `manque` : le SQL de la comptabilité n'a pas encore été lancé.
export async function chargerAnnee(annee) {
  const debut = `${annee - 1}-12-31`
  const fin = `${annee + 1}-01-02`
  const dansAnnee = jour => jour.startsWith(`${annee}-`)

  const [{ data: commandes, error: errCommandes }, { data: mouvements, error: errMouvements }] = await Promise.all([
    supabase.from('commandes')
      .select('id, total, lignes, encaisse_le, rembourse_le, profils(prenom, nom)')
      .or(`and(encaisse_le.gte.${debut},encaisse_le.lt.${fin}),and(rembourse_le.gte.${debut},rembourse_le.lt.${fin})`),
    supabase.from('compta_mouvements').select('*')
      .gte('date', `${annee}-01-01`).lte('date', `${annee}-12-31`),
  ])
  if (errCommandes || errMouvements) return { manque: true, recettes: [], achats: [] }

  const ids = (commandes || []).map(c => c.id)
  const { data: factures } = ids.length
    ? await supabase.from('factures').select('commande_id, numero').in('commande_id', ids)
    : { data: [] }
  const numeroFacture = Object.fromEntries((factures || []).map(f => [f.commande_id, f.numero]))

  // Commandes du site : une ligne à l'encaissement, une ligne négative si remboursée
  const recettesSite = []
  for (const c of commandes || []) {
    const client = [c.profils?.prenom, c.profils?.nom].filter(Boolean).join(' ') || 'Client (compte supprimé)'
    const commun = {
      source: 'site', commandeId: c.id, tiers: client, libelle: nature(c.lignes), categorie: 'vente',
      mode: 'Carte bancaire (paiement en ligne)', reference: numeroFacture[c.id] || '',
    }
    const encaisse = c.encaisse_le && jourLocal(c.encaisse_le)
    if (encaisse && dansAnnee(encaisse)) {
      recettesSite.push({ ...commun, id: `enc-${c.id}`, date: encaisse, montant: parseFloat(c.total) || 0 })
    }
    const rembourse = c.rembourse_le && jourLocal(c.rembourse_le)
    if (rembourse && dansAnnee(rembourse)) {
      recettesSite.push({ ...commun, id: `remb-${c.id}`, date: rembourse, montant: -(parseFloat(c.total) || 0), libelle: `Remboursement : ${commun.libelle}` })
    }
  }

  const saisis = (mouvements || []).map(m => ({
    ...m, source: 'manuel', montant: parseFloat(m.montant) || 0, mode: libelleMode(m.mode_paiement),
  }))
  const parDate = (a, b) => a.date.localeCompare(b.date) || String(a.created_at || '').localeCompare(String(b.created_at || ''))

  return {
    manque: false,
    recettes: [...recettesSite, ...saisis.filter(m => m.type === 'recette')].sort(parDate),
    achats: saisis.filter(m => m.type === 'achat').sort(parDate),
  }
}

export const total = lignes => lignes.reduce((somme, l) => somme + l.montant, 0)

// ── Justificatifs (dossier privé) ──
const BUCKET = 'justificatifs'
const POIDS_MAX = 5 * 1024 * 1024

export async function envoyerJustificatif(fichier, annee) {
  const estPdf = fichier.type === 'application/pdf'
  const contenu = estPdf ? fichier : await compresser(fichier)
  if (contenu.size > POIDS_MAX) throw new Error('Fichier trop lourd (maximum 5 Mo).')
  const nom = fichier.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-').toLowerCase() || 'justificatif'
  const chemin = `${annee}/${Date.now()}_${nom}.${estPdf ? 'pdf' : 'jpg'}`
  const { error } = await supabase.storage.from(BUCKET).upload(chemin, contenu, { contentType: estPdf ? 'application/pdf' : 'image/jpeg' })
  if (error) throw error
  return chemin
}

export async function ouvrirJustificatif(chemin) {
  const fenetre = window.open('', '_blank') // ouverte tout de suite, sinon le navigateur la bloque
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(chemin, 300)
  if (error || !data?.signedUrl) { fenetre?.close(); alert('Justificatif introuvable.'); return }
  if (fenetre) fenetre.location = data.signedUrl
  else window.location.href = data.signedUrl
}

export const supprimerJustificatif = chemin => supabase.storage.from(BUCKET).remove([chemin])

// ── Export pour Excel : point-virgule, virgule décimale, accents conservés ──
export function exporterCsv(nomFichier, entetes, lignes) {
  const cellule = v => {
    const texte = typeof v === 'number' ? v.toFixed(2).replace('.', ',') : String(v ?? '')
    return /[";\n]/.test(texte) ? `"${texte.replace(/"/g, '""')}"` : texte
  }
  const contenu = [entetes, ...lignes].map(l => l.map(cellule).join(';')).join('\r\n')
  const lien = document.createElement('a')
  lien.href = URL.createObjectURL(new Blob(['﻿' + contenu], { type: 'text/csv;charset=utf-8' }))
  lien.download = nomFichier
  lien.click()
  URL.revokeObjectURL(lien.href)
}
