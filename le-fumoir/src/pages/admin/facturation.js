// Partagé par la page Facture et les Paramètres de facturation.

// Textes proposés tant que les Paramètres de facturation n'ont pas été remplis
export const CONDITIONS_PAR_DEFAUT = 'Réglée par carte bancaire lors de la commande.'
export const MENTIONS_PAR_DEFAUT = "TVA non applicable, art. 293 B du CGI. Pas d'escompte pour paiement anticipé. Pénalité de retard : 3 fois le taux d'intérêt légal. Indemnité forfaitaire de recouvrement : 40 €."

export const styleChamp = {
  border: '1px solid var(--f-border)',
  background: 'var(--f-bg)',
  color: 'var(--f-heading)',
  borderRadius: '8px',
  padding: '6px 10px',
  fontSize: '0.875rem',
  width: '100%',
  outline: 'none',
}

export const styleLibelle = {
  fontSize: '0.68rem',
  fontWeight: '700',
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: 'var(--f-text)',
  marginBottom: '4px',
  display: 'block',
}
