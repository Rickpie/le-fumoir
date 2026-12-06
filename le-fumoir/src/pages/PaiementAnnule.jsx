import { useNavigate } from 'react-router-dom'
import SEO from '../components/SEO'

function PaiementAnnule() {
  const navigate = useNavigate()

  return (
    <div className="max-w-lg mx-auto text-center py-20">
      <SEO titre="Paiement annulé — PC Le Fumoir" noindex />
      <div className="text-6xl mb-6">↩️</div>
      <h1 className="text-2xl font-semibold mb-3" style={{ color: 'var(--f-heading)' }}>
        Paiement annulé
      </h1>
      <p className="text-base mb-8" style={{ color: 'var(--f-text)' }}>
        Votre panier a été conservé. Vous pouvez reprendre votre commande quand vous voulez.
      </p>

      <div className="flex gap-3 justify-center">
        <button
          onClick={() => navigate('/panier')}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold"
          style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)' }}>
          Retourner au panier
        </button>
        <button
          onClick={() => navigate('/boutique')}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold"
          style={{ background: 'var(--f-card)', color: 'var(--f-text)', border: '1px solid var(--f-border)' }}>
          Continuer mes achats
        </button>
      </div>
    </div>
  )
}

export default PaiementAnnule
