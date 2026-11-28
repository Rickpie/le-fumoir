// Prix dégressif : dès la 2e pièce d'une commande, remise fixe par pièce supplémentaire.
// Même règle côté serveur (supabase/functions/creer-session-paiement) : les garder identiques.
export function calculerRemise(nbPieces, remiseParPiece, totalProduits) {
  if (!(nbPieces > 1) || !(remiseParPiece > 0)) return 0
  const remise = (nbPieces - 1) * remiseParPiece
  return Math.round(Math.min(remise, totalProduits) * 100) / 100
}
