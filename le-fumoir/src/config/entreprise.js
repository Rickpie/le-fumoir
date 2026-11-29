// ─────────────────────────────────────────────────────────────────────────────
// Informations légales de l'entreprise — À COMPLÉTER
// Utilisées par les pages Mentions légales, CGV et Confidentialité.
// Tant qu'un champ est vide (''), il apparaît surligné « à compléter » sur le site.
// ─────────────────────────────────────────────────────────────────────────────

// Interrupteur : false = pages légales (mentions, CGV, confidentialité), leurs liens
// et la case « J'accepte les CGV » du panier sont masqués.
// Passer à true une fois l'entreprise créée et les champs ci-dessous remplis.
export const PAGES_LEGALES_ACTIVES = false

export const ENTREPRISE = {
  nomCommercial: 'PC Le Fumoir',
  responsable: '',          // Prénom et nom de l'exploitant
  statut: '',               // ex : 'Entrepreneur individuel (micro-entreprise)'
  siret: '',                // 14 chiffres
  adresse: '',              // Adresse du siège / du laboratoire
  email: 'pc.lefumoir@gmail.com',                // Adresse de contact affichée aux clients
  telephone: '',            // Facultatif
  tvaIntracom: '',          // Laisser vide si non assujetti (franchise en base de TVA)
  agrementSanitaire: '',    // N° d'agrément ou de déclaration DDPP, si applicable

  // Médiateur de la consommation (obligatoire pour vendre aux particuliers)
  mediateurNom: '',         // ex : 'CM2C' ou 'Medicys'
  mediateurSite: '',        // ex : 'https://www.cm2c.net'

  // Zone et délais (CGV)
  zoneLivraison: 'France métropolitaine',
  delaiPreparation: '',     // ex : '2 à 4 semaines selon l'affinage'
  lieuRetrait: '',          // Adresse de retrait sur place, si proposé
}

export const SITE = 'https://www.pc-fumoir.fr'
export const DATE_MAJ_LEGAL = '28 novembre 2026'
