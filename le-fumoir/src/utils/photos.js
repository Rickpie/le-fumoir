import { supabase } from '../supabase'

const BUCKET = 'photos-produits'
const COTE_MAX = 1600 // px : largement suffisant pour l'affichage, ~10x plus léger qu'une photo de téléphone
const QUALITE = 0.82
const POIDS_MAX = 2 * 1024 * 1024 // 2 Mo après compression : au-delà, on refuse (protège le quota de Supabase)

// Message clair quand le navigateur ne sait pas lire l'image (RAW d'appareil photo, HEIC d'iPhone…)
const FORMAT_ILLISIBLE = "Format de photo non pris en charge (RAW d'appareil photo, HEIC d'iPhone…). Enregistrez-la en JPEG depuis votre appareil ou votre logiciel photo, puis réessayez."

// Redimensionne et compresse une image dans le navigateur avant l'envoi (JPEG).
export async function compresser(fichier) {
  if (fichier.type === 'image/gif') return fichier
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
    throw new Error(FORMAT_ILLISIBLE) // jamais d'envoi « tel quel » : ce serait un fichier énorme et illisible en boutique
  }
}

function nomPropre(nom) {
  return nom.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '-').toLowerCase()
}

// Envoie une photo (compressée) et renvoie son URL publique. Lève une erreur en cas d'échec.
export async function envoyerPhoto(fichier) {
  const contenu = await compresser(fichier)
  if (contenu.size > POIDS_MAX) {
    throw new Error(`Photo trop lourde même après compression (${(contenu.size / 1024 / 1024).toFixed(1)} Mo, maximum 2 Mo). Enregistrez-la en JPEG plus petit, puis réessayez.`)
  }
  const base = nomPropre(fichier.name.replace(/\.[^.]+$/, '')) || 'photo'
  const chemin = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${base}.jpg`
  const { error } = await supabase.storage.from(BUCKET).upload(chemin, contenu, {
    contentType: contenu.type || 'image/jpeg',
    cacheControl: '31536000',
  })
  if (error) throw error
  return supabase.storage.from(BUCKET).getPublicUrl(chemin).data.publicUrl
}
