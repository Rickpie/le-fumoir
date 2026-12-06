import { useEffect, useState } from 'react'
import { Link, useParams, Navigate } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Beef, Fish, Wheat, Rocket, Clock, Flame, Trees, Hammer, Wrench, Sparkles, BookOpen, Check, ChevronRight } from 'lucide-react'
import SEO from '../components/SEO'
import Contenu from './Contenu'
import { PARCOURS, RESSOURCES, EXPRESS, LIENS_EXPRESS } from './catalogue'

// Tant que le guide est en maquette : pas d'indexation Google
const EN_MAQUETTE = true

const ICONES_PARCOURS = { viande: Beef, poisson: Fish, 'fromage-et-autres': Wheat }
const ICONES_RESSOURCES = [Flame, Trees, Hammer, Wrench, Sparkles, BookOpen]

function Fil({ elements }) {
  return (
    <nav className="flex items-center flex-wrap gap-1 text-xs" style={{ color: 'var(--f-muted)' }}>
      <Link to="/guide" className="hover:underline">Le guide</Link>
      {elements.map(([label, lien]) => (
        <span key={label} className="flex items-center gap-1">
          <ChevronRight size={12} />
          {lien ? <Link to={lien} className="hover:underline">{label}</Link> : <span style={{ color: 'var(--f-text)' }}>{label}</span>}
        </span>
      ))}
    </nav>
  )
}

// ── Accueil du guide ─────────────────────────────────────────────────────────
function AccueilGuide() {
  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-2">
        <p className="text-xs uppercase tracking-[0.2em] font-bold" style={{ color: 'var(--f-accent)' }}>Le guide</p>
        <h1 className="text-4xl md:text-5xl" style={{ color: 'var(--f-heading)' }}>Saler, fumer, sécher.</h1>
        <p className="max-w-2xl" style={{ color: 'var(--f-text)' }}>
          Ma méthode, étape par étape. Simple à suivre, sans jargon — et rien de ce qui n'a pas fait ses preuves.
        </p>
      </header>

      {/* Porte d'entrée débutant */}
      <Link to="/guide/express">
        <motion.div whileHover={{ y: -3 }} className="relative overflow-hidden rounded-3xl p-6 md:p-8 flex flex-col md:flex-row md:items-center gap-5"
          style={{ background: 'linear-gradient(135deg, var(--f-accent), #8f3f12)', color: '#fff' }}>
          <Rocket size={44} className="shrink-0" />
          <div className="flex-1">
            <p className="text-xs uppercase tracking-widest font-bold opacity-80">Débutant ? Commencez ici</p>
            <h2 className="text-2xl md:text-3xl">Votre première viande séchée</h2>
            <p className="opacity-90 text-sm mt-1">14 étapes à cocher · 30 minutes de travail · le reste, c'est de l'attente.</p>
          </div>
          <span className="self-start md:self-center flex items-center gap-2 font-semibold px-4 py-2 rounded-xl" style={{ background: 'rgba(0,0,0,0.2)' }}>
            C'est parti <ArrowRight size={18} />
          </span>
        </motion.div>
      </Link>

      {/* Parcours */}
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl" style={{ color: 'var(--f-heading)' }}>Choisissez ce que vous préparez</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {PARCOURS.map(p => {
            const Icone = ICONES_PARCOURS[p.id] || Flame
            return (
              <Link key={p.id} to={`/guide/${p.id}/${p.etapes[0].slug}`}>
                <motion.div whileHover={{ y: -3, borderColor: 'var(--f-accent)' }} className="h-full rounded-2xl border p-5 flex flex-col gap-3"
                  style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
                  <Icone size={28} style={{ color: 'var(--f-accent)' }} />
                  <h3 className="text-xl" style={{ color: 'var(--f-heading)' }}>{p.titre}</h3>
                  <p className="text-sm flex-1" style={{ color: 'var(--f-text)' }}>{p.accroche}</p>
                  <div className="flex flex-wrap gap-1">
                    {p.etapes.map((e, i) => (
                      <span key={e.slug} className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: 'var(--f-bg-subtle)', color: 'var(--f-muted)' }}>
                        {i + 1}. {e.court}
                      </span>
                    ))}
                  </div>
                </motion.div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Ressources */}
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl" style={{ color: 'var(--f-heading)' }}>Pour aller plus loin</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {RESSOURCES.map((r, i) => {
            const Icone = ICONES_RESSOURCES[i] || BookOpen
            return (
              <Link key={r.slug} to={`/guide/ressources/${r.slug}`}
                className="flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors hover:bg-white/5"
                style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
                <Icone size={20} style={{ color: 'var(--f-accent)' }} className="shrink-0" />
                <span className="flex-1 font-medium" style={{ color: 'var(--f-heading)' }}>{r.titre}</span>
                <ChevronRight size={16} style={{ color: 'var(--f-muted)' }} />
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}

// ── Page d'étape d'un parcours ───────────────────────────────────────────────
function PageEtape({ parcours, index }) {
  const etape = parcours.etapes[index]
  const precedente = parcours.etapes[index - 1]
  const suivante = parcours.etapes[index + 1]
  const lien = e => `/guide/${parcours.id}/${e.slug}`

  return (
    <div className="flex flex-col gap-6">
      <Fil elements={[[parcours.titre, lien(parcours.etapes[0])], [etape.court]]} />

      {/* Grand écran : étapes en colonne à gauche (restent visibles), texte à droite */}
      <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:gap-10">

      {/* Progression dans le parcours : une tuile par étape, bien visible */}
      <nav aria-label="Étapes" className="rounded-2xl border p-3 xl:w-60 xl:shrink-0 xl:sticky xl:top-6" style={{ background: '#231E17', borderColor: '#4A3B2A' }}>
        <p className="text-xs uppercase tracking-widest font-bold mb-2 px-1" style={{ color: 'var(--f-muted)' }}>
          {parcours.titre} · les {parcours.etapes.length} étapes
        </p>
        <ol className="flex flex-wrap gap-2 xl:flex-col">
          {parcours.etapes.map((e, i) => {
            const etat = i < index ? 'fait' : i === index ? 'actuel' : 'avenir'
            return (
              <li key={e.slug}>
                <Link to={lien(e)} aria-current={etat === 'actuel' ? 'step' : undefined}
                  className="flex items-center gap-2 rounded-xl border-2 pl-2 pr-3.5 py-2 text-sm font-semibold whitespace-nowrap xl:w-full transition-colors hover:border-[var(--f-accent)]"
                  style={etat === 'actuel'
                    ? { background: 'var(--f-accent)', borderColor: 'var(--f-accent)', color: '#fff' }
                    : { background: '#2E271E', borderColor: etat === 'fait' ? 'rgba(130,186,94,0.7)' : '#5A4630', color: 'var(--f-heading)' }}>
                  <span className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold"
                    style={etat === 'actuel'
                      ? { background: '#fff', color: 'var(--f-accent)' }
                      : etat === 'fait'
                        ? { background: 'var(--f-success)', color: '#fff' }
                        : { background: '#15130F', color: 'var(--f-heading)', border: '1px solid #5A4630' }}>
                    {etat === 'fait' ? <Check size={15} strokeWidth={3} /> : i + 1}
                  </span>
                  <span>{e.court}</span>
                </Link>
              </li>
            )
          })}
        </ol>
      </nav>

      <div className="flex flex-col gap-6 min-w-0 flex-1 xl:max-w-3xl">
      <header className="flex flex-col gap-2">
        <p className="text-xs uppercase tracking-widest font-bold" style={{ color: 'var(--f-accent)' }}>
          {parcours.titre} · Étape {index + 1} sur {parcours.etapes.length}
        </p>
        <h1 className="text-3xl md:text-4xl" style={{ color: 'var(--f-heading)' }}>{etape.titre}</h1>
        {etape.duree && (
          <p className="flex items-center gap-1.5 text-sm" style={{ color: 'var(--f-muted)' }}><Clock size={15} /> {etape.duree}</p>
        )}
      </header>

      <Contenu corps={etape.corps} />

      {/* Navigation entre étapes */}
      <nav className="grid sm:grid-cols-2 gap-3 pt-4 border-t" style={{ borderColor: 'var(--f-border)' }}>
        {precedente ? (
          <Link to={lien(precedente)} className="flex items-center gap-3 rounded-xl border px-4 py-3 hover:bg-white/5" style={{ borderColor: 'var(--f-border)' }}>
            <ArrowLeft size={18} style={{ color: 'var(--f-muted)' }} />
            <span><span className="block text-xs" style={{ color: 'var(--f-muted)' }}>Étape précédente</span><span style={{ color: 'var(--f-heading)' }}>{precedente.court}</span></span>
          </Link>
        ) : <span />}
        {suivante ? (
          <Link to={lien(suivante)} className="flex items-center justify-end gap-3 rounded-xl px-4 py-3 text-right" style={{ background: 'var(--f-accent)', color: '#fff' }}>
            <span><span className="block text-xs opacity-80">Étape suivante</span><span className="font-semibold">{suivante.court}</span></span>
            <ArrowRight size={18} />
          </Link>
        ) : (
          <Link to="/boutique" className="flex items-center justify-end gap-3 rounded-xl px-4 py-3 text-right" style={{ background: 'var(--f-accent)', color: '#fff' }}>
            <span><span className="block text-xs opacity-80">C'est terminé !</span><span className="font-semibold">Découvrir la boutique</span></span>
            <ArrowRight size={18} />
          </Link>
        )}
      </nav>
      </div>
      </div>
    </div>
  )
}

// ── Tuto express : cases à cocher mémorisées ────────────────────────────────
const CLE_EXPRESS = 'guide-express-coches'

function lienExpress(texte) {
  // « → *Préparer la viande* » devient un lien vers la page détaillée
  return texte.replace(/→\s*\*([^*]+)\*/g, (tout, nom) => (LIENS_EXPRESS[nom] ? `→ [${nom}](${LIENS_EXPRESS[nom]})` : tout))
}

function TutoExpress() {
  const [coches, setCoches] = useState(() => {
    try { return JSON.parse(localStorage.getItem(CLE_EXPRESS) || '{}') } catch { return {} }
  })
  useEffect(() => { localStorage.setItem(CLE_EXPRESS, JSON.stringify(coches)) }, [coches])

  const blocs = EXPRESS.corps.split(/\r?\n(?=##\s)/)
  const toutesLesCases = EXPRESS.corps.split(/\r?\n/).filter(l => l.trim().startsWith('☐')).map(l => l.trim())
  const faites = toutesLesCases.filter(l => coches[l]).length
  const pct = toutesLesCases.length ? Math.round((faites / toutesLesCases.length) * 100) : 0
  const md = t => <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ p: ({ children }) => <>{children}</>, a: ({ href, children }) => <Link to={href} className="underline" style={{ color: 'var(--f-accent)' }}>{children}</Link>, strong: ({ children }) => <strong style={{ color: 'var(--f-heading)' }}>{children}</strong> }}>{lienExpress(t)}</ReactMarkdown>

  return (
    <div className="flex flex-col gap-6">
      <Fil elements={[['Votre première viande séchée']]} />
      <header className="flex flex-col gap-2">
        <p className="text-xs uppercase tracking-widest font-bold" style={{ color: 'var(--f-accent)' }}>Le tuto express</p>
        <h1 className="text-3xl md:text-4xl" style={{ color: 'var(--f-heading)' }}>{EXPRESS.titre.replace(/\s*\(.*\)$/, '')}</h1>
      </header>

      {/* Progression */}
      <div className="sticky top-14 md:top-2 z-10 rounded-xl border px-4 py-3 flex items-center gap-3" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
        <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'var(--f-bg-subtle)' }}>
          <motion.div className="h-full rounded-full" style={{ background: 'var(--f-success)' }} animate={{ width: `${pct}%` }} />
        </div>
        <span className="text-sm font-semibold whitespace-nowrap" style={{ color: 'var(--f-heading)' }}>{faites}/{toutesLesCases.length}</span>
        {faites > 0 && <button className="text-xs" style={{ color: 'var(--f-muted)' }} onClick={() => setCoches({})}>Recommencer</button>}
      </div>

      {blocs.map((bloc, i) => {
        const titre = bloc.match(/^##\s+(.+)$/m)?.[1]
        const lignes = bloc.replace(/^##\s+.+\r?\n?/, '').split(/\r?\n/).filter(l => l.trim())
        return (
          <section key={i} className="flex flex-col gap-2">
            {titre && <h2 className="text-xl" style={{ color: 'var(--f-accent)' }}>{titre}</h2>}
            {lignes.map((l, j) => {
              const ligne = l.trim()
              if (!ligne.startsWith('☐')) return <div key={j} className="text-[15px]" style={{ color: 'var(--f-text)' }}>{md(ligne)}</div>
              const fait = !!coches[ligne]
              return (
                <button key={j} onClick={() => setCoches(c => ({ ...c, [ligne]: !fait }))}
                  className="flex items-start gap-3 text-left rounded-xl border px-4 py-3 transition-colors"
                  style={{ borderColor: fait ? 'rgba(130,186,94,0.4)' : 'var(--f-border)', background: fait ? 'rgba(130,186,94,0.08)' : 'var(--f-card)' }}>
                  <span className="shrink-0 mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center"
                    style={{ borderColor: fait ? 'var(--f-success)' : 'var(--f-muted)', background: fait ? 'var(--f-success)' : 'transparent' }}>
                    {fait && <Check size={13} color="#fff" strokeWidth={3} />}
                  </span>
                  <span className={`text-[15px] leading-relaxed ${fait ? 'opacity-60' : ''}`} style={{ color: 'var(--f-text)' }}>{md(ligne.replace(/^☐\s*/, ''))}</span>
                </button>
              )
            })}
          </section>
        )
      })}
    </div>
  )
}

// ── Ressource ────────────────────────────────────────────────────────────────
function PageRessource({ ressource }) {
  return (
    <div className="flex flex-col gap-6">
      <Fil elements={[['Pour aller plus loin'], [ressource.titre]]} />
      <h1 className="text-3xl md:text-4xl" style={{ color: 'var(--f-heading)' }}>{ressource.titre}</h1>
      <Contenu corps={ressource.corps} />
      <Link to="/guide" className="self-start flex items-center gap-2 text-sm" style={{ color: 'var(--f-accent)' }}><ArrowLeft size={16} /> Retour au guide</Link>
    </div>
  )
}

// ── Aiguillage : /guide, /guide/express, /guide/ressources/:slug, /guide/:parcours/:etape ──
export default function Guide() {
  const { '*': chemin = '' } = useParams()
  const [a, b] = chemin.split('/').filter(Boolean)

  useEffect(() => { window.scrollTo({ top: 0 }) }, [chemin])

  let vue, titre = 'Le guide du fumage et de la salaison'
  if (!a) vue = <AccueilGuide />
  else if (a === 'express') { vue = <TutoExpress />; titre = EXPRESS.titre }
  else if (a === 'ressources') {
    const r = RESSOURCES.find(x => x.slug === b)
    if (!r) return <Navigate to="/guide" replace />
    vue = <PageRessource ressource={r} />; titre = r.titre
  } else {
    const p = PARCOURS.find(x => x.id === a)
    if (!p) return <Navigate to="/guide" replace />
    const index = Math.max(0, p.etapes.findIndex(e => e.slug === b))
    if (!b || p.etapes[index].slug !== b) return <Navigate to={`/guide/${p.id}/${p.etapes[0].slug}`} replace />
    vue = <PageEtape parcours={p} index={index} />; titre = `${p.etapes[index].titre} — ${p.titre}`
  }

  return (
    <article className={`${a && a !== 'express' && a !== 'ressources' ? 'max-w-3xl xl:max-w-6xl' : 'max-w-3xl'} mx-auto pb-10`}>
      <SEO titre={`${titre} | Guide PC Le Fumoir`} url={`/guide${chemin ? '/' + chemin : ''}`} noindex={EN_MAQUETTE} />
      {vue}
    </article>
  )
}
