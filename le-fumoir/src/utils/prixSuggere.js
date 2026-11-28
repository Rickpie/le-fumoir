// Calcul du prix de revient et du prix conseillé d'une pièce (morceau) du référentiel.
// Source unique utilisée par l'admin (fiche produit, création en lot).
//
// prix de revient = coût matière (prix/kg moyen × poids moyen)
//                 + frais variables du profil de préparation (au kg ou fixes)
//                 + part des frais de tournée (total tournée / nb de pièces par tournée)
//                 + main d'œuvre (temps de préparation × taux horaire)
// prix conseillé  = prix de revient × (1 + marge %), arrondi à l'euro supérieur

export function poidsMoyenG(observations = []) {
  const avecPoids = observations.filter(o => o.poids_g)
  if (!avecPoids.length) return 0
  return avecPoids.reduce((s, o) => s + parseInt(o.poids_g), 0) / avecPoids.length
}

export function calculerPrixSuggere(morceau, { observations = [], fraisProfil = [], config = [] }) {
  if (!morceau) return null

  const avecPrix = observations.filter(o => o.prix_kg)
  const prixKg = avecPrix.length ? avecPrix.reduce((s, o) => s + parseFloat(o.prix_kg), 0) / avecPrix.length : 0
  const poidsG = poidsMoyenG(observations)
  const coutMatiere = (prixKg * poidsG) / 1000

  const fraisVariables = fraisProfil.reduce((s, f) => {
    const montant = parseFloat(f.montant || 0)
    return s + (f.type_calcul === 'poids' ? (poidsG / 1000) * montant : montant)
  }, 0)

  const valeur = cle => parseFloat(config.find(c => c.cle === cle)?.valeur) || 0
  const totalTournee = config.filter(c => c.type === 'tournee').reduce((s, c) => s + (parseFloat(c.valeur) || 0), 0)
  const nbPieces = valeur('nb_pieces_tournee') || 5
  const fraisTournee = totalTournee / nbPieces
  const mainOeuvre = ((morceau.temps_prep_min || 0) / 60) * valeur('taux_horaire')
  const marge = valeur('marge_defaut') || 30

  const prixRevient = coutMatiere + fraisVariables + fraisTournee + mainOeuvre
  return {
    prix: Math.ceil(prixRevient * (1 + marge / 100)),
    prixRevient,
    marge,
    poidsG: Math.round(poidsG),
    donneesSuffisantes: avecPrix.length > 0 && poidsG > 0,
  }
}

export function fourchettePoids(g) {
  if (!g || g <= 0) return null
  const pas = g < 200 ? 50 : 100
  const bas = Math.floor(g / pas) * pas
  if (bas >= 1000) return `${(bas / 1000).toFixed(1)}–${((bas + pas) / 1000).toFixed(1)} kg`
  return `${bas}–${bas + pas} g`
}
