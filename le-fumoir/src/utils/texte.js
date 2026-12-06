// « 1 produit », « 3 produits » (pluriel irrégulier en 3e argument si besoin)
export const nb = (n, mot, pluriel = `${mot}s`) => `${n} ${n > 1 ? pluriel : mot}`

// Accord d'un mot seul : s(3) → 's', s(1) → ''
export const s = n => (n > 1 ? 's' : '')
