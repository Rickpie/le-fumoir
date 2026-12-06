import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Pencil, Scale, X, Plus, Minus, Check, ShoppingCart, ChevronLeft, ChevronRight } from 'lucide-react'
import { supabase } from '../supabase'
import { EXPLICATION_REMISE } from '../utils/remise'
import InfoBulle from '../components/ui/InfoBulle'
import { usePoidsIndicatifs, formaterPoids } from '../utils/poids'
import { usePanier } from '../context/PanierContext'
import { useAuth } from '../context/AuthContext'
import SEO from '../components/SEO'
import Button from '../components/ui/Button'
import { imageProduit } from '../utils/illustration'
import { TEXTE_CONSERVATION_DEFAUT } from '../utils/conservation'
import { euros } from '../utils/montant'

const QUANTITE_MAX = 50 // même limite que le panier et le serveur de paiement

function Carousel({ photos }) {
  const [idx, setIdx] = useState(0)
  if (!photos.length) return null

  const photo = photos[idx]

  if (photos.length === 1) return (
    <div style={{ marginBottom: 24 }}>
      <img src={photo.url} alt={photo.legende || ''} className="w-full h-56 object-cover rounded-xl" style={{ display: 'block' }} />
      {photo.legende && <p style={{ fontSize: '.75rem', color: 'var(--f-muted)', textAlign: 'center', marginTop: 8, fontStyle: 'italic' }}>{photo.legende}</p>}
    </div>
  )

  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ position: 'relative', overflow: 'hidden', borderRadius: '0.75rem' }}>
        <AnimatePresence mode="wait">
          <motion.img
            key={idx}
            src={photo.url}
            alt={photo.legende || ''}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="w-full h-56 object-cover"
            style={{ display: 'block' }}
          />
        </AnimatePresence>
        <button onClick={() => setIdx(i => (i - 1 + photos.length) % photos.length)} aria-label="Photo précédente"
          className="flex items-center justify-center"
          style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.55)', border: 'none', borderRadius: 8, color: '#fff', width: 34, height: 34, cursor: 'pointer' }}>
          <ChevronLeft size={18} strokeWidth={2.5} />
        </button>
        <button onClick={() => setIdx(i => (i + 1) % photos.length)} aria-label="Photo suivante"
          className="flex items-center justify-center"
          style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.55)', border: 'none', borderRadius: 8, color: '#fff', width: 34, height: 34, cursor: 'pointer' }}>
          <ChevronRight size={18} strokeWidth={2.5} />
        </button>
        <div style={{ position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 5 }}>
          {photos.map((_, i) => (
            <button key={i} onClick={() => setIdx(i)} aria-label={`Photo ${i + 1}`} style={{ width: i === idx ? 18 : 6, height: 6, borderRadius: 3, background: i === idx ? '#fff' : 'rgba(255,255,255,0.4)', border: 'none', cursor: 'pointer', transition: 'width 0.2s', padding: 0 }} />
          ))}
        </div>
      </div>
      {photo.legende && (
        <p style={{ fontSize: '.75rem', color: 'var(--f-muted)', textAlign: 'center', marginTop: 8, fontStyle: 'italic' }}>{photo.legende}</p>
      )}
    </div>
  )
}

function ProduitDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { ajouterAuPanier } = usePanier()
  const { profil } = useAuth()
  const estAdmin = profil?.role === 'admin'

  const [produit, setProduit] = useState(null)
  const [epices, setEpices] = useState([])
  const [inserts, setInserts] = useState([])
  const [chargement, setChargement] = useState(true)
  const [photosSupp, setPhotosSupp] = useState([])

  const [epicesSlots, setEpicesSlots] = useState([''])
  const [insertsChoisis, setInsertsChoisis] = useState([])
  const [quantite, setQuantite] = useState(1)
  const [ajoute, setAjoute] = useState(false)
  const [formats, setFormats] = useState([])
  const [formatId, setFormatId] = useState(null)

  async function chargerProduit() {
    const [{ data: p }, { data: pe }, { data: pi }, { data: ph }, { data: fo }] = await Promise.all([
      supabase.from('produits')
        .select('*, categories(nom, est_viande, illustration_url, accompagnement), modele_conservation:conservation_modele_id(texte)')
        .eq('id', id).single(),
      supabase.from('produit_epices')
        .select('epice_id, epices:epice_id (id, nom, prix_supplement, visible)')
        .eq('produit_id', id),
      supabase.from('produit_inserts')
        .select('insert_id, inserts:insert_id (id, nom, prix_supplement, visible)')
        .eq('produit_id', id),
      supabase.from('produit_photos').select('photo_url, legende, ordre').eq('produit_id', id).order('ordre'),
      supabase.from('produit_formats').select('id, nom, prix, quantite').eq('produit_id', id),
    ])

    setProduit(p)
    // Contenances (ex : 250 ml / 1 L) : de la plus petite à la plus grande ; la plus petite est choisie par défaut
    const listeFormats = (fo || []).slice().sort((a, b) => (parseFloat(a.quantite) - parseFloat(b.quantite)) || (a.prix - b.prix))
    setFormats(listeFormats)
    setFormatId(listeFormats[0]?.id || null)
    setPhotosSupp((ph || []).map(x => ({ url: x.photo_url, legende: x.legende || '' })))
    setEpices((pe || []).map(x => x.epices).filter(e => e?.visible))
    setInserts((pi || []).map(x => x.inserts).filter(i => i?.visible))
    setChargement(false)
  }

  useEffect(() => {
    chargerProduit()
    // rechargé seulement quand on change de produit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  // Poids indicatif (depuis les relevés d'achat de la bibliothèque)
  const poidsIndicatifs = usePoidsIndicatifs()

  // Prix dégressif : affiché comme argument sous le bouton
  const [remiseParPiece, setRemiseParPiece] = useState(0)
  // Produit fumé d'avance (huile, sel…) : hors prix dégressif
  const [fumeAvance, setFumeAvance] = useState(false)
  useEffect(() => {
    supabase.rpc('produit_fume_avance', { p_id: id }).then(({ data }) => setFumeAvance(!!data))
  }, [id])
  // Accompagnement (huile, sel… fumés avec une commande) : hors prix dégressif, ne se commande pas seul
  const accompagnement = !!produit?.categories?.accompagnement
  const horsRemise = fumeAvance || accompagnement
  useEffect(() => {
    supabase.from('config_calculateur').select('valeur').eq('cle', 'remise_piece_supplementaire').maybeSingle()
      .then(({ data }) => setRemiseParPiece(parseFloat(data?.valeur) || 0))
  }, [])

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

  // Une même épice choisie deux fois ne compte qu'une fois (comme au paiement)
  const epicesSelectionnees = [...new Set(epicesSlots.filter(s => s !== ''))]
  const nbEpices = epicesSelectionnees.length
  const supplementEpices = Math.max(0, nbEpices - 1) * 0.20
  const supplementInserts = insertsChoisis.reduce((sum, x) => sum + (parseFloat(x.prix_supplement) || 0), 0)

  const format = formats.find(f => f.id === formatId) || null
  const prixBase = format ? parseFloat(format.prix) : produit ? parseFloat(produit.prix) : 0
  const prixUnitaire = prixBase + supplementEpices + supplementInserts
  const prixTotal = prixUnitaire * quantite

  const estViande = produit?.categories?.est_viande
  const poidsTexte = formaterPoids(poidsIndicatifs[id])

  function handleAjouterPanier() {
    const epicesChoisies = epicesSelectionnees
      .map(eid => epices.find(e => e.id === eid))
      .filter(Boolean)
    ajouterAuPanier({
      id: `${produit.id}_${Date.now()}`,
      produit_id: produit.id,
      nom: format ? `${produit.nom} — ${format.nom}` : produit.nom,
      format_id: format?.id || null,
      hors_remise: horsRemise, // fumé d'avance / accompagnement : ne compte pas dans le prix dégressif (le serveur revérifie)
      accompagnement, // ne peut pas être commandé seul
      photo_url: produit.photo_url || imageProduit(produit).src,
      prix_unitaire: prixUnitaire,
      quantite,
      epices: epicesChoisies,
      inserts: insertsChoisis,
    })
    setAjoute(true)
    setTimeout(() => navigate('/panier'), 800)
  }

  if (chargement) return (
    <div className="flex items-center justify-center h-40">
      <p style={{ color: 'var(--f-text)' }}>Chargement…</p>
    </div>
  )

  if (!produit) return (
    <div className="text-center py-16" style={{ color: 'var(--f-text)' }}>
      <p className="text-sm">Produit introuvable.</p>
    </div>
  )

  return (
    <motion.div
      className="max-w-2xl mx-auto"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
    >
      <SEO
        titre={`${produit.nom} — PC Le Fumoir`}
        description={produit.description ? produit.description.replace(/<[^>]*>/g, '').slice(0, 155) : `Découvrez ${produit.nom}, charcuterie artisanale fumée disponible sur commande chez PC Le Fumoir.`}
        url={`/produit/${produit.id}`}
        image={produit.photo_url || undefined}
      />
      <div className="flex items-center justify-between mb-6">
        <button onClick={() => navigate('/boutique')}
          className="text-sm flex items-center gap-1.5"
          style={{ color: 'var(--f-text)' }}>
          <ArrowLeft size={15} strokeWidth={2} />
          Retour à la boutique
        </button>
        {estAdmin && (
          <Button variant="secondary" size="sm" icon={<Pencil size={13} strokeWidth={2} />}
            onClick={() => navigate(`/admin/referentiel?edit=${produit.id}`)}
            style={{ background: 'color-mix(in srgb, var(--f-accent) 20%, transparent)', color: 'var(--f-accent)', border: '1px solid color-mix(in srgb, var(--f-accent) 40%, transparent)' }}>
            Modifier
          </Button>
        )}
      </div>

      <div className="rounded-2xl border p-6 sm:p-8" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
        <Carousel photos={produit.photo_url || photosSupp.length > 0
          ? [
            ...(produit.photo_url ? [{ url: produit.photo_url, legende: produit.photo_legende || '' }] : []),
            ...photosSupp
          ]
          : [{ url: imageProduit(produit).src, legende: 'Illustration : la photo du produit arrive bientôt' }]} />

        {produit.categories?.nom && (
          <span className="inline-block text-xs mb-3 px-2 py-0.5 rounded-full font-medium"
            style={{ background: 'color-mix(in srgb, var(--f-accent) 15%, transparent)', color: 'var(--f-accent)', border: '1px solid color-mix(in srgb, var(--f-accent) 30%, transparent)' }}>
            {produit.categories.nom}
          </span>
        )}

        <h1 className="text-2xl font-medium mb-2" style={{ color: 'var(--f-heading)' }}>{produit.nom}</h1>
        {poidsTexte && !formats.length && (
          <p className="text-xs mb-3 flex items-center gap-1.5" style={{ color: 'var(--f-muted)' }}>
            <Scale size={13} strokeWidth={2} />
            <span>
              Pièce de <strong style={{ color: 'var(--f-text)' }}>{poidsTexte}</strong> avant séchage
              {' '}<InfoBulle taille={12} texte="Je n'achète pas chez un grossiste : le poids varie d'une pièce à l'autre. Le prix est calculé sur le poids moyen de mes achats." />
            </span>
          </p>
        )}
        {produit.description && (
          <p className="text-sm mb-3" style={{ color: 'var(--f-text)' }}>{produit.description}</p>
        )}
        {/* Informations obligatoires pour la vente de denrées alimentaires (règlement INCO) */}
        <dl className="text-xs mb-4 grid gap-1.5 p-3 rounded-lg" style={{ background: 'var(--f-bg-subtle)', border: '1px solid var(--f-border)' }}>
          <div className="flex gap-2">
            <dt className="font-semibold shrink-0" style={{ color: 'var(--f-heading)' }}>Allergènes :</dt>
            <dd style={{ color: 'var(--f-text)' }}>{produit.allergenes || 'Liste détaillée sur demande via la page contact.'}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-semibold shrink-0" style={{ color: 'var(--f-heading)' }}>Conservation :</dt>
            {/* Modèle de conservation choisi dans la fiche (Catalogue → Conservation), sinon le texte par défaut */}
            <dd style={{ color: 'var(--f-text)' }}>{produit.modele_conservation?.texte || TEXTE_CONSERVATION_DEFAUT}</dd>
          </div>
          {epices.length > 0 && <p style={{ color: 'var(--f-muted)' }}>Les épices choisies peuvent contenir des allergènes (moutarde, céleri, sésame…).</p>}
        </dl>
        {accompagnement && (
          <div className="flex items-start gap-2 mb-6 p-3 rounded-lg" style={{ background: 'color-mix(in srgb, var(--f-accent) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--f-accent) 20%, transparent)' }}>
            <span>🔥</span>
            <p className="text-xs" style={{ color: 'var(--f-heading)', lineHeight: '1.5' }}>
              Fumé en même temps que vos pièces de viande ou de poisson : à ajouter à une commande qui en contient au moins une.
            </p>
          </div>
        )}
        {estViande && (
          <div className="flex items-start gap-2 mb-6 p-3 rounded-lg" style={{ background: 'color-mix(in srgb, var(--f-accent) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--f-accent) 20%, transparent)' }}>
            <Scale size={16} strokeWidth={2} className="shrink-0 mt-0.5" style={{ color: 'var(--f-accent)' }} />
            <div>
              <p className="text-xs" style={{ color: 'var(--f-heading)', lineHeight: '1.5' }}>
                Vous recevrez la pièce assaisonnée, prête à affiner dans votre réfrigérateur.
                Comptez une perte d'environ 30 à 35 % du poids après séchage.
              </p>
              <p className="text-xs mt-1.5" style={{ color: 'var(--f-success)' }}>
                Un guide de séchage vous sera envoyé par email.
              </p>
            </div>
          </div>
        )}

        <div className="border-t mb-6" style={{ borderColor: 'var(--f-border)' }} />

        {/* Contenance (formats) */}
        {formats.length > 0 && (
          <div className="mb-6">
            <p className="text-sm font-medium block mb-2" style={{ color: 'var(--f-heading)' }}>Contenance</p>
            <div className="flex flex-wrap gap-2">
              {formats.map(f => (
                <button key={f.id} type="button" onClick={() => setFormatId(f.id)}
                  className="px-4 py-2 rounded-lg border text-sm font-medium transition-colors"
                  style={f.id === formatId
                    ? { background: 'color-mix(in srgb, var(--f-accent) 18%, transparent)', borderColor: 'var(--f-accent)', color: 'var(--f-heading)' }
                    : { background: 'var(--f-bg)', borderColor: 'var(--f-border)', color: 'var(--f-text)' }}>
                  {f.nom} <span style={{ color: 'var(--f-accent)' }}>· {euros(f.prix)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Épices */}
        {epices.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium" style={{ color: 'var(--f-heading)' }}>Épices</p>
              <span className="text-xs" style={{ color: 'var(--f-text)' }}>
                1re gratuite · +0,20 € par épice supplémentaire
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <AnimatePresence initial={false}>
                {epicesSlots.map((slotId, index) => {
                  const nbRempliesAvant = epicesSlots.slice(0, index).filter(s => s !== '').length
                  const estGratuit = nbRempliesAvant === 0
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="flex items-center gap-2"
                    >
                      <select
                        value={slotId}
                        onChange={e => changerEpiceSlot(index, e.target.value)}
                        className="flex-1 px-3 py-2 rounded-lg border text-sm outline-none"
                        style={{ background: 'var(--f-bg)', borderColor: 'var(--f-border)', color: 'var(--f-text)' }}
                      >
                        <option value="">— Choisir une épice —</option>
                        {/* Une épice déjà choisie dans une autre liste n'est plus proposée */}
                        {epices.filter(ep => ep.id === slotId || !epicesSlots.includes(ep.id)).map(ep => (
                          <option key={ep.id} value={ep.id}>{ep.nom}</option>
                        ))}
                      </select>

                      <span className="text-xs w-16 text-right shrink-0"
                        style={{ color: estGratuit ? 'var(--f-success)' : 'var(--f-accent)' }}>
                        {estGratuit ? 'Gratuit' : '+0,20 €'}
                      </span>

                      <button onClick={() => retirerSlotEpice(index)}
                        className="w-7 h-7 rounded-md flex items-center justify-center shrink-0"
                        style={{ background: 'var(--f-bg)', color: 'var(--f-text)', border: '1px solid var(--f-border)' }}>
                        <X size={13} strokeWidth={2} />
                      </button>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>

            <button onClick={ajouterSlotEpice}
              disabled={epicesSlots.some(s => s === '')}
              className="mt-2 flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg font-medium"
              style={{
                background: 'var(--f-bg)',
                color: epicesSlots.some(s => s === '') ? 'var(--f-muted)' : 'var(--f-accent)',
                border: '1px solid color-mix(in srgb, var(--f-accent) 30%, transparent)',
                cursor: epicesSlots.some(s => s === '') ? 'not-allowed' : 'pointer',
                opacity: epicesSlots.some(s => s === '') ? 0.5 : 1,
              }}>
              <Plus size={13} strokeWidth={2} />
              Ajouter une épice (+0,20 €)
            </button>
          </div>
        )}

        {/* Inserts */}
        {inserts.length > 0 && (
          <div className="mb-6">
            <p className="block text-sm font-medium mb-2" style={{ color: 'var(--f-heading)' }}>Inserts (optionnel)</p>
            <div className="flex flex-wrap gap-2">
              {inserts.map(ins => {
                const actif = !!insertsChoisis.find(i => i.id === ins.id)
                return (
                  <motion.button key={ins.id} onClick={() => toggleInsert(ins)}
                    whileTap={{ scale: 0.95 }}
                    className="text-xs px-3 py-1.5 rounded-full font-medium flex items-center gap-1.5"
                    style={actif
                      ? { background: 'var(--f-accent)', color: 'var(--f-on-accent)' }
                      : { background: 'var(--f-bg)', color: 'var(--f-text)', border: '1px solid var(--f-border)' }}>
                    {actif && <Check size={12} strokeWidth={2.5} />}
                    {ins.nom} (+{euros(ins.prix_supplement)})
                  </motion.button>
                )
              })}
            </div>
          </div>
        )}

        {/* Quantité */}
        <div className="mb-6">
          <p className="block text-sm font-medium mb-2" style={{ color: 'var(--f-heading)' }}>Quantité</p>
          <div className="flex items-center gap-3">
            <button onClick={() => setQuantite(q => Math.max(1, q - 1))} aria-label="Retirer un"
              className="w-8 h-8 rounded-lg font-medium flex items-center justify-center"
              style={{ background: 'var(--f-bg)', color: 'var(--f-heading)', border: '1px solid var(--f-border)' }}>
              <Minus size={14} strokeWidth={2.5} />
            </button>
            <span className="text-sm font-medium" style={{ color: 'var(--f-heading)' }}>{quantite}</span>
            <button onClick={() => setQuantite(q => Math.min(QUANTITE_MAX, q + 1))} aria-label="Ajouter un"
              className="w-8 h-8 rounded-lg font-medium flex items-center justify-center"
              style={{ background: 'var(--f-bg)', color: 'var(--f-heading)', border: '1px solid var(--f-border)' }}>
              <Plus size={14} strokeWidth={2.5} />
            </button>
          </div>
        </div>

        <div className="border-t mb-4" style={{ borderColor: 'var(--f-border)' }} />

        {/* Détail prix */}
        {(supplementEpices > 0 || supplementInserts > 0) && (
          <div className="mb-4 flex flex-col gap-1">
            <div className="flex justify-between text-xs" style={{ color: 'var(--f-text)' }}>
              <span>Prix de base</span>
              <span>{euros(prixBase)}</span>
            </div>
            {nbEpices > 1 && (
              <div className="flex justify-between text-xs" style={{ color: 'var(--f-text)' }}>
                <span>{nbEpices - 1} épice{nbEpices > 2 ? 's' : ''} supplémentaire{nbEpices > 2 ? 's' : ''}</span>
                <span>+{euros(supplementEpices)}</span>
              </div>
            )}
            {supplementInserts > 0 && (
              <div className="flex justify-between text-xs" style={{ color: 'var(--f-text)' }}>
                <span>Inserts</span>
                <span>+{euros(supplementInserts)}</span>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between p-4 rounded-xl" style={{ background: 'var(--f-bg)', border: '1px solid var(--f-border)' }}>
          <div>
            <p className="text-xs mb-0.5" style={{ color: 'var(--f-text)' }}>
              {quantite > 1 ? `${quantite} × ${euros(prixUnitaire)}` : 'Total'}
            </p>
            <span className="text-lg font-semibold" style={{ color: 'var(--f-accent)' }}>{euros(prixTotal)}</span>
          </div>
          <Button
            onClick={handleAjouterPanier}
            variant={ajoute ? 'secondary' : 'primary'}
            icon={ajoute ? <Check size={16} strokeWidth={2.5} /> : <ShoppingCart size={16} strokeWidth={2} />}
            style={ajoute ? { background: 'var(--f-success)', color: 'var(--f-on-accent)', border: 'none' } : {}}
          >
            {ajoute ? 'Ajouté au panier' : 'Ajouter au panier'}
          </Button>
        </div>
        {remiseParPiece > 0 && !horsRemise && (
          <p className="text-xs mt-3 text-center" style={{ color: 'var(--f-success)' }}>
            Prix dégressif : − {euros(remiseParPiece)} par pièce dès la 2<sup>e</sup> pièce de votre commande. <InfoBulle texte={EXPLICATION_REMISE} taille={12} />
          </p>
        )}
      </div>

    </motion.div>
  )
}

export default ProduitDetail
