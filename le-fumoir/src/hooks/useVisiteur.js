import { useEffect } from 'react'
import { supabase } from '../supabase'

// Mesure d'audience interne (nombre de visiteurs), sans outil tiers.
// Conforme à l'exemption de consentement de la CNIL : identifiant anonyme, propre au site,
// utilisé uniquement pour compter les visites, et renouvelé au bout de 13 mois maximum.
// (Décrit dans la politique de confidentialité — à mettre à jour si ce fonctionnement change.)
const CLE = 'visiteur_id'
const DUREE_MAX_MS = 13 * 30 * 24 * 3600 * 1000

function identifiantVisiteur() {
  try {
    const stocke = JSON.parse(localStorage.getItem(CLE) || 'null')
    if (stocke?.id && Date.now() - stocke.cree < DUREE_MAX_MS) return stocke.id
  } catch {
    // ancien format (texte simple) ou valeur illisible : on en crée un nouveau
  }
  const id = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2)
  localStorage.setItem(CLE, JSON.stringify({ id, cree: Date.now() }))
  return id
}

export function useVisiteur() {
  useEffect(() => {
    // `.then()` est nécessaire : sans lui, la requête Supabase n'est jamais envoyée
    supabase.from('visites').insert({ visiteur_id: identifiantVisiteur() }).then(() => {})
  }, [])
}
