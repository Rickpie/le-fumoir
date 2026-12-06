// Catalogue du guide : lit les textes Markdown de ./textes et les organise en parcours, ressources et tuto express.
// Pour modifier un texte : éditer le fichier .md correspondant dans src/guide/textes/.

const fichiers = import.meta.glob('./textes/**/*.md', { query: '?raw', import: 'default', eager: true })

export function slugifier(texte) {
  return texte.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

// Sépare l'en-tête (--- clé: valeur ---) du texte, et retire le titre « # … » (affiché à part)
function lire(chemin) {
  const brut = fichiers[`./textes/${chemin}.md`]
  if (!brut) throw new Error(`Texte du guide introuvable : ${chemin}`)
  const [, entete = '', corps = brut] = brut.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/) || []
  const meta = Object.fromEntries(entete.split(/\r?\n/).map(l => l.match(/^(\w+):\s*(.*)$/)).filter(Boolean).map(m => [m[1], m[2]]))
  return { meta, corps: corps.replace(/<!--[\s\S]*?-->/g, '').trim() }
}

function page(chemin, court) {
  const { meta, corps } = lire(chemin)
  const titre = meta.titre || corps.match(/^#\s+(.+)$/m)?.[1] || chemin
  return { slug: slugifier(titre), titre, court: court || titre, duree: meta.duree, corps: corps.replace(/^#\s+.+\r?\n/, '').trim() }
}

// Un fichier qui regroupe plusieurs étapes, séparées par « --- » et titrées « # 1. … »
function etapesDepuis(chemin, courts) {
  const { corps } = lire(chemin)
  return corps.split(/\r?\n---\r?\n/).map(b => b.trim()).map((bloc, i) => {
    const titre = (bloc.match(/^#\s+(?:\d+\.\s*)?(.+)$/m)?.[1] || `Étape ${i + 1}`).trim()
    return { slug: slugifier(titre), titre, court: courts?.[i] || titre, corps: bloc.replace(/^#\s+.+\r?\n/, '').trim() }
  })
}

export const PARCOURS = [
  {
    id: 'viande',
    titre: 'Viande',
    accroche: 'Magret, filet mignon, longe, bœuf… La méthode complète, du parage à la dégustation.',
    etapes: [
      page('viande/01-preparation', 'Préparation'),
      page('viande/02-salage', 'Salage'),
      page('viande/03-fumage', 'Fumage'),
      page('viande/04-epices', 'Épices'),
      page('viande/05-sechage', 'Séchage'),
      page('viande/06-surveillance', 'Surveillance'),
      page('viande/07-conditionnement', 'Conservation'),
    ],
  },
  {
    id: 'poisson',
    titre: 'Poisson',
    accroche: 'Saumon, truite, maquereau… Un salage court, puis le fumage.',
    etapes: etapesDepuis('poisson/parcours-poisson', ['Préparation', 'Salage', 'Fumage', 'Conservation']),
  },
  {
    id: 'fromage-et-autres',
    titre: 'Fromage & autres',
    accroche: 'Fromages, huile, beurre, légumes, noix… Tout ce qui se fume à froid.',
    etapes: etapesDepuis('autres/fromage-et-autres-aliments', ['Fromage', 'Autres aliments']),
  },
]

export const RESSOURCES = [
  page('fumoir/utiliser-son-fumoir'),
  page('fumoir/sciures'),
  page('fumoir/fabriquer-son-fumoir'),
  page('pratique/materiel'),
  page('pratique/melanges-epices'),
  page('pratique/autres-methodes-de-salage'),
]

export const EXPRESS = page('express')

// Liens « → *Nom de l'étape* » du tuto express vers les pages détaillées
export const LIENS_EXPRESS = {
  'Préparer la viande': '/guide/viande/' + PARCOURS[0].etapes[0].slug,
  'Saler sous vide': '/guide/viande/' + PARCOURS[0].etapes[1].slug,
  'Fumer': '/guide/viande/' + PARCOURS[0].etapes[2].slug,
  "Enrober d'épices": '/guide/viande/' + PARCOURS[0].etapes[3].slug,
  'Faire sécher': '/guide/viande/' + PARCOURS[0].etapes[4].slug,
  'Surveiller': '/guide/viande/' + PARCOURS[0].etapes[5].slug,
  'Calculatrice': '/calculatrice',
}
