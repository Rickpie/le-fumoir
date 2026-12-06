import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { supabase } from '../supabase'

// Pastilles de l'admin : messages non lus et commandes payées à valider (« autorisee »).
// Recalculées à chaque changement de page et quand une page envoie l'événement « fumoir:compteurs »
// (message lu, commande traitée…). `actif` = false : aucune requête (visiteur non admin).
export function useCompteursAdmin(actif = true) {
  const [compteurs, setCompteurs] = useState({ messages: 0, commandes: 0 })
  const { pathname } = useLocation()

  useEffect(() => {
    if (!actif) return
    let annule = false
    async function charger() {
      const [{ count: messages }, { count: commandes }] = await Promise.all([
        supabase.from('messages_contact').select('*', { count: 'exact', head: true }).eq('lu', false),
        supabase.from('commandes').select('*', { count: 'exact', head: true }).eq('statut', 'autorisee'),
      ])
      if (!annule) setCompteurs({ messages: messages || 0, commandes: commandes || 0 })
    }
    charger()
    window.addEventListener('fumoir:compteurs', charger)
    return () => { annule = true; window.removeEventListener('fumoir:compteurs', charger) }
  }, [actif, pathname])

  return compteurs
}
