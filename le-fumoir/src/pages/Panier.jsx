import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ShoppingBag, Minus, Plus, Trash2, Truck, Store, CreditCard } from 'lucide-react'
import { usePanier } from '../context/PanierContext'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabase'
import { PAGES_LEGALES_ACTIVES } from '../config/entreprise'
import { calculerRemise, EXPLICATION_REMISE } from '../utils/remise'
import InfoBulle from '../components/ui/InfoBulle'
import Button from '../components/ui/Button'
import { euros } from '../utils/montant'

function Panier() {
  const { items, actualiserPrix, retirerDuPanier, modifierQuantite, total, nombrePiecesRemise, totalRemise } = usePanier()
  const { utilisateur } = useAuth()
  const navigate = useNavigate()
  const [chargementPaiement, setChargementPaiement] = useState(false)
  const [erreurPaiement, setErreurPaiement] = useState('')
  const [fraisCommande, setFraisCommande] = useState([])
  const [remiseParPiece, setRemiseParPiece] = useState(0)
  const [modeRetrait, setModeRetrait] = useState('livraison')
  // Sans pages légales publiées, pas de case CGV à cocher
  const [cgvAcceptees, setCgvAcceptees] = useState(!PAGES_LEGALES_ACTIVES)

  // Prix et disponibilités à jour à chaque ouverture du panier
  useEffect(() => { actualiserPrix() }, [actualiserPrix])
  const indisponibles = items.filter(i => i.indisponible)

  useEffect(() => {
    supabase.from('config_calculateur').select('label, valeur, unite').eq('type', 'commande').order('ordre')
      .then(({ data }) => setFraisCommande((data || []).filter(f => parseFloat(f.valeur) > 0)))
    supabase.from('config_calculateur').select('valeur').eq('cle', 'remise_piece_supplementaire').maybeSingle()
      .then(({ data }) => setRemiseParPiece(parseFloat(data?.valeur) || 0))
  }, [])

  const fraisActifs = modeRetrait === 'sur_place' ? [] : fraisCommande
  const totalFrais = fraisActifs.reduce((s, f) => s + parseFloat(f.valeur), 0)
  const remise = calculerRemise(nombrePiecesRemise, remiseParPiece, totalRemise)
  // Accompagnements (huile, sel…) : jamais commandés seuls
  const seulementAccompagnements = items.length > 0 && items.every(i => i.accompagnement)
  const totalAvecFrais = total - remise + totalFrais

  async function passerCommande() {
    if (!utilisateur) {
      navigate('/connexion', { state: { retour: '/panier' } })
      return
    }

    setChargementPaiement(true)
    setErreurPaiement('')

    try {
      const { data, error } = await supabase.functions.invoke('creer-session-paiement', {
        // Les prix ne sont pas envoyés : le serveur les recalcule depuis la base.
        body: {
          items: items.map(item => ({
            produit_id: item.produit_id,
            format_id: item.format_id || null,
            quantite: item.quantite,
            epices: (item.epices || []).map(e => ({ id: e.id })),
            inserts: (item.inserts || []).map(i => ({ id: i.id })),
          })),
          modeRetrait,
          siteUrl: window.location.origin,
        },
      })

      if (error) {
        // Erreur 400 = panier refusé par le serveur (produit retiré, épice indisponible…) : on affiche sa raison
        const detail = await error.context?.json?.().catch(() => null)
        throw new Error(detail?.error || 'Une erreur est survenue. Veuillez réessayer.')
      }
      if (!data?.url) throw new Error('Une erreur est survenue. Veuillez réessayer.')

      window.location.href = data.url
    } catch (err) {
      setErreurPaiement(err.message)
      setChargementPaiement(false)
    }
  }

  if (items.length === 0) {
    return (
      <motion.div
        className="text-center py-16"
        style={{ color: 'var(--f-text)' }}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <ShoppingBag size={40} strokeWidth={1.5} className="mx-auto mb-3" style={{ color: 'var(--f-muted)' }} />
        <p className="text-sm mb-4">Votre panier est vide.</p>
        <Button onClick={() => navigate('/boutique')}>
          Voir la boutique
        </Button>
      </motion.div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-medium mb-6" style={{ color: 'var(--f-heading)' }}>Votre panier</h1>

      <div className="flex flex-col gap-3 mb-6">
        <AnimatePresence>
          {items.map(item => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -24, transition: { duration: 0.2 } }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="rounded-xl border p-4 flex gap-4"
              style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}
            >
              {item.photo_url && (
                <img src={item.photo_url} alt={item.nom} className="w-20 h-20 object-cover rounded-lg" />
              )}
              <div className="flex-1">
                <h3 className="font-medium text-sm" style={{ color: 'var(--f-heading)' }}>{item.nom}</h3>
                {item.indisponible && (
                  <p className="text-xs mt-1 font-semibold" style={{ color: 'var(--f-danger)' }}>
                    N'est plus disponible : retirez-le du panier pour commander.
                  </p>
                )}

                {(item.epices || []).length > 0 && (
                  <p className="text-xs mt-1" style={{ color: 'var(--f-text)' }}>
                    Épices : {item.epices.map(e => e.nom).join(', ')}
                  </p>
                )}

                {(item.inserts || []).length > 0 && (
                  <p className="text-xs mt-1" style={{ color: 'var(--f-text)' }}>
                    Inserts : {item.inserts.map(i => i.nom).join(', ')}
                  </p>
                )}

                <div className="flex items-center gap-3 mt-3">
                  <button onClick={() => modifierQuantite(item.id, item.quantite - 1)}
                    className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'var(--f-bg)', color: 'var(--f-heading)', border: '1px solid var(--f-border)' }}>
                    <Minus size={12} strokeWidth={2.5} />
                  </button>
                  <span className="text-sm font-medium" style={{ color: 'var(--f-heading)' }}>{item.quantite}</span>
                  <button onClick={() => modifierQuantite(item.id, item.quantite + 1)}
                    className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'var(--f-bg)', color: 'var(--f-heading)', border: '1px solid var(--f-border)' }}>
                    <Plus size={12} strokeWidth={2.5} />
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-end justify-between">
                <span className="text-sm font-semibold" style={{ color: 'var(--f-accent)' }}>
                  {euros(item.prix_unitaire * item.quantite)}
                </span>
                <button onClick={() => retirerDuPanier(item.id)}
                  className="text-xs px-2 py-1 rounded-md flex items-center gap-1" style={{ background: 'color-mix(in srgb, var(--f-danger) 15%, transparent)', color: 'var(--f-danger)', border: '1px solid color-mix(in srgb, var(--f-danger) 30%, transparent)' }}>
                  <Trash2 size={12} strokeWidth={2} />
                  Retirer
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="rounded-xl p-4 mb-4 flex flex-col gap-3" style={{ background: 'var(--f-card)', border: '1px solid var(--f-border)' }}>
        {/* Toggle mode de retrait */}
        <div>
          <p className="text-xs font-medium mb-2" style={{ color: 'var(--f-heading)' }}>Mode de récupération</p>
          <div className="flex gap-2">
            <button
              onClick={() => setModeRetrait('livraison')}
              className="flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-1.5"
              style={{
                background: modeRetrait === 'livraison' ? 'var(--f-accent)' : 'var(--f-bg)',
                color: modeRetrait === 'livraison' ? 'var(--f-on-accent)' : 'var(--f-text)',
                border: '1px solid var(--f-border)',
              }}>
              <Truck size={14} strokeWidth={2} />
              Livraison
            </button>
            <button
              onClick={() => setModeRetrait('sur_place')}
              className="flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-1.5"
              style={{
                background: modeRetrait === 'sur_place' ? 'var(--f-accent)' : 'var(--f-bg)',
                color: modeRetrait === 'sur_place' ? 'var(--f-on-accent)' : 'var(--f-text)',
                border: '1px solid var(--f-border)',
              }}>
              <Store size={14} strokeWidth={2} />
              Récupérer sur place
            </button>
          </div>
          {modeRetrait === 'sur_place' && (
            <p className="text-xs mt-2" style={{ color: 'var(--f-text)' }}>
              Récupération à notre atelier — frais de livraison offerts.
            </p>
          )}
        </div>

        <div className="border-t" style={{ borderColor: 'var(--f-border)' }} />

        {/* Sous-total produits */}
        <div className="flex justify-between text-sm" style={{ color: 'var(--f-text)' }}>
          <span>Sous-total</span>
          <span>{euros(total)}</span>
        </div>

        {/* Prix dégressif */}
        {remise > 0 ? (
          <div className="flex justify-between text-sm font-medium" style={{ color: 'var(--f-success)' }}>
            <span className="flex items-center gap-1">Remise multi-pièces ({nombrePiecesRemise - 1} × {euros(remiseParPiece)}) <InfoBulle texte={EXPLICATION_REMISE} /></span>
            <span>− {euros(remise)}</span>
          </div>
        ) : remiseParPiece > 0 && nombrePiecesRemise === 1 && (
          <p className="text-xs" style={{ color: 'var(--f-success)' }}>
            Ajoutez une 2<sup>e</sup> pièce : − {euros(remiseParPiece)} sur votre commande, et autant pour chaque pièce en plus. <InfoBulle texte={EXPLICATION_REMISE} taille={12} />
          </p>
        )}

        {/* Frais à la commande (livraison etc.) */}
        {fraisActifs.map((f, i) => (
          <div key={i} className="flex justify-between text-sm" style={{ color: 'var(--f-text)' }}>
            <span className="flex items-center gap-1">
              {f.label}
            </span>
            <span>{euros(f.valeur)}</span>
          </div>
        ))}

        {seulementAccompagnements && (
          <p className="text-sm rounded-lg px-3 py-2" style={{ background: 'color-mix(in srgb, var(--f-accent) 10%, transparent)', color: 'var(--f-accent)' }}>
            🔥 Les huiles et sels fumés sont fumés en même temps qu'une pièce de viande ou de poisson :
            ajoutez au moins une pièce à votre panier pour pouvoir commander.
          </p>
        )}

        {/* Séparateur + Total */}
        <div className="pt-3 border-t flex items-center justify-between flex-wrap gap-3" style={{ borderColor: 'var(--f-border)' }}>
          <span className="text-lg font-semibold" style={{ color: 'var(--f-heading)' }}>Total : {euros(totalAvecFrais)}</span>
          <Button
            onClick={passerCommande}
            disabled={chargementPaiement || !cgvAcceptees || seulementAccompagnements || indisponibles.length > 0}
            icon={<CreditCard size={16} strokeWidth={2} />}
          >
            {chargementPaiement ? 'Redirection…' : 'Commander et payer'}
          </Button>
        </div>

        {PAGES_LEGALES_ACTIVES && (
        <label className="flex items-start gap-2 text-xs cursor-pointer" style={{ color: 'var(--f-text)' }}>
          <input type="checkbox" checked={cgvAcceptees} onChange={e => setCgvAcceptees(e.target.checked)}
            className="mt-0.5" style={{ accentColor: 'var(--f-accent)' }} />
          <span>
            J'accepte les <Link to="/cgv" target="_blank" style={{ color: 'var(--f-accent)' }}>conditions générales de vente</Link>,
            {' '}notamment l'absence de droit de rétractation pour les denrées périssables et préparées à la demande.
          </span>
        </label>
        )}

        {erreurPaiement && (
          <p className="text-xs" style={{ color: 'var(--f-danger)' }}>{erreurPaiement}</p>
        )}
        {!utilisateur && (
          <p className="text-xs" style={{ color: 'var(--f-text)' }}>
            Vous devez être <button onClick={() => navigate('/connexion', { state: { retour: '/panier' } })} style={{ color: 'var(--f-accent)', textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer' }}>connecté</button> pour passer commande.
          </p>
        )}
      </div>
    </div>
  )
}

export default Panier
