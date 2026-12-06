import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useVisiteur } from './hooks/useVisiteur'
import Layout from './components/layout/Layout'
import RouteProtegee from './components/RouteProtegee'
import Accueil from './pages/Accueil'
import Boutique from './pages/Boutique'
import Contact from './pages/Contact'
import FAQ from './pages/FAQ'
import Connexion from './pages/Connexion'
import Inscription from './pages/Inscription'
import ProduitDetail from './pages/ProduitDetail'
import Panier from './pages/Panier'
import MotDePasseOublie from './pages/MotDePasseOublie'
import ReinitialiserMotDePasse from './pages/ReinitialiserMotDePasse'
import Profil from './pages/Profil'
import PaiementSucces from './pages/PaiementSucces'
import PaiementAnnule from './pages/PaiementAnnule'
import Calculatrice from './pages/Calculatrice'
import NotFound from './pages/NotFound'
import MentionsLegales from './pages/MentionsLegales'
import CGV from './pages/CGV'
import Confidentialite from './pages/Confidentialite'
import { PAGES_LEGALES_ACTIVES } from './config/entreprise'

// Guide : chargé seulement quand on l'ouvre (textes + rendu Markdown)
const Guide = lazy(() => import('./guide/Guide'))
import GuideReserve from './guide/GuideReserve'
import FiletErreur from './components/FiletErreur'
import APropos from './pages/APropos'

// Espace admin : chargé seulement quand l'admin l'ouvre (les visiteurs ne téléchargent pas ce code)
const Admin = lazy(() => import('./pages/Admin'))
const Aujourdhui = lazy(() => import('./pages/admin/Aujourdhui'))
const Commandes = lazy(() => import('./pages/admin/commandes/Commandes'))
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const AdminOptions = lazy(() => import('./pages/admin/AdminOptions'))
const AdminCommandesActives = lazy(() => import('./pages/admin/AdminCommandesActives'))
const AdminCommandesHistorique = lazy(() => import('./pages/admin/AdminCommandesHistorique'))
const AdminContact = lazy(() => import('./pages/admin/AdminContact'))
const AdminMessages = lazy(() => import('./pages/admin/AdminMessages'))
const AdminAccueil = lazy(() => import('./pages/admin/AdminAccueil'))
const AdminDocSechage = lazy(() => import('./pages/admin/AdminDocSechage'))
const AdminFacture = lazy(() => import('./pages/admin/AdminFacture'))
const AdminFactures = lazy(() => import('./pages/admin/AdminFactures'))
const AdminParametresFacturation = lazy(() => import('./pages/admin/AdminParametresFacturation'))
const Clients = lazy(() => import('./pages/admin/clients/Clients'))
const AdminPromos = lazy(() => import('./pages/admin/AdminPromos'))
const AdminFAQ = lazy(() => import('./pages/admin/AdminFAQ'))
const AdminCalculateurConfig = lazy(() => import('./pages/admin/AdminCalculateurConfig'))
const Bibliotheque = lazy(() => import('./pages/admin/bibliotheque/Bibliotheque'))
const CatalogueLayout = lazy(() => import('./pages/admin/CatalogueLayout'))
const VersBibliotheque = lazy(() => import('./pages/admin/VersBibliotheque'))
const AdminConservation = lazy(() => import('./pages/admin/AdminConservation'))
const AdminReleves = lazy(() => import('./pages/admin/AdminReleves'))

const chargementAdmin = <p className="p-6 text-sm" style={{ color: 'var(--f-muted)' }}>Chargement…</p>

function App() {
  useVisiteur()
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Accueil />} />
        <Route path="boutique" element={<Boutique />} />
        <Route path="a-propos" element={<APropos />} />
        <Route path="guide/*" element={<FiletErreur><GuideReserve><Suspense fallback={<p style={{ color: 'var(--f-muted)' }}>Chargement du guide…</p>}><Guide /></Suspense></GuideReserve></FiletErreur>} />
        {PAGES_LEGALES_ACTIVES && (
          <>
            <Route path="mentions-legales" element={<MentionsLegales />} />
            <Route path="cgv" element={<CGV />} />
            <Route path="confidentialite" element={<Confidentialite />} />
          </>
        )}
        <Route path="faq" element={<FAQ />} />
        <Route path="contact" element={<Contact />} />
        <Route path="connexion" element={<Connexion />} />
        <Route path="inscription" element={<Inscription />} />
        <Route path="produit/:id" element={<ProduitDetail />} />
        <Route path="panier" element={<Panier />} />
        <Route path="mot-de-passe-oublie" element={<MotDePasseOublie />} />
        <Route path="reinitialiser-mot-de-passe" element={<ReinitialiserMotDePasse />} />
        <Route path="profil" element={<Profil />} />
        <Route path="calculatrice" element={<Calculatrice />} />
        <Route path="paiement-succes" element={<PaiementSucces />} />
        <Route path="paiement-annule" element={<PaiementAnnule />} />
        <Route
          path="admin"
          element={
            <RouteProtegee>
              <Suspense fallback={chargementAdmin}>
                <AdminLayout />
              </Suspense>
            </RouteProtegee>
          }
        >
          <Route index element={<Aujourdhui />} />
          <Route path="statistiques" element={<Admin />} />
          {/* Catalogue : une entrée de menu, des onglets */}
          <Route element={<CatalogueLayout />}>
            <Route path="referentiel" element={<Bibliotheque onglet="pieces" />} />
            <Route path="methodes" element={<Bibliotheque onglet="methodes" />} />
            <Route path="releves" element={<AdminReleves />} />
            <Route path="options" element={<AdminOptions />} />
            <Route path="conservation" element={<AdminConservation />} />
            <Route path="calculateur-config" element={<AdminCalculateurConfig />} />
            <Route path="promos" element={<AdminPromos />} />
          </Route>
          {/* Produits : tout se gère dans la Bibliothèque (anciens liens ?edit= et ?filtre= conservés) */}
          <Route path="produits" element={<VersBibliotheque />} />
          {/* « Calculer un prix » : remplacé par le détail du calcul dans la Bibliothèque */}
          <Route path="calculateur" element={<Navigate to="/admin/referentiel" replace />} />
          <Route path="mise-en-vente" element={<Navigate to="/admin/produits" replace />} />
          <Route path="commandes" element={<Commandes />} />
          <Route path="historique-commandes" element={<Navigate to="/admin/commandes?onglet=expediee" replace />} />
          {/* Anciennes pages commandes, gardées le temps de valider la nouvelle */}
          <Route path="commandes-ancien" element={<AdminCommandesActives />} />
          <Route path="historique-ancien" element={<AdminCommandesHistorique />} />
          <Route path="accueil" element={<AdminAccueil />} />
          <Route path="doc-sechage" element={<AdminDocSechage />} />
          <Route path="factures" element={<AdminFactures />} />
          <Route path="facture/:commandeId" element={<AdminFacture />} />
          <Route path="parametres-facturation" element={<AdminParametresFacturation />} />
          <Route path="clients" element={<Clients />} />
          <Route path="contact" element={<AdminContact />} />
          <Route path="messages" element={<AdminMessages />} />
          <Route path="faq" element={<AdminFAQ />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
