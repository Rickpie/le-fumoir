// Outils communs aux fonctions serveur appelées par le site.

// Seul le site (et le poste de développement) peut appeler les fonctions depuis un navigateur.
const ORIGINES_AUTORISEES = ['https://www.pc-fumoir.fr', 'https://pc-fumoir.fr', 'http://localhost:5173']

export function enTetesCors(req: Request): Record<string, string> {
  const origine = req.headers.get('Origin') || ''
  return {
    'Access-Control-Allow-Origin': ORIGINES_AUTORISEES.includes(origine) ? origine : ORIGINES_AUTORISEES[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  }
}

// Échappe un texte avant de l'insérer dans un e-mail HTML (nom de produit, adresse saisie par le client…)
export function echapper(texte: unknown): string {
  return String(texte ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}
