import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ShoppingBag } from 'lucide-react'
import { supabase } from '../supabase'
import SEO from '../components/SEO'

const heroVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.15, delayChildren: 0.1 } },
}
const itemVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: 'easeOut' } },
}

function Accueil() {
  const [contenu, setContenu] = useState('')
  const [chargement, setChargement] = useState(true)
  const { scrollY } = useScroll()
  const parallaxY = useTransform(scrollY, [0, 500], [0, 90])

  useEffect(() => {
    supabase.from('accueil_contenu').select('*')
      .then(({ data }) => {
        const ligne = (data || []).find(r => r.contenu && r.contenu.trim().length > 0)
        setContenu(ligne?.contenu || '')
        setChargement(false)
      })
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
          url: 'https://www.pc-fumoir.fr',
          image: 'https://www.pc-fumoir.fr/hero-bg.jpg',
          '@id': 'https://www.pc-fumoir.fr',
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
            dangerouslySetInnerHTML={{ __html: contenu }}
          />
        </motion.div>
      )}
    </div>
  )
}

export default Accueil
