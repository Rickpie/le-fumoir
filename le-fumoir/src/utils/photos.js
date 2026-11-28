import { supabase } from '../supabase'

const BUCKET = 'photos-produits'
const COTE_MAX = 1600 // px : largement suffisant pour l'affichage, ~10x plus léger qu'une photo de téléphone
const QUALITE = 0.82

// Redimensionne et compresse une image dans le navigateur avant l'envoi (JPEG).
async function compresser(fichier) {
  if (!fichier.type.startsWith('image/') || fichier.type === 'image/gif') return fichier
  try {
    const image = await createImageBitmap(fichier)
    const echelle = Math.min(1, COTE_MAX / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.width * echelle)
    canvas.height = Math.round(image.height * echelle)
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', QUALITE))
    return blob && blob.size < fichier.size ? blob : fichier
  } catch {
    return fichier // format non lu par le navigateur (ex. HEIC sur certains PC) : envoi tel quel
  }
}

function nomPropre(nom) {
  return nom.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '-').toLowerCase()
}

// Envoie une photo (compressée) et renvoie son URL publique. Lève une erreur en cas d'échec.
export async function envoyerPhoto(fichier) {
  const contenu = await compresser(fichier)
  const base = nomPropre(fichier.name.replace(/\.[^.]+$/, '')) || 'photo'
  const chemin = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${base}.jpg`
  const { error } = await supabase.storage.from(BUCKET).upload(chemin, contenu, {
    contentType: contenu.type || 'image/jpeg',
    cacheControl: '31536000',
  })
  if (error) throw error
  return supabase.storage.from(BUCKET).getPublicUrl(chemin).data.publicUrl
}
