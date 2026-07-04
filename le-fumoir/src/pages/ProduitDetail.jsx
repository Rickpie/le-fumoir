import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { usePanier } from '../context/PanierContext'
import SEO from '../components/SEO'


function ProduitDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { ajouterAuPanier } = usePanier()

  const [produit, setProduit] = useState(null)
  const [epices, setEpices] = useState([])
  const [inserts, setInserts] = useState([])
  const [chargement, setChargement] = useState(true)
  const [supplementArtisan, setSupplementArtisan] = useState(0)

  const [epicesSlots, setEpicesSlots] = useState([''])
  const [insertsChoisis, setInsertsChoisis] = useState([])
  const [quantite, setQuantite] = useState(1)
  const [ajoute, setAjoute] = useState(false)
  const [showModalMode, setShowModalMode] = useState(false)

  useEffect(() => {
    chargerProduit()
  }, [id])

  async function chargerProduit() {
    const [
      { data: p },
      { data: pe },
      { data: pi },
      { data: cfgArtisan },
    ] = await Promise.all([
      supabase.from('produits')
        .select('*, categories(nom, delai_preparation, est_viande), morceaux(temps_prep_min)')
        .eq('id', id).single(),
      supabase.from('produit_epices')
        .select('epice_id, epices:epice_id (id, nom, prix_supplement, visible)')
        .eq('produit_id', id),
      supabase.from('produit_inserts')
        .select('insert_id, inserts:insert_id (id, nom, prix_supplement, visible)')
        .eq('produit_id', id),
      supabase.from('config_calculateur').select('valeur').eq('cle', 'supplement_artisan').single(),
    ])

    setProduit(p)
    setEpices((pe || []).map(x => x.epices).filter(e => e?.visible))
    setInserts((pi || []).map(x => x.inserts).filter(i => i?.visible))
    setSupplementArtisan(parseFloat(cfgArtisan?.valeur || 0))
    setChargement(false)
  }

  function changerEpiceSlot(index, epiceId) {
    setEpicesSlots(prev => prev.map((s, i) => i === index ? epiceId : s))
  }

  function ajouterSlotEpice() {
    setEpicesSlots(prev => [...prev, ''])
  }

  function retirerSlotEpice(index) {
    setEpicesSlots(prev => {
      if (prev.length === 1) return ['']
      return prev.filter((_, i) => i !== index)
    })
  }

  function toggleInsert(insert) {
    setInsertsChoisis(prev =>
      prev.find(i => i.id === insert.id) ? prev.filter(i => i.id !== insert.id) : [...prev, insert]
    )
  }

  const epicesSelectionnees = epicesSlots.filter(s => s !== '')
  const nbEpices = epicesSelectionnees.length
  const supplementEpices = Math.max(0, nbEpices - 1) * 0.20
  const supplementInserts = insertsChoisis.reduce((sum, x) => sum + (parseFloat(x.prix_supplement) || 0), 0)

  const prixBase = produit ? parseFloat(produit.prix) : 0
  const prixUnitaire = prixBase + supplementEpices + supplementInserts
  const prixTotal = prixUnitaire * quantite

  const delai = produit?.categories?.delai_preparation
  const estViande = produit?.categories?.est_viande

  function handleAjouterPanier() {
    if (!estViande) {
      confirmerMode(null)
    } else {
      setShowModalMode(true)
    }
  }

  function confirmerMode(mode) {
    const epicesChoisies = epicesSelectionnees
      .map(eid => epices.find(e => e.id === eid))
      .filter(Boolean)
    const prixFinal = mode === 'artisan' ? (prixUnitaire + supplementArtisan) : prixUnitaire

    ajouterAuPanier({
      id: `${produit.id}_${Date.now()}`,
      produit_id: produit.id,
      nom: produit.nom,
      photo_url: produit.photo_url,
      prix_unitaire: prixFinal,
      quantite,
      mode_realisation: mode,
      epices: epicesChoisies,
      inserts: insertsChoisis,
    })
    setAjoute(true)
    setShowModalMode(false)
    setTimeout(() => navigate('/panier'), 800)
  }

  if (chargement) return (
    <div className="flex items-center justify-center h-40">
      <p style={{ color: '#FFFFFF' }}>Chargement...</p>
    </div>
  )

  if (!produit) return (
    <div className="text-center py-16" style={{ color: '#FFFFFF' }}>
      <p className="text-sm">Produit introuvable.</p>
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto">
      <SEO
        titre={`${produit.nom} — PC Le Fumoir`}
        description={produit.description ? produit.description.replace(/<[^>]*>/g, '').slice(0, 155) : `Découvrez ${produit.nom}, charcuterie artisanale fumée disponible sur commande chez PC Le Fumoir.`}
        url={`/produit/${produit.id}`}
        image={produit.photo_url || undefined}
      />
      <button onClick={() => navigate('/boutique')}
        className="text-sm mb-6 flex items-center gap-1"
        style={{ color: '#FFFFFF' }}>
        ← Retour à la boutique
      </button>

      <div className="rounded-2xl border p-6 sm:p-8" style={{ background: '#2C2518', borderColor: '#4A3820' }}>
        {produit.photo_url && (
          <img src={produit.photo_url} alt={produit.nom}
            className="w-full h-56 object-cover rounded-xl mb-6" />
        )}

        {produit.categories?.nom && (
          <span className="inline-block text-xs mb-3 px-2 py-0.5 rounded-full font-medium"
            style={{ background: 'rgba(240,180,41,0.15)', color: '#F0B429', border: '1px solid rgba(240,180,41,0.3)' }}>
            {produit.categories.nom}
          </span>
        )}

        <h1 className="text-2xl font-medium mb-2" style={{ color: '#EDD98A' }}>{produit.nom}</h1>
        {produit.description && (
          <p className="text-sm mb-3" style={{ color: '#FFFFFF' }}>{produit.description}</p>
        )}
        {estViande && (
          <div className="flex items-start gap-2 mb-6 p-3 rounded-lg" style={{ background: 'rgba(240,180,41,0.08)', border: '1px solid rgba(240,180,41,0.2)' }}>
            <span style={{ fontSize: '1rem', lineHeight: '1.4' }}>⚖️</span>
            <p className="text-xs" style={{ color: '#EDD98A', lineHeight: '1.5' }}>
              Sur 1 kg de viande achetée, comptez une perte d'environ 30 à 35% du poids après séchage.
              Si vous optez pour la version <strong>à faire sécher vous-même</strong>, vous recevrez la pièce brute (poids plein).
            </p>
          </div>
        )}

        <div className="border-t mb-6" style={{ borderColor: '#4A3820' }} />

        {/* Épices */}
        {epices.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium" style={{ color: '#EDD98A' }}>Épices</label>
              <span className="text-xs" style={{ color: '#FFFFFF' }}>
                1ère gratuite · +0,20€ par épice supplémentaire
              </span>
            </div>

            <div className="flex flex-col gap-2">
              {epicesSlots.map((slotId, index) => {
                const nbRempliesAvant = epicesSlots.slice(0, index).filter(s => s !== '').length
                const estGratuit = nbRempliesAvant === 0
                return (
                  <div key={index} className="flex items-center gap-2">
                    <select
                      value={slotId}
                      onChange={e => changerEpiceSlot(index, e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg border text-sm outline-none"
                      style={{ background: '#1E1912', borderColor: '#4A3820', color: slotId ? '#EDD98A' : '#FFFFFF' }}
                    >
                      <option value="">— Choisir une épice —</option>
                      {epices.map(ep => (
                        <option key={ep.id} value={ep.id}>{ep.nom}</option>
                      ))}
                    </select>

                    <span className="text-xs w-16 text-right shrink-0"
                      style={{ color: estGratuit ? '#6B8E4E' : '#F0B429' }}>
                      {estGratuit ? 'Gratuit' : '+0,20 €'}
                    </span>

                    <button onClick={() => retirerSlotEpice(index)}
                      className="w-7 h-7 rounded-md flex items-center justify-center text-sm shrink-0"
                      style={{ background: '#1E1912', color: '#FFFFFF', border: '1px solid #4A3820' }}>
                      ✕
                    </button>
                  </div>
                )
              })}
            </div>

            <button onClick={ajouterSlotEpice}
              className="mt-2 flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg font-medium"
              style={{ background: '#1E1912', color: '#F0B429', border: '1px solid rgba(240,180,41,0.3)' }}>
              + Ajouter une épice (+0,20€)
            </button>
          </div>
        )}

        {/* Inserts */}
        {inserts.length > 0 && (
          <div className="mb-6">
            <label className="block text-sm font-medium mb-2" style={{ color: '#EDD98A' }}>Inserts (optionnel)</label>
            <div className="flex flex-wrap gap-2">
              {inserts.map(ins => (
                <button key={ins.id} onClick={() => toggleInsert(ins)}
                  className="text-xs px-3 py-1.5 rounded-full font-medium"
                  style={insertsChoisis.find(i => i.id === ins.id)
                    ? { background: '#F0B429', color: '#1E1912' }
                    : { background: '#1E1912', color: '#FFFFFF', border: '1px solid #4A3820' }}>
                  {ins.nom} (+{ins.prix_supplement}€)
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quantité */}
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2" style={{ color: '#EDD98A' }}>Quantité</label>
          <div className="flex items-center gap-3">
            <button onClick={() => setQuantite(q => Math.max(1, q - 1))}
              className="w-8 h-8 rounded-lg font-medium"
              style={{ background: '#1E1912', color: '#EDD98A', border: '1px solid #4A3820' }}>−</button>
            <span className="text-sm font-medium" style={{ color: '#EDD98A' }}>{quantite}</span>
            <button onClick={() => setQuantite(q => q + 1)}
              className="w-8 h-8 rounded-lg font-medium"
              style={{ background: '#1E1912', color: '#EDD98A', border: '1px solid #4A3820' }}>+</button>
          </div>
        </div>

        <div className="border-t mb-4" style={{ borderColor: '#4A3820' }} />

        {/* Détail prix */}
        {(supplementEpices > 0 || supplementInserts > 0) && (
          <div className="mb-4 flex flex-col gap-1">
            <div className="flex justify-between text-xs" style={{ color: '#FFFFFF' }}>
              <span>Prix de base</span>
              <span>{prixBase.toFixed(2)} €</span>
            </div>
            {nbEpices > 1 && (
              <div className="flex justify-between text-xs" style={{ color: '#FFFFFF' }}>
                <span>{nbEpices - 1} épice{nbEpices > 2 ? 's' : ''} supplémentaire{nbEpices > 2 ? 's' : ''}</span>
                <span>+{supplementEpices.toFixed(2)} €</span>
              </div>
            )}
            {supplementInserts > 0 && (
              <div className="flex justify-between text-xs" style={{ color: '#FFFFFF' }}>
                <span>Inserts</span>
                <span>+{supplementInserts.toFixed(2)} €</span>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between p-4 rounded-xl" style={{ background: '#1E1912', border: '1px solid #4A3820' }}>
          <div>
            <p className="text-xs mb-0.5" style={{ color: '#FFFFFF' }}>
              {quantite > 1 ? `${quantite} × ${prixUnitaire.toFixed(2)} €` : estViande ? 'À partir de' : 'Total'}
            </p>
            <span className="text-lg font-semibold" style={{ color: '#F0B429' }}>{prixTotal.toFixed(2)} €</span>
          </div>
          <button onClick={handleAjouterPanier}
            className="px-4 py-2 rounded-lg text-sm font-semibold"
            style={{ background: ajoute ? '#6B8E4E' : '#F0B429', color: '#1E1912' }}>
            {ajoute ? '✓ Ajouté au panier' : 'Ajouter au panier'}
          </button>
        </div>
      </div>

      {/* Modal mode de réalisation */}
      {showModalMode && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.8)' }}
          onClick={() => setShowModalMode(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl p-5 flex flex-col gap-3"
            style={{ background: '#2C2518', border: '1px solid #4A3820' }}
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold" style={{ color: '#EDD98A' }}>
              Comment souhaitez-vous le recevoir ?
            </h3>

            {/* Option soi-même */}
            <button
              onClick={() => confirmerMode('soi-meme')}
              className="w-full text-left p-4 rounded-xl border transition-colors hover:border-yellow-500/60"
              style={{ background: '#1E1912', borderColor: '#4A3820' }}
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <span className="text-sm font-semibold" style={{ color: '#EDD98A' }}>À sécher soi-même</span>
                <span className="text-base font-bold shrink-0" style={{ color: '#F0B429' }}>
                  {prixTotal.toFixed(2)} €
                </span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: '#FFFFFF' }}>
                Pièce assaisonnée brute, à affiner dans votre réfrigérateur.
                Aucun équipement spécifique — un simple frigo suffit.
              </p>
              <p className="text-xs mt-1.5" style={{ color: '#6B8E4E' }}>
                Un guide de séchage vous sera envoyé par email.
              </p>
            </button>

            {/* Option artisan */}
            <button
              onClick={() => confirmerMode('artisan')}
              className="w-full text-left p-4 rounded-xl border transition-colors hover:border-yellow-500/60"
              style={{ background: '#1E1912', borderColor: '#4A3820' }}
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <span className="text-sm font-semibold" style={{ color: '#EDD98A' }}>Réalisé par l'artisan</span>
                <div className="text-right shrink-0">
                  <div className="text-base font-bold" style={{ color: '#F0B429' }}>
                    {((prixUnitaire + supplementArtisan) * quantite).toFixed(2)} €
                  </div>
                  {supplementArtisan > 0 && (
                    <div className="text-xs" style={{ color: '#F0B429', opacity: 0.7 }}>
                      +{supplementArtisan.toFixed(2)} € / pièce
                    </div>
                  )}
                </div>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: '#FFFFFF' }}>
                Pièce séchée et prête à déguster à réception.
                {delai && ` Délai de préparation : ${delai}.`}
              </p>
            </button>

            <button
              onClick={() => setShowModalMode(false)}
              className="text-sm text-center py-1"
              style={{ color: '#7A6A50' }}
            >
              Annuler
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default ProduitDetail
