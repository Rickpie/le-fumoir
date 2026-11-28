// Étapes d'une commande, dans l'ordre du parcours.
// en_attente : le client n'a pas terminé le paiement (rien à faire, disparaît seule sous 24 h)
// autorisee  : payée, montant réservé sur la carte → l'artisan valide et encaisse
// confirmee  : encaissée → à préparer
// en_preparation → expediee (ou retirée sur place)
// annulee    : refusée, remboursée ou paiement abandonné
export const ETAPES = [
  { id: 'autorisee', label: 'À valider', couleur: 'var(--f-purple)', aide: 'Payées : le montant est réservé sur la carte du client. Validez pour encaisser.' },
  { id: 'confirmee', label: 'À préparer', couleur: 'var(--f-accent)', aide: 'Encaissées, en attente de préparation.' },
  { id: 'en_preparation', label: 'En préparation', couleur: 'var(--f-amber)', aide: 'En cours de salaison / fumage / affinage.' },
  { id: 'expediee', label: 'Expédiées', couleur: 'var(--f-blue)', aide: 'Envoyées ou retirées par le client.' },
  { id: 'annulee', label: 'Annulées', couleur: 'var(--f-muted)', aide: 'Refusées, remboursées, ou paiement abandonné.' },
  { id: 'en_attente', label: 'Paiement non finalisé', couleur: 'var(--f-muted)', aide: "Le client n'a pas terminé son paiement. Elles passent automatiquement en « annulée » au bout de 24 h." },
]

export const etape = id => ETAPES.find(e => e.id === id) || { id, label: id, couleur: 'var(--f-muted)' }
