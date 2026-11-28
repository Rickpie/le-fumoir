import { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import { useNotifications } from '../context/NotificationContext'

function UploadPhoto({ valeur, onChange }) {
  const { confirmer, notifier } = useNotifications()
  const [photosExistantes, setPhotosExistantes] = useState([])
  const [bibliothequeOuverte, setBibliothequeOuverte] = useState(false)
  const [enUpload, setEnUpload] = useState(false)

  async function chargerPhotos() {
    const { data } = await supabase.storage.from('photos-produits').list()
    if (data) {
      setPhotosExistantes(
        data.filter(f => !f.name.startsWith('.'))
          .map(f => ({ name: f.name, url: supabase.storage.from('photos-produits').getPublicUrl(f.name).data.publicUrl }))
      )
    }
  }

  useEffect(() => {
    if (bibliothequeOuverte) chargerPhotos()
  }, [bibliothequeOuverte])

  async function supprimerPhoto(e, photo) {
    e.stopPropagation()
    if (!(await confirmer(`Supprimer cette photo définitivement ?\nElle sera retirée de la bibliothèque.`, { danger: true }))) return
    await supabase.storage.from('photos-produits').remove([photo.name])
    setPhotosExistantes(prev => prev.filter(p => p.name !== photo.name))
    if (valeur === photo.url) onChange('')
  }

  async function handleUpload(e) {
    const fichier = e.target.files[0]
    if (!fichier) return

    setEnUpload(true)
    const nomFichier = `${Date.now()}_${fichier.name}`
    const { error } = await supabase.storage.from('photos-produits').upload(nomFichier, fichier)

    if (!error) {
      const { data } = supabase.storage.from('photos-produits').getPublicUrl(nomFichier)
      onChange(data.publicUrl)
    } else {
      notifier('Erreur upload : ' + error.message, 'erreur')
    }
    setEnUpload(false)
  }

  return (
    <div>
      {valeur && (
        <div style={{ position: 'relative', display: 'inline-block', marginBottom: 8 }}>
          <img src={valeur} alt="Aperçu" className="w-24 h-24 object-cover rounded-lg border" style={{ borderColor: 'var(--f-border)', display: 'block' }} />
          <button type="button" onClick={() => onChange('')}
            style={{ position: 'absolute', top: 3, right: 3, width: 18, height: 18, borderRadius: '50%', background: 'rgba(176,58,46,0.85)', border: 'none', color: '#fff', fontSize: '0.65rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}>
            ×
          </button>
        </div>
      )}

      <div className="flex gap-2 flex-wrap items-center">
        <label className="text-xs px-3 py-2 rounded-lg font-medium cursor-pointer flex items-center gap-2"
          style={{ background: 'var(--f-accent)', color: '#FFFFFF', opacity: enUpload ? 0.7 : 1, cursor: enUpload ? 'not-allowed' : 'pointer' }}>
          {enUpload
            ? <><span className="inline-block w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />Envoi en cours...</>
            : '📤 Uploader une photo'}
          <input type="file" accept="image/*" onChange={handleUpload} className="hidden" disabled={enUpload} />
        </label>

        <button type="button" onClick={() => setBibliothequeOuverte(!bibliothequeOuverte)}
          className="text-xs px-3 py-2 rounded-lg font-medium"
          style={{ background: 'var(--f-bg-subtle)', color: 'var(--f-heading)', border: '1px solid var(--f-border)' }}>
          🖼️ Choisir dans la bibliothèque
        </button>

        {valeur && (
          <button type="button" onClick={() => onChange('')}
            className="text-xs px-3 py-2 rounded-lg font-medium"
            style={{ background: 'rgba(176,58,46,0.12)', color: 'var(--f-danger)', border: '1px solid rgba(176,58,46,0.3)' }}>
            Retirer
          </button>
        )}
      </div>

      {bibliothequeOuverte && (
        <div className="mt-3 p-3 rounded-lg border max-h-48 overflow-y-auto" style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)' }}>
          {photosExistantes.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--f-muted)' }}>Aucune photo dans la bibliothèque pour l'instant.</p>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {photosExistantes.map(photo => (
                <div key={photo.name} style={{ position: 'relative' }}>
                  <img src={photo.url} alt="" onClick={() => { onChange(photo.url); setBibliothequeOuverte(false) }}
                    className="w-full h-16 object-cover rounded-md cursor-pointer border hover:opacity-80"
                    style={{ borderColor: valeur === photo.url ? 'var(--f-accent)' : 'var(--f-border)' }} />
                  <button type="button" onClick={e => supprimerPhoto(e, photo)}
                    style={{ position: 'absolute', top: 2, right: 2, width: 16, height: 16, borderRadius: '50%', background: 'rgba(176,58,46,0.85)', border: 'none', color: '#fff', fontSize: '0.6rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}>
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default UploadPhoto
