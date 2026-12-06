import SEO from './SEO'
import { ENTREPRISE, DATE_MAJ_LEGAL } from '../config/entreprise'

// Mise en page commune des pages de texte (mentions légales, CGV, confidentialité)
export function PageTexte({ titre, url, description, children }) {
  return (
    <article className="max-w-3xl mx-auto">
      <SEO titre={`${titre} — PC Le Fumoir`} description={description} url={url} />
      <h1 className="text-3xl mb-1" style={{ color: 'var(--f-heading)' }}>{titre}</h1>
      <p className="text-xs mb-8" style={{ color: 'var(--f-muted)' }}>Dernière mise à jour : {DATE_MAJ_LEGAL}</p>
      <div className="page-texte flex flex-col gap-6 text-sm leading-relaxed" style={{ color: 'var(--f-text)' }}>
        {children}
      </div>
    </article>
  )
}

export function Section({ titre, children }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg" style={{ color: 'var(--f-heading)' }}>{titre}</h2>
      {children}
    </section>
  )
}

// Affiche une info de config/entreprise.js, ou un repère « à compléter » si elle est vide
export function Info({ champ, libelle }) {
  const valeur = ENTREPRISE[champ]
  if (valeur) return <>{valeur}</>
  return (
    <mark className="px-1 rounded" style={{ background: 'color-mix(in srgb, var(--f-amber) 20%, transparent)', color: 'var(--f-amber)' }}>
      [à compléter : {libelle || champ}]
    </mark>
  )
}
