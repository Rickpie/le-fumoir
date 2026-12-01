// Calcul du prix de revient et du prix conseillé d'une pièce (morceau) de la bibliothèque.
// SOURCE UNIQUE : utilisée par la fiche produit, la création en lot, la bibliothèque des pièces
// et le calculateur. Toute évolution de la formule se fait ici.
//
// prix de revient = coût matière (prix/kg moyen × poids moyen)
//                 + frais de la méthode de préparation (montant × quantité, par pièce ou par kg)
//                 + part des frais fixes de tournée (total tournée / nb de pièces par tournée)
//                 + main d'œuvre (temps de préparation × taux horaire)
// prix conseillé  = (prix de revient × (1 + marge %) + frais fixes de paiement)
//                   ÷ (1 − cotisations % − frais de paiement %), arrondi à l'euro supérieur
//   (cotisations et frais Stripe sont prélevés sur le PRIX DE VENTE, d'où la division)

const moyenne = valeurs => (valeurs.length ? valeurs.reduce((s, v) => s + v, 0) / valeurs.length : 0)

export function prixKgMoyen(observations = []) {
  return moyenne(observations.filter(o => o.prix_kg).map(o => parseFloat(o.prix_kg)))
}

export function poidsMoyenG(observations = []) {
  return moyenne(observations.filter(o => o.poids_g).map(o => parseInt(o.poids_g)))
}

// Coût d'un frais de méthode de préparation pour une pièce de `poidsG` grammes
export function coutFrais(frais, poidsG) {
  const montant = (parseFloat(frais.montant) || 0) * (parseInt(frais.quantite) || 1)
  return frais.type_calcul === 'poids' ? (poidsG / 1000) * montant : montant
}

// `ajustements` : { prixKg, poidsG, marge, tauxHoraire } remplacent les valeurs par défaut ;
// { emballage } = coût d'emballage d'un format (bouteille, pot…), ajouté au prix de revient
export function calculerPrixSuggere(morceau, { observations = [], fraisProfil = [], config = [] }, ajustements = {}) {
  if (!morceau) return null

  const valeur = cle => parseFloat(config.find(c => c.cle === cle)?.valeur) || 0
  const nombre = v => (v === undefined || v === null || v === '' ? null : parseFloat(v))

  const prixKg = nombre(ajustements.prixKg) ?? prixKgMoyen(observations)
  const poidsG = nombre(ajustements.poidsG) ?? poidsMoyenG(observations)
  // Marge : celle de la catégorie de la pièce si elle en a une, sinon la marge par défaut (Frais & marge)
  const margeCategorie = nombre(morceau.marge_categorie)
  const marge = nombre(ajustements.marge) ?? margeCategorie ?? (valeur('marge_defaut') || 30)
  const tauxHoraire = nombre(ajustements.tauxHoraire) ?? valeur('taux_horaire')

  const coutMatiere = (prixKg * poidsG) / 1000
  const fraisPreparation = fraisProfil.reduce((s, f) => s + coutFrais(f, poidsG), 0)
  const totalTournee = config.filter(c => c.type === 'tournee').reduce((s, c) => s + (parseFloat(c.valeur) || 0), 0)
  const nbPiecesTournee = valeur('nb_pieces_tournee') || 5
  // Accompagnement (huile, sel… fumés avec une commande de viande) : aucune séance de fumoir dans le prix.
  // Pièce fumée d'avance (futurs produits en stock) : son coût de fumage au kg / au litre.
  const fraisTournee = morceau.accompagnement ? 0
    : morceau.fume_avance ? ((parseFloat(morceau.cout_fumage_kg) || 0) * poidsG) / 1000
      : totalTournee / nbPiecesTournee
  const emballage = nombre(ajustements.emballage) || 0
  const mainOeuvre = ((morceau.temps_prep_min || 0) / 60) * tauxHoraire

  const prixRevient = coutMatiere + fraisPreparation + fraisTournee + mainOeuvre + emballage
  const { prix, charges } = prixAvecCharges(prixRevient, marge, config)
  return {
    prix,
    charges,
    prixRevient,
    marge,
    margeSource: margeCategorie != null ? 'categorie' : 'defaut',
    prixKg,
    poidsG: Math.round(poidsG),
    detail: { coutMatiere, fraisPreparation, fraisTournee, totalTournee, nbPiecesTournee, mainOeuvre, tauxHoraire, emballage, fumeAvance: !!morceau.fume_avance, accompagnement: !!morceau.accompagnement },
    donneesSuffisantes: prixKg > 0 && poidsG > 0,
  }
}

// Ajoute la marge, puis les charges prélevées sur le prix de vente (cotisations, frais de paiement)
export function prixAvecCharges(prixRevient, marge, config = []) {
  const valeur = cle => parseFloat(config.find(c => c.cle === cle)?.valeur) || 0
  const pct = Math.min(90, valeur('charges_cotisations_pct') + valeur('charges_paiement_pct'))
  const fixe = valeur('charges_paiement_fixe')
  const prix = Math.ceil((prixRevient * (1 + marge / 100) + fixe) / (1 - pct / 100))
  return { prix, charges: Math.round((prix * pct / 100 + fixe) * 100) / 100 }
}

export function fourchettePoids(g) {
  if (!g || g <= 0) return null
  const pas = g < 200 ? 50 : 100
  const bas = Math.floor(g / pas) * pas
  if (bas >= 1000) return `${(bas / 1000).toFixed(1)}–${((bas + pas) / 1000).toFixed(1)} kg`
  return `${bas}–${bas + pas} g`
}

// Supplément conseillé d'un insert : (coût d'achat + temps × taux horaire) avec la marge,
// puis les charges prélevées sur la vente (cotisations, frais de paiement en %), arrondi aux 10 centimes supérieurs.
export function supplementConseille(insert, config = []) {
  const valeur = cle => parseFloat(config.find(c => c.cle === cle)?.valeur) || 0
  const tauxHoraire = valeur('taux_horaire')
  const marge = valeur('marge_defaut') || 30
  const pct = Math.min(90, valeur('charges_cotisations_pct') + valeur('charges_paiement_pct'))
  const cout = parseFloat(insert?.cout_achat) || 0
  const mainOeuvre = ((parseInt(insert?.temps_min) || 0) / 60) * tauxHoraire
  const revient = cout + mainOeuvre
  if (revient <= 0) return null
  const prix = Math.ceil(Number(((revient * (1 + marge / 100)) / (1 - pct / 100) * 10).toFixed(6))) / 10
  return { prix, revient, cout, mainOeuvre, tauxHoraire, marge }
}
