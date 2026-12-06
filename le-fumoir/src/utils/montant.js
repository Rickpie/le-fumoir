// Montant en euros affiché dans un champ : toujours 2 décimales (0.10 et non 0.1). Vide reste vide.
export const deuxDecimales = v => (v === '' || v === null || v === undefined || Number.isNaN(parseFloat(v)) ? '' : parseFloat(v).toFixed(2))

// Montant affiché au client, à la française : 27 → « 27,00 € »
export const euros = v => `${(parseFloat(v) || 0).toFixed(2).replace('.', ',')} €`
