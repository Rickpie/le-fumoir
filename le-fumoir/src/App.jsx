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
import Admin from './pages/Admin'
import Aujourdhui from './pages/admin/Aujourdhui'
import Commandes from './pages/admin/commandes/Commandes'
import AdminLayout from './pages/admin/AdminLayout'
import AdminOptions from './pages/admin/AdminOptions'
import AdminProduits from './pages/admin/AdminProduits'
import Produits from './pages/admin/produits/Produits'
import AdminCommandesActives from './pages/admin/AdminCommandesActives'
import AdminCommandesHistorique from './pages/admin/AdminCommandesHistorique'
import ProduitDetail from './pages/ProduitDetail'
import Panier from './pages/Panier'
import AdminContact from './pages/admin/AdminContact'
import MotDePasseOublie from './pages/MotDePasseOublie'
import ReinitialiserMotDePasse from './pages/ReinitialiserMotDePasse'
import Profil from './pages/Profil'
import AdminMessages from './pages/admin/AdminMessages'
import AdminAccueil from './pages/admin/AdminAccueil'
import AdminDocSechage from './pages/admin/AdminDocSechage'
import AdminFacture from './pages/admin/AdminFacture'
import AdminFactures from './pages/admin/AdminFactures'
import AdminParametresFacturation from './pages/admin/AdminParametresFacturation'
import AdminClients from './pages/admin/AdminClients'
import Clients from './pages/admin/clients/Clients'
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
import APropos from './pages/APropos'
import AdminPromos from './pages/admin/AdminPromos'
import AdminFAQ from './pages/admin/AdminFAQ'
import AdminCalculateur from './pages/admin/AdminCalculateur'
import AdminCalculateurConfig from './pages/admin/AdminCalculateurConfig'
import AdminReferentiel from './pages/admin/AdminReferentiel'
import Bibliotheque from './pages/admin/bibliotheque/Bibliotheque'
import CatalogueLayout from './pages/admin/CatalogueLayout'
import VersBibliotheque from './pages/admin/VersBibliotheque'
import AdminConservation from './pages/admin/AdminConservation'


function App() {
  useVisiteur()
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Accueil />} />
        <Route path="boutique" element={<Boutique />} />
        <Route path="a-propos" element={<APropos />} />
        <Route path="guide/*" element={<GuideReserve><Suspense fallback={<p style={{ color: 'var(--f-muted)' }}>Chargement du guide…</p>}><Guide /></Suspense></GuideReserve>} />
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
              <AdminLayout />
            </RouteProtegee>
          }
        >
          <Route index element={<Aujourdhui />} />
          <Route path="statistiques" element={<Admin />} />
          {/* Catalogue : une entrée de menu, des onglets */}
          <Route element={<CatalogueLayout />}>
            <Route path="referentiel" element={<Bibliotheque onglet="pieces" />} />
            <Route path="methodes" element={<Bibliotheque onglet="methodes" />} />
            <Route path="options" element={<AdminOptions />} />
            <Route path="conservation" element={<AdminConservation />} />
            <Route path="calculateur-config" element={<AdminCalculateurConfig />} />
            <Route path="promos" element={<AdminPromos />} />
          </Route>
          {/* Produits : tout se gère dans la Bibliothèque (anciens liens ?edit= et ?filtre= conservés) */}
          <Route path="produits" element={<VersBibliotheque />} />
          <Route path="produits-liste" element={<Produits />} />
          {/* « Calculer un prix » : remplacé par le détail du calcul dans la Bibliothèque */}
          <Route path="calculateur" element={<Navigate to="/admin/referentiel" replace />} />
          <Route path="calculateur-ancien" element={<AdminCalculateur />} />
          <Route path="mise-en-vente" element={<Navigate to="/admin/produits" replace />} />
          {/* Ancienne page produits, gardée le temps de valider la nouvelle */}
          <Route path="produits-ancien" element={<AdminProduits />} />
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
          <Route path="clients-ancien" element={<AdminClients />} />
          <Route path="contact" element={<AdminContact />} />
          <Route path="messages" element={<AdminMessages />} />
          <Route path="faq" element={<AdminFAQ />} />
          <Route path="referentiel-ancien" element={<AdminReferentiel />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
