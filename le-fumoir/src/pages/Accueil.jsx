import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ShoppingBag, Hand, ShieldCheck, Snowflake, Clock, ArrowRight } from 'lucide-react'
import Card from '../components/ui/Card'
import { supabase } from '../supabase'
import SEO from '../components/SEO'
import { imageProduit } from '../utils/illustration'
import { htmlSur } from '../utils/htmlSur'
import { euros } from '../utils/montant'
import { SITE } from '../config/entreprise'

const heroVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.15, delayChildren: 0.1 } },
}
// Arguments de réassurance affichés sous la bannière
const REASSURANCE = [
  { Icon: Hand, titre: 'Fait main', texte: 'Salé, fumé et affiné artisanalement' },
  { Icon: Clock, titre: 'Sur commande', texte: 'Chaque pièce est préparée pour vous' },
  { Icon: ShieldCheck, titre: 'Paiement sécurisé', texte: 'Débité seulement à la validation' },
  { Icon: Snowflake, titre: 'Expédié sous vide', texte: 'Ou retrait sur place' },
]

const itemVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: 'easeOut' } },
}

function Accueil() {
  const [contenu, setContenu] = useState('')
  const [chargement, setChargement] = useState(true)
  const [vedettes, setVedettes] = useState([])
  const navigate = useNavigate()
  const { scrollY } = useScroll()
  const parallaxY = useTransform(scrollY, [0, 500], [0, 90])

  useEffect(() => {
    supabase.from('accueil_contenu').select('*')
      .then(({ data }) => {
        const ligne = (data || []).find(r => r.contenu && r.contenu.trim().length > 0)
        setContenu(ligne?.contenu || '')
        setChargement(false)
      })
    // Les 4 produits les plus consultés
    supabase.from('produits').select('id, nom, prix, photo_url, description, categories(nom, illustration_url)')
      .eq('visible', true).order('nbr_clics', { ascending: false }).limit(4)
      .then(({ data }) => setVedettes(data || []))
  }, [])

  return (
    <div className="flex flex-col gap-6">
      <SEO
        titre="PC Le Fumoir — Charcuterie artisanale fumée"
        description="Viandes fumées et salées artisanales sur commande. Jambons, magrets, saumons fumés…"
        url="/"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'LocalBusiness',
          name: 'PC Le Fumoir',
          description: 'Charcuterie fumée artisanale sur commande',
          url: SITE,
          image: `${SITE}/hero-bg.jpg`,
          '@id': SITE,
        }}
      />

      {/* Hero */}
      <div className="accueil-hero">
        <motion.div className="accueil-fond" style={{ y: parallaxY }} />
        <motion.div
          className="accueil-contenu"
          initial="hidden"
          animate="visible"
          variants={heroVariants}
        >
          <motion.p className="accueil-eyebrow" variants={itemVariants}>Passion du fumage et du séchage</motion.p>
          <motion.h1 className="accueil-titre" variants={itemVariants}>
            Le sel, la fumée,<br />le temps qui fait son œuvre
          </motion.h1>
          <motion.p className="accueil-soustitre" variants={itemVariants}>
            Des viandes salées, fumées et affinées à la main — livrées prêtes à déguster ou assaisonnées pour un affinage chez vous.
          </motion.p>
          <motion.div variants={itemVariants}>
            <Link to="/boutique" className="accueil-bouton">
              <ShoppingBag size={18} strokeWidth={2} />
              Découvrir la boutique
            </Link>
          </motion.div>
        </motion.div>
      </div>

      {/* Réassurance */}
      <motion.ul
        className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.6 }}
      >
        {REASSURANCE.map(({ Icon, titre, texte }) => (
          <li key={titre} className="flex items-start gap-3 rounded-xl border p-4"
            style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
            <Icon size={22} strokeWidth={1.8} className="shrink-0" style={{ color: 'var(--f-accent)' }} />
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--f-heading)' }}>{titre}</p>
              <p className="text-xs" style={{ color: 'var(--f-muted)' }}>{texte}</p>
            </div>
          </li>
        ))}
      </motion.ul>

      {/* Produits phares */}
      {vedettes.length > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-2xl" style={{ color: 'var(--f-heading)' }}>Nos spécialités</h2>
            <Link to="/boutique" className="text-sm flex items-center gap-1" style={{ color: 'var(--f-accent)' }}>
              Toute la boutique <ArrowRight size={15} />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {vedettes.map((p, i) => (
              <motion.div key={p.id}
                initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, delay: i * 0.08 }}>
                <Card hover className="cursor-pointer h-full flex flex-col"
                  onClick={() => { supabase.rpc('incrementer_clics_produit', { produit_id: p.id }); navigate(`/produit/${p.id}`) }}>
                  <div className="relative h-44 overflow-hidden" style={{ background: 'var(--f-bg-subtle)' }}>
                    <img src={imageProduit(p).src} alt={p.nom} loading="lazy"
                      className={`w-full h-full ${imageProduit(p).estIllustration ? 'object-contain' : 'object-cover'}`}
                      style={imageProduit(p).estIllustration ? { background: 'radial-gradient(circle at 50% 45%, #2E261C, #1A1612 75%)' } : undefined} />
                    {imageProduit(p).estIllustration && <span className="absolute bottom-2 left-2 text-[10px] px-2 py-0.5 rounded-full" style={{ background: 'rgba(0,0,0,0.6)', color: '#E8D9C0' }}>Photo à venir</span>}
                  </div>
                  <div className="p-4 flex flex-col gap-1 flex-1">
                    <h3 className="text-sm font-semibold" style={{ color: 'var(--f-heading)' }}>{p.nom}</h3>
                    {p.description && <p className="text-xs line-clamp-2" style={{ color: 'var(--f-text)' }}>{p.description}</p>}
                    <p className="mt-auto pt-2 text-lg font-semibold" style={{ color: 'var(--f-accent)' }}>
                      <span className="text-xs font-normal mr-1" style={{ color: 'var(--f-muted)' }}>à partir de</span>
                      {euros(p.prix)}
                    </p>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* Bloc texte éditorial */}
      {!chargement && contenu.replace(/<[^>]*>/g, '').trim().length > 0 && (
        <motion.div
          className="accueil-section"
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        >
          <div className="accueil-section-barre" />
          <div
            className="prose prose-base max-w-none article-texte accueil-section-contenu"
            dangerouslySetInnerHTML={{ __html: htmlSur(contenu) }}
          />
        </motion.div>
      )}
    </div>
  )
}

export default Accueil
