import { createContext, useContext, useState, useEffect } from 'react'

const PanierContext = createContext()

const CLE_STORAGE = 'lefumoir_panier'

function lireStorage() {
  try {
    const raw = localStorage.getItem(CLE_STORAGE)
    return raw ? JSON.parse(raw) : []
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
    setItems(prev => prev.map(i => i.id === idItem ? { ...i, quantite: Math.max(1, quantite) } : i))
  }

  const total = items.reduce((sum, item) => sum + item.prix_unitaire * item.quantite, 0)
  const nombreArticles = items.reduce((sum, item) => sum + item.quantite, 0)
  // Prix dégressif : seuls les articles fumés à la commande comptent (pas l'huile, le sel… fumés d'avance)
  const articlesRemise = items.filter(i => !i.hors_remise)
  const nombrePiecesRemise = articlesRemise.reduce((sum, item) => sum + item.quantite, 0)
  const totalRemise = articlesRemise.reduce((sum, item) => sum + item.prix_unitaire * item.quantite, 0)

  return (
    <PanierContext.Provider value={{ items, ajouterAuPanier, retirerDuPanier, viderPanier, modifierQuantite, total, nombreArticles, nombrePiecesRemise, totalRemise }}>
      {children}
    </PanierContext.Provider>
  )
}

export function usePanier() {
  return useContext(PanierContext)
}
