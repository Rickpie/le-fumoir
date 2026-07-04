import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePanier } from '../context/PanierContext'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabase'

function InfoBulle({ texte }) {
  const [visible, setVisible] = useState(false)
  return (
    <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <button
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
        onFocus={() => setVisible(true)}
        onBlur={() => setVisible(false)}
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--f-muted)', fontSize: '0.7rem', padding: '0 3px', lineHeight: 1 }}
      >ⓘ</button>
      {visible && (
        <div style={{
          position: 'absolute', bottom: 'calc(100% + 8px)', left: '50%', transform: 'translateX(-50%)',
          background: 'var(--f-heading)', color: 'var(--f-card)',
          padding: '10px 13px', borderRadius: '10px',
          fontSize: '0.72rem', lineHeight: '1.5', width: '230px',
          zIndex: 20, textAlign: 'left', boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
        }}>
          {texte}
          <div style={{
            position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)',
            borderLeft: '6px solid transparent', borderRight: '6px solid transparent',
            borderTop: '6px solid var(--f-heading)',
          }} />
        </div>
      )}
    </span>
  )
}

function Panier() {
  const { items, retirerDuPanier, modifierQuantite, total } = usePanier()
  const { utilisateur } = useAuth()
  const navigate = useNavigate()
  const [chargementPaiement, setChargementPaiement] = useState(false)
  const [erreurPaiement, setErreurPaiement] = useState('')
  const [fraisCommande, setFraisCommande] = useState([])
  const [fraisPreparation, setFraisPreparation] = useState(0)
  const [modeRetrait, setModeRetrait] = useState('livraison')

  useEffect(() => {
    supabase.from('config_calculateur').select('label, valeur, unite').eq('type', 'commande').order('ordre')
      .then(({ data }) => setFraisCommande((data || []).filter(f => parseFloat(f.valeur) > 0)))
    supabase.from('config_calculateur').select('valeur').eq('type', 'tournee')
      .then(({ data }) => setFraisPreparation((data || []).reduce((s, c) => s + parseFloat(c.valeur || 0), 0)))
  }, [])

  const fraisActifs = modeRetrait === 'sur_place' ? [] : fraisCommande
  const totalFrais = fraisActifs.reduce((s, f) => s + parseFloat(f.valeur), 0)
  const totalAvecFrais = total + totalFrais + fraisPreparation

  async function passerCommande() {
    if (!utilisateur) {
      navigate('/connexion')
      return
    }

    setChargementPaiement(true)
    setErreurPaiement('')

    try {
      const { data, error } = await supabase.functions.invoke('creer-session-paiement', {
        body: {
          items: items.map(item => ({
            produit_id: item.produit_id,
            nom: item.nom,
            prix_unitaire: item.prix_unitaire,
            quantite: item.quantite,
            photo_url: item.photo_url || null,
            epices: item.epices || [],
            inserts: item.inserts || [],
          })),
          frais: [
            ...(fraisPreparation > 0 ? [{ label: 'Frais de préparation', valeur: fraisPreparation }] : []),
            ...fraisActifs.map(f => ({ label: f.label, valeur: parseFloat(f.valeur) })),
          ],
          modeRetrait,
          siteUrl: window.location.origin,
        },
      })

      if (error || !data?.url) {
        throw new Error(error?.message || 'Impossible de créer la session de paiement')
      }

      window.location.href = data.url
    } catch (err) {
      setErreurPaiement("Une erreur est survenue. Veuillez réessayer.")
      setChargementPaiement(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-16" style={{ color: 'var(--f-text)' }}>
        <p className="text-4xl mb-3">🛍️</p>
        <p className="text-sm mb-4">Votre panier est vide.</p>
        <button onClick={() => navigate('/boutique')}
          className="px-4 py-2 rounded-lg text-sm font-semibold"
          style={{ background: 'var(--f-accent)', color: '#FFFFFF' }}>
          Voir la boutique
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-medium mb-6" style={{ color: 'var(--f-heading)' }}>Votre panier</h1>

      <div className="flex flex-col gap-3 mb-6">
        {items.map(item => (
          <div key={item.id} className="rounded-xl border p-4 flex gap-4" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
            {item.photo_url && (
              <img src={item.photo_url} alt={item.nom} className="w-20 h-20 object-cover rounded-lg" />
            )}
            <div className="flex-1">
              <h3 className="font-medium text-sm" style={{ color: 'var(--f-heading)' }}>{item.nom}</h3>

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
                  className="w-7 h-7 rounded-lg font-medium text-sm" style={{ background: 'var(--f-bg)', color: 'var(--f-heading)', border: '1px solid var(--f-border)' }}>−</button>
                <span className="text-sm font-medium" style={{ color: 'var(--f-heading)' }}>{item.quantite}</span>
                <button onClick={() => modifierQuantite(item.id, item.quantite + 1)}
                  className="w-7 h-7 rounded-lg font-medium text-sm" style={{ background: 'var(--f-bg)', color: 'var(--f-heading)', border: '1px solid var(--f-border)' }}>+</button>
              </div>
            </div>

            <div className="flex flex-col items-end justify-between">
              <span className="text-sm font-semibold" style={{ color: 'var(--f-accent)' }}>
                {(item.prix_unitaire * item.quantite).toFixed(2)} €
              </span>
              <button onClick={() => retirerDuPanier(item.id)}
                className="text-xs px-2 py-1 rounded-md" style={{ background: 'rgba(176,58,46,0.15)', color: 'var(--f-danger)', border: '1px solid rgba(176,58,46,0.3)' }}>
                Retirer
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl p-4 mb-4 flex flex-col gap-3" style={{ background: 'var(--f-card)', border: '1px solid var(--f-border)' }}>
        {/* Toggle mode de retrait */}
        <div>
          <p className="text-xs font-medium mb-2" style={{ color: 'var(--f-heading)' }}>Mode de récupération</p>
          <div className="flex gap-2">
            <button
              onClick={() => setModeRetrait('livraison')}
              className="flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all"
              style={{
                background: modeRetrait === 'livraison' ? 'var(--f-accent)' : 'var(--f-bg)',
                color: modeRetrait === 'livraison' ? '#FFFFFF' : 'var(--f-text)',
                border: '1px solid var(--f-border)',
              }}>
              📦 Livraison
            </button>
            <button
              onClick={() => setModeRetrait('sur_place')}
              className="flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all"
              style={{
                background: modeRetrait === 'sur_place' ? 'var(--f-accent)' : 'var(--f-bg)',
                color: modeRetrait === 'sur_place' ? '#FFFFFF' : 'var(--f-text)',
                border: '1px solid var(--f-border)',
              }}>
              🏪 Récupérer sur place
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
          <span>{total.toFixed(2)} €</span>
        </div>

        {/* Frais de préparation (tournée) — fixes par commande */}
        {fraisPreparation > 0 && (
          <div className="flex justify-between text-sm" style={{ color: 'var(--f-text)' }}>
            <span className="flex items-center gap-1">
              Frais de préparation
              <InfoBulle texte="Frais fixes par commande — ils couvrent la mise en route du fumoir, la sciure et la préparation. Ce montant est le même quelle que soit la quantité commandée : plus vous commandez en une fois, moins il pèse sur chaque pièce." />
            </span>
            <span>{fraisPreparation.toFixed(2)} €</span>
          </div>
        )}

        {/* Frais à la commande (livraison etc.) */}
        {fraisActifs.map((f, i) => (
          <div key={i} className="flex justify-between text-sm" style={{ color: 'var(--f-text)' }}>
            <span className="flex items-center gap-1">
              {f.label}
            </span>
            <span>{parseFloat(f.valeur).toFixed(2)} €</span>
          </div>
        ))}

        {/* Séparateur + Total */}
        <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: 'var(--f-border)' }}>
          <span className="text-lg font-semibold" style={{ color: 'var(--f-heading)' }}>Total : {totalAvecFrais.toFixed(2)} €</span>
          <button
            onClick={passerCommande}
            disabled={chargementPaiement}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold transition-opacity"
            style={{ background: 'var(--f-accent)', color: '#FFFFFF', opacity: chargementPaiement ? 0.6 : 1 }}>
            {chargementPaiement ? 'Redirection...' : '💳 Passer la commande'}
          </button>
        </div>

        {erreurPaiement && (
          <p className="text-xs" style={{ color: 'var(--f-danger)' }}>{erreurPaiement}</p>
        )}
        {!utilisateur && (
          <p className="text-xs" style={{ color: 'var(--f-text)' }}>
            Vous devez être <button onClick={() => navigate('/connexion')} style={{ color: 'var(--f-accent)', textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer' }}>connecté</button> pour passer commande.
          </p>
        )}
      </div>
    </div>
  )
}

export default Panier
