import DOMPurify from 'dompurify'

// Texte mis en forme (éditeur de l'admin) → HTML sans script ni code caché, avant de l'afficher
export const htmlSur = html => DOMPurify.sanitize(html || '', { USE_PROFILES: { html: true } })
