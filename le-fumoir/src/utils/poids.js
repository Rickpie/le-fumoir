import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

// Poids indicatif des produits, calculé depuis les relevés d'achat de la bibliothèque
// (fonction SQL poids_indicatifs : seuls les poids sont publics, pas les prix d'achat).

let cache = null // { [produit_id]: { poids_min, poids_max, poids_moyen, nb_releves } }

export function usePoidsIndicatifs() {
  const [poids, setPoids] = useState(cache || {})
  useEffect(() => {
    if (cache) return
    supabase.rpc('poids_indicatifs').then(({ data }) => {
      cache = Object.fromEntries((data || []).map(l => [l.produit_id, l]))
      setPoids(cache)
    })
  }, [])
  return poids
}

const arrondir = g => Math.round(g / 50) * 50 || g
const texte = g => (g >= 1000 ? `${(g / 1000).toFixed(1).replace('.', ',').replace(',0', '')} kg` : `${g} g`)

// « environ 450 g » ou « 800 g à 1,2 kg » (avant séchage)
export function formaterPoids(p) {
  if (!p?.poids_moyen) return null
  const min = arrondir(p.poids_min)
  const max = arrondir(p.poids_max)
  if (p.nb_releves < 2 || max - min < 100) return `environ ${texte(arrondir(p.poids_moyen))}`
  return `${texte(min)} à ${texte(max)}`
}
