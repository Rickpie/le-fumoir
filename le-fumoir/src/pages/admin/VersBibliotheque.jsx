import { Navigate, useLocation } from 'react-router-dom'

// L'ancienne adresse /admin/produits mène à la Bibliothèque, en gardant ?edit= et ?filtre=
function VersBibliotheque() {
  const { search } = useLocation()
  return <Navigate to={`/admin/referentiel${search}`} replace />
}

export default VersBibliotheque
