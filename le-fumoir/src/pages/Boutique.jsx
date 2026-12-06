import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { useNavigate } from 'react-router-dom'
import { usePoidsIndicatifs, formaterPoids } from '../utils/poids'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, X, Flame, Scale, Pencil, Trash2, ShoppingBag } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import SEO from '../components/SEO'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import { useNotifications } from '../context/NotificationContext'
import { imageProduit } from '../utils/illustration'
import { euros } from '../utils/montant'

const gridVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
}
const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' } },
}

function Boutique() {
  const { confirmer, notifier } = useNotifications()
  const [produits, setProduits] = useState([])
  const [categories, setCategories] = useState([])
  const [recherche, setRecherche] = useState('')
  const [chargement, setChargement] = useState(true)
  const navigate = useNavigate()
  const poidsIndicatifs = usePoidsIndicatifs()
  const { profil } = useAuth()
  const estAdmin = profil?.role === 'admin'

  useEffect(() => {
    chargerDonnees()
  }, [])

  async function chargerDonnees() {
    const { data: cats } = await supabase
      .from('categories')
      .select('*')
      .order('ordre', { nullsFirst: false })

    const { data: prods } = await supabase
      .from('produits')
      .select('*, categories(nom, est_viande, illustration_url, accompagnement)')
      .eq('visible', true)

    const categoriesAvecProduits = (cats || []).filter(cat =>
      (prods || []).some(p => p.categorie_id === cat.id)
    )

    setCategories(categoriesAvecProduits)
    setProduits(prods || [])
    setChargement(false)
  }

  async function incrementerClics(produitId) {
    await supabase.rpc('incrementer_clics_produit', { produit_id: produitId })
  }

  async function supprimerProduit(e, produitId) {
    e.stopPropagation()
    if (!(await confirmer('Supprimer définitivement ce produit de la boutique ?', { danger: true }))) return
    const { error } = await supabase.from('produits').delete().eq('id', produitId)
    if (error) return notifier('Suppression impossible : ' + error.message, 'erreur')
    chargerDonnees()
  }

  function modifierProduit(e, produitId) {
    e.stopPropagation()
    navigate(`/admin/referentiel?edit=${produitId}`)
  }

  const terme = recherche.toLowerCase().trim()

  const sectionsVisibles = categories
    .map(cat => ({
      ...cat,
      produits: produits.filter(p => {
        if (p.categorie_id !== cat.id) return false
        if (!terme) return true
        return p.nom?.toLowerCase().includes(terme) || p.description?.toLowerCase().includes(terme)
      }),
    }))
    .filter(cat => cat.produits.length > 0)

  if (chargement) return (
    <div className="flex items-center justify-center h-40">
      <p style={{ color: 'var(--f-text)' }}>Chargement…</p>
    </div>
  )

  return (
    <div>
      <SEO
        titre="Boutique — Charcuterie artisanale fumée | PC Le Fumoir"
        description="Commandez vos viandes fumées et salées artisanales : jambons, magrets, saumons fumés, lard… Livraison ou remise en main propre."
        url="/boutique"
      />

      {/* Header */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-3">
          <h1 className="text-2xl font-medium" style={{ color: 'var(--f-heading)' }}>Boutique</h1>
          <div className="relative sm:ml-auto">
            <input
              type="text"
              placeholder="Rechercher un produit…"
              value={recherche}
              onChange={e => setRecherche(e.target.value)}
              className="w-full sm:w-64 px-3 py-2 pl-9 rounded-lg border text-sm outline-none"
              style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)', color: 'var(--f-heading)' }}
            />
            <Search size={15} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--f-muted)' }} />
            {recherche && (
              <button onClick={() => setRecherche('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--f-muted)' }}>
                <X size={15} strokeWidth={2} />
              </button>
            )}
          </div>
        </div>
        <div className="p-4 rounded-xl text-sm" style={{ background: 'var(--f-card)', color: 'var(--f-heading)', border: '1px solid var(--f-border)' }}>
          Tous nos produits sont entièrement faits à la main. Choisissez vous-même les épices et inserts qui accompagneront votre pièce — puis regardez-la s'affiner chez vous. <strong style={{ color: 'var(--f-accent)' }}>Un guide de séchage est inclus</strong>, un simple frigo suffit.
        </div>
      </div>

      {/* Aucun résultat */}
      {sectionsVisibles.length === 0 && (
        <div className="text-center py-16" style={{ color: 'var(--f-text)' }}>
          {terme ? (
            <>
              <Search size={40} strokeWidth={1.5} className="mx-auto mb-3" style={{ color: 'var(--f-muted)' }} />
              <p className="text-sm mb-3">Aucun produit ne correspond à votre recherche.</p>
              <button onClick={() => setRecherche('')}
                className="text-xs underline" style={{ color: 'var(--f-accent)' }}>
                Effacer la recherche
              </button>
            </>
          ) : (
            <>
              <Flame size={40} strokeWidth={1.5} className="mx-auto mb-3" style={{ color: 'var(--f-muted)' }} />
              <p className="text-sm">Aucun produit disponible pour le moment.</p>
            </>
          )}
        </div>
      )}

      {/* Sections par catégorie */}
      <div className="flex flex-col gap-10">
        {sectionsVisibles.map(cat => (
          <div key={cat.id}>
            {/* En-tête de section */}
            <div className="flex items-center gap-4 mb-5">
              <h2 className="text-base font-semibold whitespace-nowrap" style={{ color: 'var(--f-heading)' }}>
                {cat.nom}
              </h2>
              <div className="flex-1 h-px" style={{ background: 'var(--f-border)' }} />
            </div>

            {/* Grille */}
            <motion.div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.1 }}
              variants={gridVariants}
            >
              <AnimatePresence>
                {cat.produits.map(produit => (
                  <motion.div key={produit.id} variants={cardVariants} layout>
                    <Card
                      hover
                      onClick={() => { incrementerClics(produit.id); navigate(`/produit/${produit.id}`) }}
                      className="cursor-pointer flex flex-col h-full relative"
                      style={{ borderTop: '2px solid color-mix(in srgb, var(--f-accent) 50%, transparent)' }}
                    >
                      {/* Boutons admin */}
                      {estAdmin && (
                        <div className="absolute top-2 right-2 z-10 flex gap-1" onClick={e => e.stopPropagation()}>
                          <button onClick={e => modifierProduit(e, produit.id)}
                            className="p-1.5 rounded-md"
                            style={{ background: 'color-mix(in srgb, var(--f-accent) 90%, transparent)', color: 'var(--f-on-accent)' }}>
                            <Pencil size={13} strokeWidth={2} />
                          </button>
                          <button onClick={e => supprimerProduit(e, produit.id)}
                            className="p-1.5 rounded-md"
                            style={{ background: 'color-mix(in srgb, var(--f-danger) 90%, transparent)', color: 'var(--f-on-accent)' }}>
                            <Trash2 size={13} strokeWidth={2} />
                          </button>
                        </div>
                      )}

                      {/* Photo */}
                      <div className="relative overflow-hidden" style={{ height: '210px' }}>
                        <img src={imageProduit(produit).src} alt={produit.nom} loading="lazy"
                          className={`w-full h-full ${imageProduit(produit).estIllustration ? 'object-contain' : 'object-cover'}`}
                          style={imageProduit(produit).estIllustration ? { background: 'radial-gradient(circle at 50% 45%, #2E261C, #1A1612 75%)' } : undefined} />
                        <div className="absolute inset-0" style={{
                          background: 'linear-gradient(to bottom, transparent 30%, color-mix(in srgb, var(--f-card) 80%, transparent) 100%)'
                        }} />
                        {imageProduit(produit).estIllustration && <span className="absolute bottom-2 left-2 text-[10px] px-2 py-0.5 rounded-full" style={{ background: 'rgba(0,0,0,0.6)', color: '#E8D9C0' }}>Photo à venir</span>}
                      </div>

                      {/* Infos */}
                      <div className="p-4 flex flex-col flex-1">
                        <h3 className="font-semibold text-sm mb-1 leading-snug" style={{ color: 'var(--f-heading)' }}>{produit.nom}</h3>
                        {formaterPoids(poidsIndicatifs[produit.id]) && (
                          <p className="text-xs mb-1" style={{ color: 'var(--f-muted)' }}>Pièce de {formaterPoids(poidsIndicatifs[produit.id])}</p>
                        )}
                        {produit.description && (
                          <p className="text-xs line-clamp-2" style={{ color: 'var(--f-text)' }}>
                            {produit.description}
                          </p>
                        )}
                        {produit.categories?.accompagnement && (
                          <p className="text-xs mt-2 flex items-start gap-1.5" style={{ color: 'var(--f-accent)' }}>
                            🔥 À ajouter à une commande de viande ou de poisson : fumé en même temps.
                          </p>
                        )}
                        {produit.categories?.est_viande && (
                          <p className="text-xs mt-2 flex-1 flex items-start gap-1.5" style={{ color: 'var(--f-muted)' }}>
                            <Scale size={13} strokeWidth={2} className="shrink-0 mt-0.5" />
                            La viande perd environ 30 à 35 % de son poids en séchant : prévoyez en conséquence.
                          </p>
                        )}
                        <div className="flex items-end justify-between mt-3 pt-3" style={{ borderTop: '1px solid var(--f-border)' }}>
                          <div>
                            <p className="text-xs mb-0.5" style={{ color: 'var(--f-text)' }}>à partir de</p>
                            <p className="text-lg font-semibold leading-none" style={{ color: 'var(--f-accent)' }}>{euros(produit.prix)}</p>
                          </div>
                          <Button size="sm" icon={<ShoppingBag size={14} strokeWidth={2} />}>
                            Commander
                          </Button>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default Boutique
