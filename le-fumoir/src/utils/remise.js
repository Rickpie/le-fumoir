// Prix dégressif : dès la 2e pièce d'une commande, remise fixe par pièce supplémentaire.
// Même règle côté serveur (supabase/functions/creer-session-paiement) : les garder identiques.
export function calculerRemise(nbPieces, remiseParPiece, totalProduits) {
  if (!(nbPieces > 1) || !(remiseParPiece > 0)) return 0
  const remise = (nbPieces - 1) * remiseParPiece
  return Math.round(Math.min(remise, totalProduits) * 100) / 100
}

// Texte affiché au client dans le (i) à côté de la remise
export const EXPLICATION_REMISE =
  "Je travaille à la commande : chaque tournée de fumage (sciure, mise en route, déplacement) a un coût fixe, " +
  "que vous commandiez 1 ou plusieurs pièces. Quand vos pièces partagent la même tournée, je vous fais profiter de l'économie."
