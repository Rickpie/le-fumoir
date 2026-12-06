import { useState } from 'react'
import { Link } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { AlertTriangle, ChevronDown, Lightbulb, PackageCheck, Sparkles } from 'lucide-react'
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
  blockquote: ({ children }) => (
    <div className="flex gap-3 rounded-xl px-4 py-3 my-1" style={{ background: 'rgba(232,148,74,0.1)', border: '1px solid rgba(232,148,74,0.3)' }}>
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
      <span className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold before:content-[counter(etape)]" style={{ background: 'var(--f-accent)', color: '#fff' }} />
      <div className="pt-0.5 leading-relaxed flex-1 [&_p]:m-0">{children}</div>
    </li>
  ),
}

function Md({ texte, pasAPas = false }) {
  if (!pasAPas) return <div className="flex flex-col gap-3"><ReactMarkdown remarkPlugins={[remarkGfm]} components={composants}>{texte}</ReactMarkdown></div>
  return <div className="flex flex-col gap-3"><ReactMarkdown remarkPlugins={[remarkGfm]} components={composantsPasAPas}>{texte}</ReactMarkdown></div>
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
    <div className="rounded-xl p-4 my-3 flex flex-col gap-3" style={{ background: 'rgba(217,113,43,0.08)', border: '1px solid rgba(217,113,43,0.35)' }}>
      <label className="flex flex-wrap items-center gap-3 font-medium" style={{ color: 'var(--f-heading)' }}>
        Poids de départ :
        <span className="flex items-center gap-2">
          <input type="number" inputMode="decimal" min="0" value={poids} onChange={e => setPoids(e.target.value)} placeholder="500"
            className="w-28 rounded-lg px-3 py-2 border text-base" style={{ background: 'var(--f-bg, #1a1410)', borderColor: 'var(--f-border)', color: 'var(--f-heading)' }} />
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
    const i = brut.lastIndexOf(' : ')
    const [duree, ...detail] = (i >= 0 ? brut.slice(i + 3) : '').split(/,\s*/)
    return { nom: i >= 0 ? brut.slice(0, i) : brut, duree, detail: detail.join(', ') }
  })
}

// Cartes de familles : au clic, un encadré s'ouvre en douceur avec les aliments et leurs durées
function FamillesDurees({ familles }) {
  const [ouverte, setOuverte] = useState(null)
  const liste = familles.map(f => {
    const [, emoji, nom] = f.titre.match(/^(\p{Extended_Pictographic}️?)\s*(.+)$/u) || [null, '', f.titre]
    const items = lireItems(f.texte)
    const notes = f.texte.split(/\r?\n/).filter(l => l.trim() && !/^\s*-\s+/.test(l)).join('\n')
    return { cle: f.titre, emoji, nom, items, notes }
  })
  const active = liste.find(f => f.cle === ouverte)

  return (
    <div className="flex flex-col">
      <p className="text-sm mb-3" style={{ color: 'var(--f-muted)' }}>Choisissez une famille pour voir les durées.</p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {liste.map(f => {
          const actif = f.cle === ouverte
          return (
            <button key={f.cle} type="button" onClick={() => setOuverte(actif ? null : f.cle)} aria-expanded={actif}
              className="group relative text-left rounded-2xl p-4 border transition-all duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--f-accent)]"
              style={{
                background: actif ? 'linear-gradient(145deg, rgba(217,113,43,0.22), rgba(217,113,43,0.06))' : 'var(--f-card)',
                borderColor: actif ? 'rgba(217,113,43,0.7)' : 'var(--f-border)',
                boxShadow: actif ? '0 10px 30px -12px rgba(217,113,43,0.55)' : 'none',
              }}>
              <span className="block text-3xl mb-3 transition-transform duration-300 group-hover:scale-110 origin-left">{f.emoji}</span>
              <span className="block font-semibold leading-tight" style={{ color: 'var(--f-heading)' }}>{f.nom}</span>
              <span className="block text-xs mt-1" style={{ color: actif ? 'var(--f-accent)' : 'var(--f-muted)' }}>
                {f.items.length} aliment{f.items.length > 1 ? 's' : ''}
              </span>
              <ChevronDown size={16} className="absolute top-4 right-4 transition-transform duration-300"
                style={{ color: actif ? 'var(--f-accent)' : 'var(--f-muted)', transform: actif ? 'rotate(180deg)' : 'none' }} />
            </button>
          )
        })}
      </div>

      {/* Encadré : s'ouvre en glissant (grille 0fr → 1fr), le contenu apparaît en fondu */}
      <div className="grid transition-all duration-500 ease-out" style={{ gridTemplateRows: active ? '1fr' : '0fr', opacity: active ? 1 : 0, marginTop: active ? '1rem' : 0 }}>
        <div className="overflow-hidden">
          {active && (
            <div key={active.cle} className="rounded-2xl border p-5 md:p-6 animate-[apparition_0.4s_ease-out]"
              style={{ background: 'linear-gradient(180deg, rgba(217,113,43,0.08), var(--f-card) 40%)', borderColor: 'rgba(217,113,43,0.4)' }}>
              <div className="flex items-center gap-3 mb-5">
                <span className="text-3xl">{active.emoji}</span>
                <h3 className="text-xl font-semibold" style={{ color: 'var(--f-heading)' }}>{active.nom}</h3>
              </div>
              <ul className="grid sm:grid-cols-2 gap-x-10">
                {active.items.map(x => (
                  <li key={x.nom} className="py-3 border-b" style={{ borderColor: 'var(--f-border)' }}>
                    <div className="flex items-baseline gap-3">
                      <span className="text-[15px] [&_p]:m-0 [&_p]:inline" style={{ color: 'var(--f-heading)' }}><Md texte={x.nom} /></span>
                      <span className="flex-1 border-b border-dotted translate-y-[-4px]" style={{ borderColor: 'var(--f-border)' }} />
                      {x.duree && <span className="whitespace-nowrap font-semibold" style={{ color: 'var(--f-accent)' }}>{x.duree}</span>}
                    </div>
                    {x.detail && <p className="text-xs mt-1" style={{ color: 'var(--f-muted)' }}>{x.detail}</p>}
                  </li>
                ))}
              </ul>
              {active.notes && <div className="text-sm mt-4" style={{ color: 'var(--f-muted)' }}><Md texte={active.notes} /></div>}
            </div>
          )}
        </div>
      </div>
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
      <section id={s.id} className="rounded-2xl p-5 scroll-mt-20" style={{ background: 'linear-gradient(135deg, rgba(217,113,43,0.16), rgba(217,113,43,0.04))', border: '1px solid rgba(217,113,43,0.35)' }}>
        <p className="flex items-center gap-2 text-xs uppercase tracking-widest font-bold mb-2" style={{ color: 'var(--f-accent)' }}><Sparkles size={14} /> L'essentiel</p>
        <div className="text-base" style={{ color: 'var(--f-heading)' }}><Md texte={s.texte} /></div>
      </section>
    )
  }
  if (t.startsWith('⚠') || t === 'attention') {
    return (
      <section id={s.id} className="rounded-2xl p-5 scroll-mt-20" style={{ background: 'rgba(212,74,58,0.08)', border: '1px solid rgba(212,74,58,0.35)' }}>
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
  if (t.startsWith('les durées de fumage')) {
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
        <FamillesDurees familles={familles} />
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
