import { useEffect, useState } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import { supabase } from '../../../supabase'
import { euros } from '../../../utils/montant'
import { styleChamp, styleLibelle } from '../facturation'
import { calculerType, calculerInsert, piecesAchetees, cleType } from './calculs'

// Calcul rapide : « j'ai acheté ça, à combien je le revends, et combien me doit chaque client ? »
// Rien n'est enregistré en base : la saisie reste dans ce navigateur (effaçable d'un clic).
const CLE = 'fumoir-calcul-rapide'
const VIDE = { achats: [], ventes: [], inserts: {}, seances: {}, fume: true, enLigne: false }
const id = () => Math.random().toString(36).slice(2, 9)

function Bloc({ titre, aide, children, action }) {
  return (
    <section className="rounded-xl border p-4 flex flex-col gap-3" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--f-accent)' }}>{titre}</p>
          {aide && <p className="text-xs mt-1" style={{ color: 'var(--f-text)' }}>{aide}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

const boutonAjout = 'text-xs px-3 py-1.5 rounded-lg font-medium border inline-flex items-center gap-1 whitespace-nowrap hover:bg-[var(--f-hover)]'
const styleAjout = { borderColor: 'var(--f-accent)', color: 'var(--f-accent)' }
const champNombre = { ...styleChamp, textAlign: 'right' }

function Champ({ label, children, className = '' }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span style={{ ...styleLibelle, fontSize: '0.6rem' }}>{label}</span>
      {children}
    </label>
  )
}

function CalculRapide() {
  const [d, setD] = useState(null)
  const [s, setS] = useState(() => {
    try { return { ...VIDE, ...JSON.parse(localStorage.getItem(CLE)) } } catch { return VIDE }
  })
  useEffect(() => { localStorage.setItem(CLE, JSON.stringify(s)) }, [s])
  const maj = (cle, v) => setS(prev => ({ ...prev, [cle]: typeof v === 'function' ? v(prev[cle]) : v }))

  useEffect(() => {
    Promise.all([
      supabase.from('morceaux').select('*').order('nom'),
      supabase.from('categories').select('id, nom, marge, accompagnement'),
      supabase.from('frais_variables_profil').select('*'),
      supabase.from('observations_marche').select('morceau_id, poids_g, prix_kg'),
      supabase.from('config_calculateur').select('*'),
      supabase.from('inserts').select('*').order('nom'),
    ]).then(([m, c, f, o, cfg, ins]) => setD({
      morceaux: m.data || [], categories: c.data || [], frais: f.data || [],
      observations: o.data || [], config: cfg.data || [], inserts: ins.data || [],
    }))
  }, [])

  // Séances de fumoir : chaque produit est rattaché à une séance (ex. 1 = poisson, 2 = viande) ;
  // le coût d'une séance se partage entre ses pièces (celles des ventes s'il y en a, sinon tout ce qui a été acheté)
  const lignesVentes = s.ventes.flatMap(v => v.lignes)
  const cles = [...new Set(s.achats.filter(a => a.morceauId).map(cleType))]
  const seanceDe = cle => (s.seances || {})[cle] || '1'
  const nbPieces = cle => (s.ventes.length
    ? lignesVentes.filter(l => l.morceauId === cle).reduce((n, l) => n + (parseInt(l.qte) || 0), 0)
    : piecesAchetees(s.achats, cle).length)
  const piecesParSeance = {}
  for (const cle of cles) piecesParSeance[seanceDe(cle)] = (piecesParSeance[seanceDe(cle)] || 0) + nbPieces(cle)
  const options = { fume: s.fume, enLigne: s.enLigne, piecesSeance: 1 }
  const types = d ? cles.map(cle => ({ id: cle, ...calculerType(cle, s.achats, d, { ...options, piecesSeance: piecesParSeance[seanceDe(cle)] || 1 }) })).filter(x => x.nom) : []

  const insertsUtilises = [...new Set(lignesVentes.map(l => l.insertId).filter(Boolean))]
  const prixInsert = iid => (d ? calculerInsert(d.inserts.find(i => i.id === iid), s.inserts[iid], d, options) : null)

  if (!d) return <p className="text-sm" style={{ color: 'var(--f-muted)' }}>Chargement…</p>

  const majAchat = (aid, cle, v) => maj('achats', l => l.map(a => (a.id === aid ? { ...a, [cle]: v } : a)))
  const majVente = (vid, fn) => maj('ventes', l => l.map(v => (v.id === vid ? fn(v) : v)))
  const majLigne = (vid, lid, cle, v) => majVente(vid, vente => ({ ...vente, lignes: vente.lignes.map(l => (l.id === lid ? { ...l, [cle]: v } : l)) }))
  const ligneVente = l => {
    const t = types.find(x => x.id === l.morceauId)
    const ins = l.insertId ? prixInsert(l.insertId) : null
    const qte = parseInt(l.qte) || 0
    if (!t) return { prix: 0, benefice: 0, temps: 0 }
    return {
      prix: (t.prix + (ins?.prix || 0)) * qte,
      benefice: (t.benefice + (ins?.benefice || 0)) * qte,
      temps: (t.temps + (ins?.temps || 0)) * qte,
    }
  }
  const tauxHoraire = parseFloat(d.config.find(c => c.cle === 'taux_horaire')?.valeur) || 0

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-medium" style={{ color: 'var(--f-heading)' }}>Calcul rapide</h2>
        <button onClick={() => { if (confirm('Tout effacer (achats et ventes) ?')) setS(VIDE) }}
          className="text-xs px-3 py-1.5 rounded-lg border hover:bg-[var(--f-hover)]" style={{ borderColor: 'var(--f-border)', color: 'var(--f-text)' }}>
          Tout effacer
        </button>
      </div>
      <p className="text-sm -mt-2" style={{ color: 'var(--f-text)' }}>
        Entrez ce que vous venez d'acheter : le prix de revente de chaque pièce s'affiche, avec vos réglages (temps, méthode, marge).
        Ajoutez vos clients pour avoir le total de chacun. Rien n'est enregistré dans le site.
      </p>

      {/* Réglages du calcul */}
      <div className="flex flex-wrap gap-x-5 gap-y-2 items-center text-sm" style={{ color: 'var(--f-text)' }}>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={s.fume} onChange={e => maj('fume', e.target.checked)} /> Fumé au fumoir
        </label>
        <label className="flex flex-wrap items-center gap-2 max-w-full">
          Paiement
          <select value={s.enLigne ? 'ligne' : 'direct'} onChange={e => maj('enLigne', e.target.value === 'ligne')} style={{ ...styleChamp, width: 'auto', maxWidth: '100%' }}>
            <option value="direct">Espèces / Wero (sans frais)</option>
            <option value="ligne">Carte sur le site (frais de paiement)</option>
          </select>
        </label>
      </div>

      {/* 1. Achats */}
      <Bloc titre="1. Mes achats" aide="Un article = une ligne du ticket. « Précision » (facultatif) sépare deux qualités d'un même produit, ex. « IGP » et « 1er choix ». « Pièces » : un saumon entier donne 2 filets, un lot de 2 magrets donne 2 magrets. Prix normal : seulement si c'était en promo."
        action={(
          <button className={boutonAjout} style={styleAjout}
            onClick={() => maj('achats', l => [...l, { id: id(), morceauId: l.at(-1)?.morceauId || '', precision: l.at(-1)?.precision || '', qte: '1', paye: '', normal: '', pieces: '1' }])}>
            <Plus size={14} /> Ajouter
          </button>
        )}>
        {s.achats.length === 0 && <p className="text-sm" style={{ color: 'var(--f-muted)' }}>Aucun achat pour l'instant.</p>}
        {s.achats.map(a => (
          <div key={a.id} className="grid gap-2 items-end grid-cols-4 sm:grid-cols-[1fr_110px_56px_84px_84px_60px_28px] pb-2 sm:pb-0 border-b sm:border-0" style={{ borderColor: 'var(--f-border)' }}>
            <Champ label="Produit" className="col-span-3 sm:col-span-1">
              <select value={a.morceauId} onChange={e => majAchat(a.id, 'morceauId', e.target.value)} style={styleChamp}>
                <option value="">Choisir…</option>
                {d.morceaux.map(m => <option key={m.id} value={m.id}>{m.nom}</option>)}
              </select>
            </Champ>
            {/* Croix : à côté du produit sur téléphone, en fin de ligne sur ordinateur */}
            <button onClick={() => maj('achats', l => l.filter(x => x.id !== a.id))} aria-label="Retirer" title="Retirer"
              className="pb-2 justify-self-end sm:order-last" style={{ color: 'var(--f-danger)' }}><X size={16} /></button>
            <Champ label="Précision" className="col-span-4 sm:col-span-1">
              <input value={a.precision || ''} onChange={e => majAchat(a.id, 'precision', e.target.value)} placeholder="facultatif" style={styleChamp} />
            </Champ>
            <Champ label="Qté"><input inputMode="numeric" value={a.qte} onChange={e => majAchat(a.id, 'qte', e.target.value)} style={champNombre} /></Champ>
            <Champ label="Payé (€)"><input inputMode="decimal" value={a.paye} onChange={e => majAchat(a.id, 'paye', e.target.value)} placeholder="0,00" style={champNombre} /></Champ>
            <Champ label="Normal (€)"><input inputMode="decimal" value={a.normal} onChange={e => majAchat(a.id, 'normal', e.target.value)} placeholder={a.paye || 'si promo'} style={champNombre} /></Champ>
            <Champ label="Pièces"><input inputMode="numeric" value={a.pieces} onChange={e => majAchat(a.id, 'pieces', e.target.value)} style={champNombre} /></Champ>
          </div>
        ))}
      </Bloc>

      {/* 2. Prix de revente */}
      {types.length > 0 && (
        <Bloc titre="2. Prix de revente" aide={`Calculé sur le prix normal (vos promos ne profitent pas au client). Bénéfice = ce qu'il reste une fois tout payé, votre temps compris (${tauxHoraire} €/h).${s.fume ? ' Séance : les produits fumés ensemble (ex. 1 = poisson, 2 = viande) se partagent le coût du fumoir.' : ''}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr>{['Produit', ...(s.fume ? ['Séance'] : []), 'Pièces', 'Payé / pièce', 'Normal / pièce', 'Revente', 'Bénéfice'].map((h, i) => (
                  <th key={h} className={`px-2 py-1.5 text-xs font-semibold uppercase ${i ? 'text-right' : 'text-left'}`} style={{ color: 'var(--f-muted)', borderBottom: '1px solid var(--f-border)' }}>{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {types.map(t => (
                  <tr key={t.id} style={{ borderBottom: '1px solid var(--f-border)' }}>
                    <td className="px-2 py-2" style={{ color: 'var(--f-heading)' }}>{t.nom}</td>
                    {s.fume && (
                      <td className="px-2 py-2 text-right">
                        <select value={seanceDe(t.id)} onChange={e => maj('seances', o => ({ ...(o || {}), [t.id]: e.target.value }))} aria-label={`Séance de ${t.nom}`}
                          style={{ ...styleChamp, width: 'auto', padding: '2px 6px' }}>
                          {[1, 2, 3, 4].map(n => <option key={n} value={String(n)}>{n}</option>)}
                        </select>
                      </td>
                    )}
                    <td className="px-2 py-2 text-right" style={{ color: 'var(--f-text)' }}>{t.nb}</td>
                    <td className="px-2 py-2 text-right whitespace-nowrap" style={{ color: 'var(--f-text)' }}>{euros(t.coutPaye)}</td>
                    <td className="px-2 py-2 text-right whitespace-nowrap" style={{ color: 'var(--f-text)' }}>{euros(t.coutNormal)}</td>
                    <td className="px-2 py-2 text-right whitespace-nowrap font-bold" style={{ color: 'var(--f-accent)' }}>{euros(t.prix)}</td>
                    <td className="px-2 py-2 text-right whitespace-nowrap" style={{ color: 'var(--f-heading)' }}>{euros(t.benefice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {s.fume && (
            <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
              {Object.entries(piecesParSeance).sort().map(([n, nb]) => `Séance ${n} : ${nb} pièce${nb > 1 ? 's' : ''}`).join(' · ')}
            </p>
          )}
        </Bloc>
      )}

      {/* 3. Ventes par client */}
      {types.length > 0 && (
        <Bloc titre="3. Mes ventes" aide="Un bloc par client : ce qu'il prend, avec ou sans insert."
          action={(
            <button className={boutonAjout} style={styleAjout}
              onClick={() => maj('ventes', l => [...l, { id: id(), client: '', lignes: [{ id: id(), morceauId: types[0].id, insertId: '', qte: '1' }] }])}>
              <Plus size={14} /> Client
            </button>
          )}>
          {s.ventes.length === 0 && <p className="text-sm" style={{ color: 'var(--f-muted)' }}>Aucun client pour l'instant.</p>}
          {s.ventes.map(v => {
            const calc = v.lignes.map(ligneVente)
            const total = calc.reduce((t, c) => t + c.prix, 0)
            const benefice = calc.reduce((t, c) => t + c.benefice, 0)
            const temps = calc.reduce((t, c) => t + c.temps, 0)
            return (
              <div key={v.id} className="rounded-lg border p-3 flex flex-col gap-2" style={{ borderColor: 'var(--f-border)', background: 'var(--f-bg)' }}>
                <div className="flex gap-2 items-center">
                  <input value={v.client} onChange={e => majVente(v.id, x => ({ ...x, client: e.target.value }))} placeholder="Nom du client"
                    style={{ ...styleChamp, fontWeight: 600 }} />
                  <button onClick={() => { if (confirm(`Retirer ${v.client || 'ce client'} ?`)) maj('ventes', l => l.filter(x => x.id !== v.id)) }}
                    aria-label="Retirer le client" title="Retirer le client" style={{ color: 'var(--f-danger)' }}><Trash2 size={16} /></button>
                </div>
                {v.lignes.map((l, i) => (
                  <div key={l.id} className="grid gap-2 items-end grid-cols-[1fr_56px_28px] sm:grid-cols-[1fr_1fr_56px_80px_28px]">
                    <Champ label="Produit" className="col-span-3 sm:col-span-1">
                      <select value={l.morceauId} onChange={e => majLigne(v.id, l.id, 'morceauId', e.target.value)} style={styleChamp}>
                        {types.map(t => <option key={t.id} value={t.id}>{t.nom}</option>)}
                      </select>
                    </Champ>
                    <Champ label="Insert">
                      <select value={l.insertId} onChange={e => majLigne(v.id, l.id, 'insertId', e.target.value)} style={styleChamp}>
                        <option value="">Aucun</option>
                        {d.inserts.map(ins => <option key={ins.id} value={ins.id}>{ins.nom}</option>)}
                      </select>
                    </Champ>
                    <Champ label="Qté"><input inputMode="numeric" value={l.qte} onChange={e => majLigne(v.id, l.id, 'qte', e.target.value)} style={champNombre} /></Champ>
                    <p className="hidden sm:block text-sm font-semibold text-right pb-1.5 whitespace-nowrap" style={{ color: 'var(--f-heading)' }}>{euros(calc[i].prix)}</p>
                    <button onClick={() => majVente(v.id, x => ({ ...x, lignes: x.lignes.filter(y => y.id !== l.id) }))} aria-label="Retirer la ligne" title="Retirer la ligne"
                      className="pb-2 justify-self-end" style={{ color: 'var(--f-danger)' }}><X size={16} /></button>
                  </div>
                ))}
                <button className={`${boutonAjout} self-start`} style={{ borderColor: 'var(--f-border)', color: 'var(--f-text)' }}
                  onClick={() => majVente(v.id, x => ({ ...x, lignes: [...x.lignes, { id: id(), morceauId: x.lignes.at(-1)?.morceauId || types[0].id, insertId: '', qte: '1' }] }))}>
                  <Plus size={14} /> Produit
                </button>
                <div className="flex flex-wrap justify-between gap-2 pt-2 border-t text-sm" style={{ borderColor: 'var(--f-border)' }}>
                  <span style={{ color: 'var(--f-text)' }}>Bénéfice : <strong style={{ color: 'var(--f-heading)' }}>{euros(benefice)}</strong>
                    {' '}· avec votre temps : <strong style={{ color: 'var(--f-heading)' }}>{euros(benefice + (temps / 60) * tauxHoraire)}</strong></span>
                  <span className="font-bold text-base" style={{ color: 'var(--f-accent)' }}>À payer : {euros(total)}</span>
                </div>
              </div>
            )
          })}

          {/* Stock : vendu plus que ce qui a été acheté ? */}
          {s.ventes.length > 0 && types.map(t => {
            const vendues = lignesVentes.filter(l => l.morceauId === t.id).reduce((n, l) => n + (parseInt(l.qte) || 0), 0)
            const reste = piecesAchetees(s.achats, t.id).length - vendues
            return reste !== 0 && (
              <p key={t.id} className="text-xs" style={{ color: reste < 0 ? 'var(--f-danger)' : 'var(--f-muted)' }}>
                {t.nom} : {reste < 0 ? `${-reste} vendu(s) de plus que ce que vous avez acheté` : `il vous en reste ${reste}`}
              </p>
            )
          })}
        </Bloc>
      )}

      {/* Inserts utilisés : coût réel */}
      {insertsUtilises.length > 0 && (
        <Bloc titre="Inserts" aide="Coût réel de chaque insert utilisé : en euros, ou en grammes × prix au kilo (ex. 100 g de foie gras à 62,90 €/kg). 0 si ça ne vous a rien coûté.">
          {insertsUtilises.map(iid => {
            const ins = d.inserts.find(i => i.id === iid)
            const r = s.inserts[iid] || { cout: String(ins?.cout_achat ?? ''), grammes: '', prixKg: '' }
            const majIns = (cle, v) => maj('inserts', o => ({ ...o, [iid]: { ...r, [cle]: v } }))
            const p = prixInsert(iid)
            return (
              <div key={iid} className="grid gap-2 items-end grid-cols-3 sm:grid-cols-[1fr_90px_80px_90px_90px]">
                <p className="col-span-3 sm:col-span-1 text-sm font-medium pb-1.5" style={{ color: 'var(--f-heading)' }}>{ins?.nom}</p>
                <Champ label="Coût (€)"><input inputMode="decimal" value={r.grammes && r.prixKg ? p.cout.toFixed(2) : r.cout} disabled={!!(r.grammes && r.prixKg)}
                  onChange={e => majIns('cout', e.target.value)} style={champNombre} /></Champ>
                <Champ label="ou grammes"><input inputMode="numeric" value={r.grammes} onChange={e => majIns('grammes', e.target.value)} style={champNombre} /></Champ>
                <Champ label="× prix/kg"><input inputMode="decimal" value={r.prixKg} onChange={e => majIns('prixKg', e.target.value)} style={champNombre} /></Champ>
                <p className="text-sm font-bold text-right pb-1.5 whitespace-nowrap" style={{ color: 'var(--f-accent)' }}>+ {euros(p.prix)}</p>
              </div>
            )
          })}
        </Bloc>
      )}
    </div>
  )
}

export default CalculRapide
