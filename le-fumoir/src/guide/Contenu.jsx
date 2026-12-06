import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { AlertTriangle, ChevronDown, Lightbulb, PackageCheck, Sparkles, X } from 'lucide-react'
import { slugifier } from './catalogue'

// Rendu Markdown aux couleurs du site
const composants = {
  h3: ({ children }) => <h3 className="text-base font-semibold mt-3 mb-0.5 pl-3 border-l-[3px]" style={{ color: 'var(--f-heading)', borderColor: 'var(--f-accent)' }}>{children}</h3>,
  p: ({ children }) => <p className="leading-relaxed">{children}</p>,
  strong: ({ children }) => <strong style={{ color: 'var(--f-heading)' }}>{children}</strong>,
  ul: ({ children }) => <ul className="flex flex-col gap-1.5 pl-5 list-disc marker:text-[var(--f-accent)]">{children}</ul>,
  ol: ({ children }) => <ol className="flex flex-col gap-1.5 pl-5 list-decimal marker:text-[var(--f-accent)] marker:font-bold">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  a: ({ href, children }) => href?.startsWith('/')
    ? <Link to={href} style={{ color: 'var(--f-accent)' }} className="underline underline-offset-2">{children}</Link>
    : <a href={href} target="_blank" rel="noreferrer" style={{ color: 'var(--f-accent)' }} className="underline underline-offset-2">{children}</a>,
  img: ({ src, alt }) => (
    <span className="my-2 flex flex-col gap-2">
      <img src={src} alt={alt} loading="lazy" className="max-w-full max-h-[560px] mx-auto rounded-xl border" style={{ borderColor: 'var(--f-border)' }} />
      {alt && <span className="text-xs text-center" style={{ color: 'var(--f-muted)' }}>{alt}</span>}
    </span>
  ),
  blockquote: ({ children }) => (
    <div className="flex gap-3 rounded-xl px-4 py-3 my-1" style={{ background: 'color-mix(in srgb, var(--f-amber) 10%, transparent)', border: '1px solid color-mix(in srgb, var(--f-amber) 30%, transparent)' }}>
      <Lightbulb size={18} className="shrink-0 mt-0.5" style={{ color: 'var(--f-amber)' }} />
      <div className="flex flex-col gap-1 [&_p]:m-0">{children}</div>
    </div>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto rounded-xl border my-1" style={{ borderColor: 'var(--f-border)' }}>
      <table className="w-full text-sm border-collapse">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="text-left px-3 py-2 text-xs uppercase tracking-wider whitespace-nowrap" style={{ background: 'var(--f-sidebar)', color: 'var(--f-muted)' }}>{children}</th>,
  td: ({ children }) => <td className="px-3 py-2 border-t align-top" style={{ borderColor: 'var(--f-border)' }}>{children}</td>,
}

// Étapes numérotées « 1. **…** » : pastilles numérotées bien visibles (compteur CSS, toujours juste)
const composantsPasAPas = {
  ...composants,
  ol: ({ children }) => <ol className="flex flex-col gap-3 pl-0 list-none [counter-reset:etape]">{children}</ol>,
  li: ({ children }) => (
    <li className="flex gap-3 items-start [counter-increment:etape]">
      <span className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold before:content-[counter(etape)]" style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)' }} />
      <div className="pt-0.5 leading-relaxed flex-1 [&_p]:m-0">{children}</div>
    </li>
  ),
}

function Md({ texte, pasAPas = false }) {
  return <div className="flex flex-col gap-3"><ReactMarkdown remarkPlugins={[remarkGfm]} components={pasAPas ? composantsPasAPas : composants}>{texte}</ReactMarkdown></div>
}

function QuestionsFrequentes({ texte }) {
  // Une question = une ligne entièrement en gras ; la réponse = tout ce qui suit jusqu'à la question suivante
  const questions = []
  for (const ligne of texte.split(/\r?\n/)) {
    const q = ligne.match(/^\s*\*\*([^*]+)\*\*\s*$/)
    if (q) questions.push({ q: q[1], r: '' })
    else if (questions.length) questions[questions.length - 1].r += ligne + '\n'
  }
  questions.forEach(x => { x.r = x.r.trim() })
  const [ouverte, setOuverte] = useState(null)
  return (
    <div className="flex flex-col gap-2">
      {questions.map((x, i) => (
        <div key={i} className="rounded-xl border" style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)' }}>
          <button onClick={() => setOuverte(ouverte === i ? null : i)} aria-expanded={ouverte === i}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left font-medium" style={{ color: 'var(--f-heading)' }}>
            {x.q}
            <ChevronDown size={18} className="shrink-0 transition-transform" style={{ color: 'var(--f-muted)', transform: ouverte === i ? 'rotate(180deg)' : 'none' }} />
          </button>
          {ouverte === i && <div className="px-4 pb-4 text-sm" style={{ color: 'var(--f-text)' }}><Md texte={x.r} /></div>}
        </div>
      ))}
    </div>
  )
}

// Découpe le texte en sections « ## Titre » et donne à chacune son style
function decouper(corps) {
  const morceaux = corps.split(/\r?\n(?=##\s)/)
  return morceaux.map((m, i) => {
    const titre = m.match(/^##\s+(.+)$/m)?.[1]?.trim()
    return { id: titre ? slugifier(titre) : `intro-${i}`, titre, texte: titre ? m.replace(/^##\s+.+\r?\n?/, '').trim() : m.trim() }
  }).filter(s => s.texte || s.titre)
}

// Petit calculateur : poids de départ → poids à atteindre pour 30 % et 40 % de perte
function CalculateurPerte() {
  const [poids, setPoids] = useState('')
  const p = parseFloat(String(poids).replace(',', '.'))
  const ok = p > 0
  const g = x => `${Math.round(x)} g`
  return (
    <div className="rounded-xl p-4 my-3 flex flex-col gap-3" style={{ background: 'color-mix(in srgb, var(--f-accent) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--f-accent) 35%, transparent)' }}>
      <label className="flex flex-wrap items-center gap-3 font-medium" style={{ color: 'var(--f-heading)' }}>
        Poids de départ :
        <span className="flex items-center gap-2">
          <input type="number" inputMode="decimal" min="0" value={poids} onChange={e => setPoids(e.target.value)} placeholder="500"
            className="w-28 rounded-lg px-3 py-2 border text-base" style={{ background: 'var(--f-bg)', borderColor: 'var(--f-border)', color: 'var(--f-heading)' }} />
          g
        </span>
      </label>
      <div className="grid grid-cols-2 gap-3">
        {[['Très moelleuse', '30 %', 0.7], ['Très sèche', '40 %', 0.6]].map(([nom, perte, k]) => (
          <div key={nom} className="rounded-lg px-3 py-2.5 border" style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)' }}>
            <p className="text-xs uppercase tracking-wider" style={{ color: 'var(--f-muted)' }}>{nom} · {perte} de perte</p>
            <p className="text-2xl font-bold" style={{ color: ok ? 'var(--f-accent)' : 'var(--f-muted)' }}>{ok ? g(p * k) : '—'}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// « - **Nom** précision : durée, détail » → { nom, duree, detail }
function lireItems(texte) {
  return texte.split(/\r?\n/).filter(l => /^\s*-\s+/.test(l)).map(l => {
    const brut = l.replace(/^\s*-\s+/, '')
    const i = brut.indexOf(' : ')
    const [duree, ...detail] = (i >= 0 ? brut.slice(i + 3) : '').split(/,\s*/)
    return { nom: i >= 0 ? brut.slice(0, i) : brut, duree, detail: detail.join(', ') }
  })
}

// Cartes de familles : au clic, une fenêtre s'ouvre par-dessus la page avec les aliments et leurs durées
function FamillesDurees({ familles, mode = 'durees' }) {
  const melanges = mode === 'melanges'
  const [ouverte, setOuverte] = useState(null) // famille affichée dans la fenêtre
  const [visible, setVisible] = useState(false) // pour l'animation d'entrée / de sortie
  const liste = familles.map(f => {
    const [, emoji, nom] = f.titre.match(/^(\p{Extended_Pictographic}️?)\s*(.+)$/u) || [null, '', f.titre]
    const items = lireItems(f.texte).map(x => {
      if (!melanges) return x
      // « - **Nom** : ingrédient, ingrédient — Résultat » → étiquettes d'ingrédients + résultat
      const reste = [x.duree, x.detail].filter(Boolean).join(', ')
      const [ingr, resultat = ''] = reste.split(' — ')
      return { nom: x.nom, ingredients: ingr.split(/,\s*/).filter(Boolean), resultat: resultat.trim() }
    })
    const notes = f.texte.split(/\r?\n/).filter(l => l.trim() && !/^\s*-\s+/.test(l)).join('\n')
    return { cle: f.titre, emoji, nom, items, notes }
  })
  const active = liste.find(f => f.cle === ouverte)

  const ouvrir = cle => { setOuverte(cle); requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true))) }
  const fermer = () => { setVisible(false); setTimeout(() => setOuverte(null), 250) }

  // Échap pour fermer, et la page derrière ne défile plus tant que la fenêtre est ouverte
  useEffect(() => {
    if (!ouverte) return
    const touche = e => { if (e.key === 'Escape') fermer() }
    document.addEventListener('keydown', touche)
    const avant = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', touche); document.body.style.overflow = avant }
  }, [ouverte])

  return (
    <div className="flex flex-col">
      <p className="text-sm mb-3" style={{ color: 'var(--f-muted)' }}>{melanges ? 'Choisissez une pièce pour voir les mélanges.' : 'Choisissez une famille pour voir les durées.'}</p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {liste.map(f => (
          <button key={f.cle} type="button" onClick={() => ouvrir(f.cle)}
            className="group text-left rounded-2xl p-4 border transition-all duration-300 hover:-translate-y-0.5 hover:border-[color-mix(in srgb, var(--f-accent) 60%, transparent)] hover:shadow-[0_10px_30px_-12px_color-mix(in srgb, var(--f-accent) 50%, transparent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--f-accent)]"
            style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
            <span className="block text-3xl mb-3 transition-transform duration-300 group-hover:scale-110 origin-left">{f.emoji}</span>
            <span className="block font-semibold leading-tight" style={{ color: 'var(--f-heading)' }}>{f.nom}</span>
            <span className="block text-xs mt-1" style={{ color: 'var(--f-muted)' }}>
              {f.items.length} {melanges ? 'mélange' : 'aliment'}{f.items.length > 1 ? 's' : ''}
            </span>
          </button>
        ))}
      </div>

      {/* Fenêtre par-dessus la page : fond assombri + panneau qui apparaît en fondu avec un léger zoom */}
      {active && (
        <div role="dialog" aria-modal="true" aria-label={active.nom} onClick={fermer}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 transition-all duration-300"
          style={{ background: visible ? 'rgba(10,7,5,0.7)' : 'rgba(10,7,5,0)', backdropFilter: visible ? 'blur(6px)' : 'blur(0px)' }}>
          <div onClick={e => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl border p-6 md:p-8 transition-all duration-300 ease-out"
            style={{
              background: 'linear-gradient(180deg, var(--f-fenetre) 0%, var(--f-card) 45%)',
              borderColor: 'color-mix(in srgb, var(--f-accent) 45%, transparent)',
              boxShadow: '0 30px 80px -20px rgba(0,0,0,0.8), 0 0 0 1px color-mix(in srgb, var(--f-accent) 8%, transparent)',
              opacity: visible ? 1 : 0,
              transform: visible ? 'scale(1) translateY(0)' : 'scale(0.94) translateY(12px)',
            }}>
            <button type="button" onClick={fermer} aria-label="Fermer"
              className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:bg-[var(--f-hover)]"
              style={{ color: 'var(--f-muted)' }}>
              <X size={20} />
            </button>
            <div className="flex items-center gap-4 mb-6 pr-10">
              <span className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0" style={{ background: 'color-mix(in srgb, var(--f-accent) 14%, transparent)' }}>{active.emoji}</span>
              <div>
                <h3 className="text-2xl font-semibold leading-tight" style={{ color: 'var(--f-heading)' }}>{active.nom}</h3>
                <p className="text-sm" style={{ color: 'var(--f-muted)' }}>{melanges ? "Idées de mélanges d'épices" : 'Durées de fumage à froid'}</p>
              </div>
            </div>
            {melanges ? (
              <ul className="flex flex-col gap-3">
                {active.items.map(x => (
                  <li key={x.nom} className="rounded-2xl p-4 border" style={{ background: 'var(--f-hover)', borderColor: 'var(--f-border)' }}>
                    <p className="text-base font-semibold [&_p]:m-0 [&_p]:inline [&_strong]:font-semibold" style={{ color: 'var(--f-heading)' }}><Md texte={x.nom} /></p>
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {x.ingredients.map(i => (
                        <span key={i} className="text-xs px-2.5 py-1 rounded-full" style={{ background: 'color-mix(in srgb, var(--f-accent) 12%, transparent)', color: 'var(--f-etiquette)', border: '1px solid color-mix(in srgb, var(--f-accent) 25%, transparent)' }}>{i}</span>
                      ))}
                    </div>
                    {x.resultat && <p className="text-sm mt-2.5 italic" style={{ color: 'var(--f-muted)' }}>{x.resultat}</p>}
                  </li>
                ))}
              </ul>
            ) : (
            <ul className="flex flex-col">
              {active.items.map(x => (
                <li key={x.nom} className="py-3.5 border-b last:border-b-0" style={{ borderColor: 'var(--f-border)' }}>
                  <div className="flex items-baseline gap-3">
                    <span className="text-base [&_p]:m-0 [&_p]:inline" style={{ color: 'var(--f-heading)' }}><Md texte={x.nom} /></span>
                    <span className="flex-1 border-b border-dotted -translate-y-1" style={{ borderColor: 'var(--f-ligne)' }} />
                    {x.duree && <span className="whitespace-nowrap text-base font-semibold" style={{ color: 'var(--f-accent)' }}>{x.duree}</span>}
                  </div>
                  {x.detail && <p className="text-sm mt-1" style={{ color: 'var(--f-muted)' }}>{x.detail}</p>}
                </li>
              ))}
            </ul>
            )}
            {active.notes && <div className="text-sm mt-5 pt-4 border-t" style={{ color: 'var(--f-muted)', borderColor: 'var(--f-border)' }}><Md texte={active.notes} /></div>}
          </div>
        </div>
      )}
    </div>
  )
}

function Section({ s }) {
  const t = (s.titre || '').toLowerCase()
  const titre = s.titre && <h2 className="text-xl mb-3" style={{ color: 'var(--f-heading)' }}>{s.titre.replace(/^⚠\s*/, '')}</h2>
  const titreBloc = s.titre && (
    <h2 className="text-xl mb-4 pb-3 border-b flex items-center gap-2.5" style={{ color: 'var(--f-heading)', borderColor: 'var(--f-border)' }}>
      <span className="w-1.5 h-6 rounded-full shrink-0" style={{ background: 'var(--f-accent)' }} />{s.titre}
    </h2>
  )

  if (t === "l'essentiel") {
    return (
      <section id={s.id} className="rounded-2xl p-5 scroll-mt-20" style={{ background: 'linear-gradient(135deg, color-mix(in srgb, var(--f-accent) 16%, transparent), color-mix(in srgb, var(--f-accent) 4%, transparent))', border: '1px solid color-mix(in srgb, var(--f-accent) 35%, transparent)' }}>
        <p className="flex items-center gap-2 text-xs uppercase tracking-widest font-bold mb-2" style={{ color: 'var(--f-accent)' }}><Sparkles size={14} /> L'essentiel</p>
        <div className="text-base" style={{ color: 'var(--f-heading)' }}><Md texte={s.texte} /></div>
      </section>
    )
  }
  if (t.startsWith('⚠') || t === 'attention') {
    return (
      <section id={s.id} className="rounded-2xl p-5 scroll-mt-20" style={{ background: 'color-mix(in srgb, var(--f-danger) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--f-danger) 35%, transparent)' }}>
        <h2 className="flex items-center gap-2 text-xl mb-3" style={{ color: 'var(--f-soft-danger)' }}><AlertTriangle size={20} /> {s.titre.replace(/^⚠\s*/, '')}</h2>
        <Md texte={s.texte} />
      </section>
    )
  }
  if (t.startsWith("ce qu'il te faut") || t.startsWith("ce qu'il vous faut") || t.startsWith('ta liste de courses') || t.startsWith('votre liste de courses')) {
    return (
      <section id={s.id} className="rounded-2xl p-5 border scroll-mt-20" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
        <h2 className="flex items-center gap-2 text-xl mb-3" style={{ color: 'var(--f-heading)' }}><PackageCheck size={20} style={{ color: 'var(--f-accent)' }} /> {s.titre}</h2>
        <Md texte={s.texte} />
      </section>
    )
  }
  if (t === 'questions fréquentes') {
    return <section id={s.id} className="scroll-mt-20">{titre}<QuestionsFrequentes texte={s.texte} /></section>
  }
  if (!s.titre) return <section id={s.id} className="scroll-mt-20"><Md texte={s.texte} /></section>
  // « Les durées de fumage » : chaque famille (### …) devient une carte, en grille
  if (t.startsWith('les durées de fumage') || t === 'les mélanges') {
    const morceaux = s.texte.split(/\r?\n(?=###\s)/)
    const dernier = morceaux[morceaux.length - 1]
    const iNote = dernier.search(/\r?\n\r?\n>/)
    const note = iNote >= 0 ? dernier.slice(iNote).trim() : ''
    if (iNote >= 0) morceaux[morceaux.length - 1] = dernier.slice(0, iNote)
    const familles = morceaux.filter(m => m.trim().startsWith('###')).map(m => ({
      titre: m.match(/^###\s+(.+)$/m)[1].trim(),
      texte: m.replace(/^###\s+.+\r?\n?/, '').trim(),
    }))
    return (
      <section id={s.id} className="scroll-mt-20 flex flex-col gap-5">
        {titreBloc}
        <FamillesDurees familles={familles} mode={t === 'les mélanges' ? 'melanges' : 'durees'} />
        {note && <Md texte={note} />}
      </section>
    )
  }
  // {{calculateur-perte}} dans le texte : insère le petit calculateur de poids cible à cet endroit
  const [avant, apres] = s.texte.split('{{calculateur-perte}}')
  return (
    <section id={s.id} className="rounded-2xl p-5 md:p-6 border scroll-mt-20" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
      {titreBloc}
      <Md texte={avant} pasAPas={t === 'pas à pas'} />
      {apres !== undefined && <><CalculateurPerte />{apres.trim() && <Md texte={apres} />}</>}
    </section>
  )
}

// Sommaire cliquable en haut des pages longues : on va directement à la partie qui intéresse
function Sommaire({ sections }) {
  const liens = sections.filter(s => s.titre && s.titre.toLowerCase() !== "l'essentiel")
  if (liens.length < 4) return null
  const aller = (e, id) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
  return (
    <nav aria-label="Sur cette page" className="rounded-2xl px-5 py-4 border" style={{ borderColor: 'var(--f-border)' }}>
      <p className="text-xs uppercase tracking-widest font-bold mb-2.5" style={{ color: 'var(--f-muted)' }}>Sur cette page</p>
      <div className="flex flex-wrap gap-2">
        {liens.map(s => (
          <a key={s.id} href={`#${s.id}`} onClick={e => aller(e, s.id)}
            className="text-sm px-3 py-1.5 rounded-full border transition-colors hover:border-[var(--f-accent)]"
            style={{ borderColor: 'var(--f-border)', color: 'var(--f-heading)', background: 'var(--f-card)' }}>
            {s.titre.replace(/^⚠\s*/, '')}
          </a>
        ))}
      </div>
    </nav>
  )
}

export default function Contenu({ corps }) {
  return (
    <div className="flex flex-col gap-6 text-[15px]" style={{ color: 'var(--f-text)' }}>
      {(() => {
        const sections = decouper(corps)
        const iEssentiel = sections.findIndex(s => (s.titre || '').toLowerCase() === "l'essentiel")
        return sections.flatMap((s, i) => i === iEssentiel
          ? [<Section key={s.id} s={s} />, <Sommaire key="sommaire" sections={sections} />]
          : [<Section key={s.id} s={s} />])
      })()}
    </div>
  )
}
