import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { usePanier } from '../context/PanierContext'
import SEO from '../components/SEO'

function PaiementSucces() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { viderPanier } = usePanier()

  useEffect(() => {
    if (!searchParams.get('session_id')) {
      navigate('/', { replace: true })
      return
    }
    viderPanier()
    // une seule fois, à l'arrivée sur la page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="max-w-lg mx-auto text-center py-20">
      <SEO titre="Commande confirmée — PC Le Fumoir" noindex />
      <div className="text-6xl mb-6">🎉</div>
      <h1 className="text-2xl font-semibold mb-3" style={{ color: 'var(--f-heading)' }}>
        Paiement confirmé !
      </h1>
      <p className="text-base mb-2" style={{ color: 'var(--f-text)' }}>
        Merci pour votre commande. L'artisan vous contactera prochainement pour convenir des modalités.
      </p>
      <p className="text-sm mb-8" style={{ color: 'var(--f-text)', opacity: 0.7 }}>
        Un guide de séchage vous sera envoyé par email si votre commande contient de la viande à affiner.
      </p>

      <div className="flex gap-3 justify-center">
        <button
          onClick={() => navigate('/boutique')}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold"
          style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)' }}>
          Retour à la boutique
        </button>
        <button
          onClick={() => navigate('/profil')}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold"
          style={{ background: 'var(--f-card)', color: 'var(--f-text)', border: '1px solid var(--f-border)' }}>
          Mes commandes
        </button>
      </div>
    </div>
  )
}

export default PaiementSucces
