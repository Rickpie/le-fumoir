// Illustration affichée quand un produit n'a pas encore de photo : celle choisie pour la catégorie
// (Bibliothèque → vignette de la catégorie), sinon un dessin d'après le nom. Dessins : public/illustrations/
const REGLES = [
  ['boeuf', /boeuf|vache|veau|bovin/],
  ['porc', /porc|cochon|jambon|lard|echine|rouelle|poitrine/],
  ['canard', /canard|magret|foie gras|\boie\b/],
  ['volaille', /volaille|poulet|poule|dinde|chapon|pintade|caille/],
  ['agneau', /agneau|mouton|gigot|brebis/],
  ['fromage', /fromage|camembert|cammebert|comte|emmental|tomme|chevre|brie|roquefort|\bbleu\b|maroil/],
  ['huile', /huile/],
  ['poisson', /poisson|saumon|truite|haddock|maquereau|sardine|hareng|thon/],
  ['epicerie', /epicerie|sel|epice|poivre|sucre/],
]

const normaliser = t => (t || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[̀-ͯ]/g, '')

// `illustrationCategorie` : image choisie pour la catégorie dans la Bibliothèque (prioritaire)
export function illustrationPour(nomCategorie, nomProduit, illustrationCategorie) {
  if (illustrationCategorie) return illustrationCategorie
  for (const texte of [nomCategorie, nomProduit]) {
    const t = normaliser(texte)
    const regle = t && REGLES.find(([, re]) => re.test(t))
    if (regle) return `/illustrations/${regle[0]}.svg`
  }
  return '/illustrations/defaut.svg'
}

// Photo du produit, ou son illustration. `estIllustration` sert à afficher « Photo à venir ».
export function imageProduit(produit) {
  if (produit?.photo_url) return { src: produit.photo_url, estIllustration: false }
  return { src: illustrationPour(produit?.categories?.nom, produit?.nom, produit?.categories?.illustration_url), estIllustration: true }
}
