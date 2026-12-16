// Calcul rapide : prix de revente de ce qu'on vient d'acheter, et total par client.
// Même formule que la Bibliothèque (utils/prixSuggere.js), avec trois différences réglables :
// - coût de la pièce = prix NORMAL (une promo ne profite pas au client) ; le bénéfice, lui, se calcule sur le prix PAYÉ
// - séance de fumoir partagée entre toutes les pièces fumées ensemble (ou pas de fumoir du tout)
// - paiement en espèces / Wero : pas de frais de paiement en ligne
import { calculerPrixSuggere, supplementConseille } from '../../../utils/prixSuggere'

const nombre = v => parseFloat(String(v ?? '').replace(',', '.')) || 0
const moyenne = l => (l.length ? l.reduce((s, v) => s + v, 0) / l.length : 0)

// Un « type » = une pièce de la bibliothèque + une précision facultative (« IGP », « 1er choix »…)
export const cleType = a => `${a.morceauId}|${(a.precision || '').trim()}`

// Chaque ligne d'achat → liste des pièces (un saumon entier à 23,62 € = 2 filets à 11,81 €)
export function piecesAchetees(achats, cle) {
  return achats.filter(a => a.morceauId && cleType(a) === cle).flatMap(a => {
    const nb = Math.max(1, parseInt(a.pieces) || 1)
    const paye = nombre(a.paye) / nb
    const normal = (nombre(a.normal) || nombre(a.paye)) / nb
    return Array.from({ length: Math.max(1, parseInt(a.qte) || 1) * nb }, () => ({ paye, normal }))
  })
}

// Réglages du site adaptés au calcul : séance partagée, frais de paiement ou non
function configAdaptee(config, { piecesSeance, enLigne }) {
  return config.map(c => {
    if (c.cle === 'nb_pieces_tournee') return { ...c, valeur: Math.max(1, piecesSeance) }
    if (!enLigne && c.type === 'charges' && c.cle !== 'charges_cotisations_pct') return { ...c, valeur: 0 }
    return c
  })
}

// Prix de revente et bénéfice moyen d'un type de pièce achetée
export function calculerType(cle, achats, d, options) {
  const [morceauId, precision] = cle.split('|')
  const m = d.morceaux.find(x => x.id === morceauId)
  const pieces = piecesAchetees(achats, cle)
  if (!m || pieces.length === 0) return null
  const cat = d.categories.find(c => c.id === m.categorie_id)
  const obs = d.observations.filter(o => o.morceau_id === m.id)
  const poids = moyenne(obs.filter(o => o.poids_g).map(o => parseInt(o.poids_g))) || 1000
  const coutNormal = moyenne(pieces.map(p => p.normal))
  const coutPaye = moyenne(pieces.map(p => p.paye))
  const config = configAdaptee(d.config, options)
  const r = calculerPrixSuggere(
    // Pas de fumoir : aucune part de séance (comme un accompagnement)
    { ...m, marge_categorie: cat?.marge ?? null, accompagnement: !!cat?.accompagnement || !options.fume },
    { observations: obs, fraisProfil: d.frais.filter(f => f.profil_id === m.profil_id), config },
    { prixKg: (coutNormal / poids) * 1000, poidsG: poids },
  )
  const revientPaye = r.prixRevient - coutNormal + coutPaye
  return {
    nom: precision ? `${m.nom} (${precision})` : m.nom, nb: pieces.length, coutPaye, coutNormal, prix: r.prix,
    benefice: r.prix - r.charges - revientPaye,
    temps: m.temps_prep_min || 0,
  }
}

// Coût d'un insert : saisi en € ou calculé en grammes × prix au kilo
export const coutInsert = reglage => (nombre(reglage?.grammes) && nombre(reglage?.prixKg)
  ? (nombre(reglage.grammes) * nombre(reglage.prixKg)) / 1000
  : nombre(reglage?.cout))

export function calculerInsert(insert, reglage, d, options) {
  if (!insert) return null
  const cout = reglage ? coutInsert(reglage) : parseFloat(insert.cout_achat) || 0
  const config = configAdaptee(d.config, options)
  const s = supplementConseille({ ...insert, cout_achat: cout }, config)
  if (!s) return { prix: 0, benefice: 0, cout }
  const pct = ['charges_cotisations_pct', 'charges_paiement_pct']
    .reduce((t, cle) => t + (parseFloat(config.find(c => c.cle === cle)?.valeur) || 0), 0)
  return { prix: s.prix, cout, benefice: s.prix - s.prix * pct / 100 - s.revient, temps: parseInt(insert.temps_min) || 0 }
}
