import { Camera, Snowflake, Library, FlaskConical, Sprout, SlidersHorizontal, TicketPercent } from 'lucide-react'

// Tout ce qui touche à « ce que je vends et à quel prix » : une seule entrée de menu, des onglets.
export const ONGLETS_CATALOGUE = [
  { path: '/admin/referentiel', label: 'Bibliothèque', Icon: Library },
  { path: '/admin/releves', label: 'Relevés', Icon: Camera },
  { path: '/admin/methodes', label: 'Méthodes', Icon: FlaskConical },
  { path: '/admin/options', label: 'Épices & inserts', Icon: Sprout },
  { path: '/admin/conservation', label: 'Conservation', Icon: Snowflake },
  { path: '/admin/calculateur-config', label: 'Frais & marge', Icon: SlidersHorizontal },
  { path: '/admin/promos', label: 'Codes promo', Icon: TicketPercent },
]
