import { useState } from 'react'
import { ImagePlus, Star, Trash2, Loader2 } from 'lucide-react'
import { envoyerPhoto } from '../../../utils/photos'
import { useNotifications } from '../../../context/NotificationContext'

// Photos d'un produit : glisser-déposer (ou cliquer) une ou plusieurs photos.
// La première est la photo principale (carte boutique), les suivantes forment le carrousel.
// `photos` = [{ url, legende }]
function ZonePhotos({ photos, onChange }) {
  const { notifier } = useNotifications()
  const [envois, setEnvois] = useState(0)
  const [survol, setSurvol] = useState(false)

  async function ajouterFichiers(fichiers) {
    const images = [...fichiers].filter(f => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name))
    if (!images.length) return
    setEnvois(n => n + images.length)
    const urls = await Promise.all(images.map(async f => {
      try { return await envoyerPhoto(f) } catch (e) {
        notifier(`Photo « ${f.name} » non envoyée : ${e.message}`, 'erreur')
        return null
      } finally { setEnvois(n => n - 1) }
    }))
    const nouvelles = urls.filter(Boolean).map(url => ({ url, legende: '' }))
    onChange(prev => [...prev, ...nouvelles])
  }

  const definirPrincipale = i => onChange(prev => [prev[i], ...prev.filter((_, j) => j !== i)])
  const retirer = i => onChange(prev => prev.filter((_, j) => j !== i))
  const majLegende = (i, legende) => onChange(prev => prev.map((p, j) => (j === i ? { ...p, legende } : p)))

  return (
    <div className="flex flex-col gap-2">
      <label
        onDragOver={e => { e.preventDefault(); setSurvol(true) }}
        onDragLeave={() => setSurvol(false)}
        onDrop={e => { e.preventDefault(); setSurvol(false); ajouterFichiers(e.dataTransfer.files) }}
        className="flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed p-4 cursor-pointer text-center transition-colors"
        style={{ borderColor: survol ? 'var(--f-accent)' : 'var(--f-border)', background: survol ? 'color-mix(in srgb, var(--f-accent) 8%, transparent)' : 'var(--f-bg)' }}>
        {envois > 0
          ? <Loader2 size={22} className="animate-spin" style={{ color: 'var(--f-accent)' }} />
          : <ImagePlus size={22} style={{ color: 'var(--f-accent)' }} />}
        <span className="text-xs" style={{ color: 'var(--f-text)' }}>
          {envois > 0 ? `Envoi de ${envois} photo${envois > 1 ? 's' : ''}…` : "Glissez vos photos ici ou cliquez (plusieurs à la fois possible) — JPEG ou PNG, de n'importe quelle taille : elles sont réduites automatiquement"}
        </span>
        <input type="file" accept="image/*" multiple className="hidden"
          onChange={e => { ajouterFichiers(e.target.files); e.target.value = '' }} />
      </label>

      {photos.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {photos.map((p, i) => (
            <div key={p.url} className="flex flex-col gap-1">
              <div className="relative group rounded-lg overflow-hidden border aspect-square"
                style={{ borderColor: i === 0 ? 'var(--f-accent)' : 'var(--f-border)' }}>
                <img src={p.url} alt="" className="w-full h-full object-cover" />
                {i === 0 && (
                  <span className="absolute top-1 left-1 text-[10px] font-bold px-1.5 py-0.5 rounded"
                    style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)' }}>Principale</span>
                )}
                <div className="absolute bottom-1 right-1 flex gap-1">
                  {i > 0 && (
                    <button type="button" onClick={() => definirPrincipale(i)} title="Mettre en photo principale"
                      className="p-1 rounded" style={{ background: 'rgba(0,0,0,0.65)', color: '#fff' }}><Star size={12} /></button>
                  )}
                  <button type="button" onClick={() => retirer(i)} title="Retirer"
                    className="p-1 rounded" style={{ background: 'color-mix(in srgb, var(--f-danger) 90%, transparent)', color: 'var(--f-on-accent)' }}><Trash2 size={12} /></button>
                </div>
              </div>
              <input value={p.legende} onChange={e => majLegende(i, e.target.value)} placeholder="Légende"
                className="w-full px-2 py-1 rounded border text-[11px] outline-none"
                style={{ borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-text)' }} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default ZonePhotos
