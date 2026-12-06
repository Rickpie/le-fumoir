import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { AuthProvider } from './context/AuthContext'
import { PanierProvider } from './context/PanierContext'
import { NotificationProvider } from './context/NotificationContext'
import './index.css'
import App from './App.jsx'

// Après une mise en ligne, un onglet resté ouvert peut réclamer un fichier qui n'existe plus
// (ex. le guide) : on recharge la page une fois pour récupérer la nouvelle version.
// Garde-fou : pas plus d'un rechargement automatique toutes les 10 s (évite une boucle si le site est en panne).
// Sinon, l'erreur remonte et le filet d'erreur affiche un bouton « Recharger ».
window.addEventListener('vite:preloadError', (e) => {
  const dernier = Number(sessionStorage.getItem('rechargement-version') || 0)
  if (Date.now() - dernier > 10000) {
    e.preventDefault()
    sessionStorage.setItem('rechargement-version', String(Date.now()))
    window.location.reload()
  }
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <AuthProvider>
          <PanierProvider>
            <NotificationProvider>
              <App />
            </NotificationProvider>
          </PanierProvider>
        </AuthProvider>
      </BrowserRouter>
    </HelmetProvider>
  </StrictMode>,
)