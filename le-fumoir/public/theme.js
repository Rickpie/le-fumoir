// Thème d'affichage appliqué avant l'affichage de la page (évite un flash) :
// ?theme= dans l'adresse, sinon le choix enregistré, sinon le réglage de l'appareil.
// Fichier séparé (et non écrit dans index.html) : la politique de sécurité du site (CSP, vercel.json) bloque les scripts en ligne.
try {
  var t = new URLSearchParams(location.search).get('theme') || localStorage.getItem('fumoir-theme')
  if (['sombre', 'clair', 'confort'].indexOf(t) < 0) {
    t = matchMedia('(prefers-contrast: more)').matches ? 'confort' : matchMedia('(prefers-color-scheme: light)').matches ? 'clair' : 'sombre'
  }
  document.documentElement.dataset.theme = t
} catch { /* stockage indisponible : thème sombre par défaut */ }
