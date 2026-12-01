// Montant en euros affiché dans un champ : toujours 2 décimales (0.10 et non 0.1). Vide reste vide.
export const deuxDecimales = v => (v === '' || v === null || v === undefined || Number.isNaN(parseFloat(v)) ? '' : parseFloat(v).toFixed(2))
