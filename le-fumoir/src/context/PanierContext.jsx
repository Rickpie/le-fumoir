import { createContext, useCallback, useContext, useState, useEffect } from 'react'
import { supabase } from '../supabase'

const PanierContext = createContext()

const CLE_STORAGE = 'lefumoir_panier'
const QUANTITE_MAX = 50 // même limite que le serveur de paiement

function lireStorage() {
  try {
    const raw = localStorage.getItem(CLE_STORAGE)
    const liste = raw ? JSON.parse(raw) : []
    // On ne garde que des lignes valides (panier modifié à la main ou ancien format)
    return Array.isArray(liste) ? liste.filter(i => i && i.id && i.produit_id && Number.isFinite(i.prix_unitaire) && Number.isInteger(i.quantite) && i.quantite > 0) : []
  } catch {
    return []
  }
}

export function PanierProvider({ children }) {
  const [items, setItems] = useState(() => lireStorage())

  useEffect(() => {
    localStorage.setItem(CLE_STORAGE, JSON.stringify(items))
  }, [items])

  function ajouterAuPanier(item) {
    setItems(prev => [...prev, item])
  }

  function retirerDuPanier(idItem) {
    setItems(prev => prev.filter(i => i.id !== idItem))
  }

  function viderPanier() {
    setItems([])
    localStorage.removeItem(CLE_STORAGE)
  }

  function modifierQuantite(idItem, quantite) {
    setItems(prev => prev.map(i => i.id === idItem ? { ...i, quantite: Math.min(QUANTITE_MAX, Math.max(1, quantite)) } : i))
  }

  // Prix à jour depuis la boutique (un prix a pu changer depuis l'ajout au panier) ;
  // un produit retiré de la vente est signalé « indisponible ». Mêmes règles que le serveur de paiement.
  const actualiserPrix = useCallback(async () => {
    const ids = [...new Set(lireStorage().map(i => i.produit_id))]
    if (!ids.length) return
    const [{ data: produits }, { data: formats }] = await Promise.all([
      supabase.from('produits').select('id, prix, visible').in('id', ids),
      supabase.from('produit_formats').select('id, produit_id, prix').in('produit_id', ids),
    ])
    if (!produits) return
    setItems(prev => prev.map(i => {
      const p = produits.find(x => x.id === i.produit_id)
      const formatsDuProduit = (formats || []).filter(f => f.produit_id === i.produit_id)
      const format = formatsDuProduit.find(f => f.id === i.format_id)
      if (!p || !p.visible || (formatsDuProduit.length && !format)) return { ...i, indisponible: true }
      const base = parseFloat(format ? format.prix : p.prix) || 0
      const supplements = Math.max(0, new Set((i.epices || []).map(e => e.id)).size - 1) * 0.2
        + (i.inserts || []).reduce((s, x) => s + (parseFloat(x.prix_supplement) || 0), 0)
      return { ...i, indisponible: false, prix_unitaire: Math.round((base + supplements) * 100) / 100 }
    }))
  }, [])

  const total = items.reduce((sum, item) => sum + item.prix_unitaire * item.quantite, 0)
  const nombreArticles = items.reduce((sum, item) => sum + item.quantite, 0)
  // Prix dégressif : seuls les articles fumés à la commande comptent (pas l'huile, le sel… fumés d'avance)
  const articlesRemise = items.filter(i => !i.hors_remise)
  const nombrePiecesRemise = articlesRemise.reduce((sum, item) => sum + item.quantite, 0)
  const totalRemise = articlesRemise.reduce((sum, item) => sum + item.prix_unitaire * item.quantite, 0)

  return (
    <PanierContext.Provider value={{ items, actualiserPrix, ajouterAuPanier, retirerDuPanier, viderPanier, modifierQuantite, total, nombreArticles, nombrePiecesRemise, totalRemise }}>
      {children}
    </PanierContext.Provider>
  )
}

export function usePanier() {
  return useContext(PanierContext)
}
