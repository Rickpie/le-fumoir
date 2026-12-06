import { useRef, useState } from 'react'
import { Camera, Loader2, Trash2, AlertTriangle, Check } from 'lucide-react'
import { supabase } from '../../../supabase'
import { compresser } from '../../../utils/photos'
import { useNotifications } from '../../../context/NotificationContext'
import { nb, s } from '../../../utils/texte'

const champ = 'px-2 py-1 rounded border text-sm outline-none focus:border-[var(--f-accent)]'
const champStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }
const AUJOURDHUI = new Date().toISOString().slice(0, 10)
const attendre = ms => new Promise(r => setTimeout(r, ms))
const normaliser = t => (t || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ')

// Pièce la plus probable d'après le nom lu sur l'étiquette (mots en commun)
function devinerPiece(pieces, texte) {
  const mots = new Set(normaliser(texte).split(/\s+/).filter(m => m.length > 2))
  let meilleure = null
  let score = 0
  for (const p of pieces) {
    const n = normaliser(p.nom).split(/\s+/).filter(m => m.length > 2).filter(m => mots.has(m)).length
    if (n > score) { score = n; meilleure = p }
  }
  return meilleure?.id || ''
}

// Complète le 3e chiffre à partir des 2 autres (prix au kg × quantité = prix)
function completer({ prix, prix_kg, quantite }) {
  const r = { prix, prix_kg, quantite }
  if (!r.prix && r.prix_kg && r.quantite) r.prix = Math.round(r.prix_kg * r.quantite / 10) / 100
  if (!r.prix_kg && r.prix && r.quantite) r.prix_kg = Math.round(r.prix / r.quantite * 100000) / 100
  if (!r.quantite && r.prix && r.prix_kg) r.quantite = Math.round(r.prix / r.prix_kg * 1000)
  return r
}

const versBase64 = blob => new Promise((ok, ko) => {
  const lecteur = new FileReader()
  lecteur.onload = () => ok(String(lecteur.result).split(',')[1])
  lecteur.onerror = ko
  lecteur.readAsDataURL(blob)
})

// Relevés de prix en photo (onglet Relevés) : on glisse les photos d'étiquettes, le site les lit (Google Gemini),
// on vérifie le tableau, on ajoute tout d'un coup.
function ImportReleves({ pieces, onTermine }) {
  const { notifier } = useNotifications()
  const [magasin, setMagasin] = useState('')
  const [date, setDate] = useState(AUJOURDHUI)
  const [lignes, setLignes] = useState([])
  const [enCours, setEnCours] = useState(false)
  const [pause, setPause] = useState(false)
  const input = useRef(null)
  const piecesTriees = [...pieces].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))

  const majLigne = (id, champs) => setLignes(l => l.map(x => (x.id === id ? { ...x, ...champs } : x)))

  // Lit une photo ; en cas de surcharge de Google, une seule nouvelle tentative après 10 secondes
  async function lireUne(ligne) {
    majLigne(ligne.id, { statut: 'lecture', lu: '' })
    for (let essai = 0; essai < 2; essai++) {
      try {
        const blob = await compresser(ligne.fichier)
        const { data, error } = await supabase.functions.invoke('lire-etiquette', { body: { image: await versBase64(blob), type: 'image/jpeg' } })
        let message = data?.error
        if (error) { try { message = (await error.context.json()).error } catch { message = error.message } }
        if (message && /patientez|surcharg|demand/i.test(message) && essai < 1) { setPause(true); await attendre(10000); setPause(false); continue }
        if (message || !data) throw new Error(message || 'Lecture impossible')
        const c = completer(data)
        majLigne(ligne.id, {
          statut: data.lisible ? 'ok' : 'douteux',
          lu: [data.marque, data.produit].filter(Boolean).join(' — ') + (data.promo ? ' (promo)' : ''),
          piece_id: devinerPiece(pieces, `${data.produit} ${data.marque || ''}`),
          prix_kg: c.prix_kg ?? '', poids_g: c.quantite ?? '', prix_piece: c.prix ?? '',
        })
        return
      } catch (e) {
        majLigne(ligne.id, { statut: 'erreur', lu: e.message })
        return
      }
    }
  }

  async function lire(fichiers) {
    const images = [...fichiers].filter(f => f.type.startsWith('image/'))
    if (!images.length) return
    const nouvelles = images.map((f, i) => ({ id: `${Date.now()}_${i}`, fichier: f, apercu: URL.createObjectURL(f), statut: 'attente' }))
    setLignes(l => [...l, ...nouvelles])
    setEnCours(true)
    // Une photo à la fois : l'offre gratuite de Gemini limite le nombre de lectures par minute
    for (const ligne of nouvelles) await lireUne(ligne)
    setEnCours(false)
  }

  async function relire(ligne) {
    setEnCours(true)
    await lireUne(ligne)
    setEnCours(false)
  }

  const pretes = lignes.filter(l => l.piece_id && (parseFloat(l.prix_kg) > 0 || parseFloat(l.prix_piece) > 0))

  async function ajouter() {
    if (!pretes.length) return notifier('Choisissez la pièce de chaque ligne à ajouter.', 'erreur')
    const { error } = await supabase.from('observations_marche').insert(pretes.map(l => ({
      morceau_id: l.piece_id,
      prix_kg: parseFloat(l.prix_kg) || null,
      poids_g: parseInt(l.poids_g) || null,
      prix_piece: parseFloat(l.prix_piece) || null,
      magasin: magasin.trim(),
      date_observation: date || AUJOURDHUI,
    })))
    if (error) return notifier('Relevés non ajoutés : ' + error.message, 'erreur')
    notifier(`${nb(pretes.length, 'relevé')} ajouté${s(pretes.length)}${lignes.length > pretes.length ? ` — ${nb(lignes.length - pretes.length, 'ligne')} ignorée${s(lignes.length - pretes.length)} (sans pièce ou sans prix)` : ''}`)
    lignes.forEach(l => URL.revokeObjectURL(l.apercu)) // libère les aperçus en mémoire
    setLignes([])
    onTermine()
  }

  const couleurStatut = { ok: 'var(--f-success)', douteux: 'var(--f-amber)', erreur: 'var(--f-danger)' }

  return (
    <section className="rounded-2xl border flex flex-col overflow-hidden" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
        <header className="px-4 py-3 border-b" style={{ borderColor: 'var(--f-border)', background: 'var(--f-sidebar)' }}>
          <h3 className="text-lg f-display" style={{ color: 'var(--f-accent)' }}>Ajouter des relevés en photo</h3>
          <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
            Glissez vos photos d'étiquettes : le site lit les prix, vous vérifiez, puis « Ajouter ». Les photos ne sont pas conservées.
          </p>
        </header>

        <div className="p-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col text-xs gap-1" style={{ color: 'var(--f-muted)' }}>Magasin (pour toute la série)
              <input value={magasin} onChange={e => setMagasin(e.target.value)} placeholder="ex : Carrefour Lannion" className={`${champ} w-56`} style={champStyle} />
            </label>
            <label className="flex flex-col text-xs gap-1" style={{ color: 'var(--f-muted)' }}>Date
              <input type="date" value={date} onChange={e => setDate(e.target.value)} className={champ} style={champStyle} />
            </label>
          </div>

          <button type="button" onClick={() => input.current?.click()} disabled={enCours}
            onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (!enCours) lire(e.dataTransfer.files) }}
            className="rounded-xl border-2 border-dashed p-6 flex flex-col items-center gap-2 text-sm"
            style={{ borderColor: 'var(--f-border)', color: 'var(--f-text)', opacity: enCours ? 0.6 : 1 }}>
            <Camera size={28} style={{ color: 'var(--f-accent)' }} />
            {enCours
              ? (pause ? 'Google est saturé : nouvelle tentative dans 10 secondes…' : 'Lecture des étiquettes en cours…')
              : 'Glissez vos photos d\'étiquettes ici, ou cliquez pour les choisir (plusieurs à la fois)'}
            <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={e => { lire(e.target.files); e.target.value = '' }} />
          </button>

          {lignes.length > 0 && (
            <div className="flex flex-col gap-2">
              {lignes.map(l => (
                <div key={l.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-2" style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)' }}>
                  <a href={l.apercu} target="_blank" rel="noreferrer" title="Voir la photo en grand">
                    <img src={l.apercu} alt="" className="w-14 h-14 object-cover rounded" />
                  </a>
                  <div className="flex-1 min-w-[160px] text-xs">
                    <span className="flex items-center gap-1 font-semibold" style={{ color: couleurStatut[l.statut] || 'var(--f-muted)' }}>
                      {l.statut === 'lecture' || l.statut === 'attente' ? <Loader2 size={12} className="animate-spin" />
                        : l.statut === 'ok' ? <Check size={12} /> : <AlertTriangle size={12} />}
                      {{ attente: 'En attente', lecture: 'Lecture…', ok: 'Lue', douteux: 'À vérifier', erreur: 'Échec' }[l.statut]}
                    </span>
                    <span style={{ color: 'var(--f-text)' }}>{l.lu || ''}</span>
                  </div>
                  {(l.statut === 'ok' || l.statut === 'douteux') && (
                    <>
                      <select value={l.piece_id} onChange={e => majLigne(l.id, { piece_id: e.target.value })} className={`${champ} w-44`}
                        style={{ ...champStyle, borderColor: l.piece_id ? 'var(--f-border)' : 'var(--f-amber)' }}>
                        <option value="">— Quelle pièce ? —</option>
                        {piecesTriees.map(p => <option key={p.id} value={p.id}>{p.nom}</option>)}
                      </select>
                      {[['prix_kg', '€/kg ou €/L', 'w-24'], ['poids_g', 'g ou ml', 'w-20'], ['prix_piece', 'Prix €', 'w-20']].map(([k, label, w]) => (
                        <label key={k} className="flex flex-col text-[10px]" style={{ color: 'var(--f-muted)' }}>{label}
                          <input type="number" step="0.01" min="0" value={l[k]} onChange={e => majLigne(l.id, { [k]: e.target.value })} className={`${champ} ${w} text-right`} style={champStyle} />
                        </label>
                      ))}
                    </>
                  )}
                  {l.statut === 'erreur' && (
                    <button onClick={() => relire(l)} disabled={enCours} className="text-xs px-2 py-1 rounded border"
                      style={{ borderColor: 'var(--f-accent)', color: 'var(--f-accent)', opacity: enCours ? 0.5 : 1 }}>Réessayer</button>
                  )}
                  <button onClick={() => { URL.revokeObjectURL(l.apercu); setLignes(x => x.filter(y => y.id !== l.id)) }} title="Retirer cette ligne" aria-label="Retirer cette ligne" style={{ color: 'var(--f-danger)' }}>
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-3 px-5 py-3 border-t" style={{ borderColor: 'var(--f-border)', background: 'var(--f-sidebar)' }}>
          <span className="text-xs mr-auto" style={{ color: 'var(--f-muted)' }}>
            {nb(pretes.length, 'relevé')} prêt{s(pretes.length)} sur {nb(lignes.length, 'photo')}
          </span>
          <button onClick={ajouter} disabled={enCours || !pretes.length} className="px-4 py-2 rounded-lg text-sm font-semibold"
            style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)', opacity: enCours || !pretes.length ? 0.5 : 1 }}>
            Ajouter {pretes.length > 1 ? `${pretes.length} relevés` : 'le relevé'}
          </button>
        </footer>
    </section>
  )
}

export default ImportReleves
