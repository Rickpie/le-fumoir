import { useState, Fragment } from 'react'
import { useSearchParams } from 'react-router-dom'
import SEO from '../components/SEO'

const CALCULATRICES = [
  { id: 'viande',   label: 'Salaison sous-vide', icon: '🥩' },
  { id: 'ssv',      label: 'Temps SSV',           icon: '⏱️' },
  { id: 'saumon',   label: 'Saumon fumé',          icon: '🐟' },
  { id: 'foiegras', label: 'Foie gras',             icon: '🍾' },
  { id: 'saumure',  label: 'Saumure légère',        icon: '💧' },
]

const POURCENTAGES_SEL = [3, 3.5, 4, 4.5, 5, 5.5, 6]

function SliderInput({ label, value, onChange, min, max, step, unit }) {
  const [draft, setDraft] = useState(String(value))
  // Resynchronise le champ texte quand la valeur change de l'extérieur (curseur)
  const [valeurPrecedente, setValeurPrecedente] = useState(value)
  if (value !== valeurPrecedente) {
    setValeurPrecedente(value)
    setDraft(String(value))
  }

  const fillPct = Math.max(0, Math.min(100, Math.round(((value - min) / (max - min)) * 100)))

  function applyDraft() {
    const v = parseFloat(draft)
    if (!isNaN(v)) onChange(Math.min(Math.max(v, min), max))
    else setDraft(String(value))
  }

  return (
    <div style={{ marginBottom: 20 }}>
      <p style={{ fontSize: '.65rem', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--f-muted)', marginBottom: 10 }}>
        {label}
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 86px', gap: 12, alignItems: 'center' }}>
        <input
          type="range" min={min} max={max} step={step} value={value} aria-label={label}
          className="calc-slider"
          style={{ background: `linear-gradient(to right, var(--f-accent) ${fillPct}%, var(--f-border) ${fillPct}%)` }}
          onChange={e => onChange(+e.target.value)}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'var(--f-bg)', border: '1px solid var(--f-border)', borderRadius: 8, padding: '7px 10px' }}>
          <input
            type="number" min={min} max={max} step={step} value={draft} aria-label={`${label} (${unit})`}
            className="calc-num"
            onChange={e => setDraft(e.target.value)}
            onBlur={applyDraft}
            onKeyDown={e => e.key === 'Enter' && applyDraft()}
            style={{ width: '100%', background: 'none', border: 'none', outline: 'none', fontSize: '.9rem', fontWeight: 700, color: 'var(--f-heading)', textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontFamily: "ui-monospace,'SF Mono',Consolas,monospace" }}
          />
          <span style={{ fontSize: '.65rem', color: 'var(--f-muted)', whiteSpace: 'nowrap', flexShrink: 0 }}>{unit}</span>
        </div>
      </div>
    </div>
  )
}

function PctButtons({ value, onChange }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <p style={{ fontSize: '.65rem', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--f-muted)', marginBottom: 10 }}>
        Teneur en sel
      </p>
      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
        {POURCENTAGES_SEL.map(p => (
          <button key={p} onClick={() => onChange(p)} style={{
            padding: '5px 11px', borderRadius: 6, fontSize: '.72rem', fontWeight: 600,
            border: '1px solid',
            borderColor: value === p ? 'var(--f-accent)' : 'var(--f-border)',
            background: value === p ? 'var(--f-accent)' : 'var(--f-bg)',
            color: value === p ? 'var(--f-on-accent)' : 'var(--f-muted)',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}>
            {p.toString().replace('.', ',')} %
          </button>
        ))}
      </div>
    </div>
  )
}

function IngCard({ rows }) {
  return (
    <div style={{ border: '1px solid var(--f-border)', borderRadius: 12, overflow: 'hidden', marginTop: 20 }}>
      {rows.map((r, i) => (
        <Fragment key={i}>
          {i === 1 && <div style={{ height: 1, background: 'var(--f-border)' }} />}
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: i === 0 ? '14px 16px' : '11px 16px',
            background: i === 0 ? 'color-mix(in srgb, var(--f-accent) 10%, transparent)' : 'var(--f-card)',
            borderBottom: i < rows.length - 1 && i !== 0 ? '1px solid var(--f-border)' : 'none',
            transition: 'background 0.15s',
          }}>
            <span style={{
              fontSize: i === 0 ? '.82rem' : '.78rem',
              fontWeight: i === 0 ? 700 : 400,
              color: i === 0 ? 'var(--f-heading)' : 'var(--f-text)',
            }}>
              {r.nom}
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
              <span style={{
                fontFamily: "ui-monospace,'SF Mono',Consolas,monospace",
                fontSize: i === 0 ? '1.4rem' : '.95rem',
                fontWeight: i === 0 ? 800 : 600,
                color: i === 0 ? 'var(--f-accent)' : 'var(--f-heading)',
                fontVariantNumeric: 'tabular-nums',
              }}>
                {String(r.valeur).replace('.', ',')}
              </span>
              <span style={{ fontSize: '.65rem', fontWeight: 400, color: 'var(--f-muted)', fontFamily: 'system-ui,sans-serif' }}>
                {r.unite}
              </span>
            </div>
          </div>
        </Fragment>
      ))}
    </div>
  )
}

function AnimatedPanel({ children, id }) {
  return (
    <div key={id} style={{ animation: 'calcFadeIn 0.22s ease both' }}>
      {children}
    </div>
  )
}

function CalculatriceViande() {
  const [poids, setPoids] = useState(1000)
  const [pct, setPct] = useState(4)
  // Règle 4 / 2 / 1 : sucre = moitié du sel, épices = quart du sel (à 4 % : 4 % / 2 % / 1 %)
  // Épices réparties : 40 % poivre, 40 % genièvre, 20 % quatre-épices
  const sel      = poids * pct / 100
  const sucre    = sel / 2
  const epices   = sel / 4
  const poivre   = epices * 0.4
  const genievre = epices * 0.4
  const qepi     = epices * 0.2
  const laurier  = Math.max(1, Math.floor(poids / 500))
  return (
    <>
      <SliderInput label="Poids de la viande" value={poids} onChange={setPoids} min={100} max={5000} step={50} unit="g" />
      <PctButtons value={pct} onChange={setPct} />
      <IngCard rows={[
        { nom: 'Sel fin',           valeur: sel.toFixed(1),      unite: 'g' },
        { nom: 'Sucre roux',        valeur: sucre.toFixed(1),    unite: 'g' },
        { nom: 'Poivre moulu',      valeur: poivre.toFixed(2),   unite: 'g' },
        { nom: 'Baie de genièvre',  valeur: genievre.toFixed(2), unite: 'g' },
        { nom: '4 épices',          valeur: qepi.toFixed(2),     unite: 'g' },
        { nom: 'Laurier',           valeur: String(laurier),     unite: laurier > 1 ? 'feuilles' : 'feuille' },
      ]} />
    </>
  )
}

function CalculatriceSSV() {
  const [mesure, setMesure] = useState(8)
  const jours = mesure > 0 ? mesure / 2 + 1 : null
  const joursTexte = jours === null ? null
    : Number.isInteger(jours) ? `${jours}` : `${jours.toFixed(1).replace('.', ',')}`
  return (
    <>
      <SliderInput label="Diamètre ou épaisseur de la pièce" value={mesure} onChange={setMesure} min={1} max={30} step={0.5} unit="cm" />
      <div style={{ marginTop: 24, border: '1px solid var(--f-border)', borderRadius: 12, padding: '28px 20px', textAlign: 'center', background: 'var(--f-card)' }}>
        <div style={{ fontSize: '.65rem', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--f-muted)', marginBottom: 12 }}>
          Temps de salage sous vide
        </div>
        {joursTexte ? (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 8 }}>
              <span style={{ fontSize: '4rem', fontWeight: 800, color: 'var(--f-accent)', lineHeight: 1, fontVariantNumeric: 'tabular-nums', letterSpacing: '-.04em', fontFamily: "ui-monospace,'SF Mono',Consolas,monospace" }}>
                {joursTexte}
              </span>
              <span style={{ fontSize: '1rem', color: 'var(--f-muted)' }}>jours</span>
            </div>
            <p style={{ fontSize: '.72rem', color: 'var(--f-muted)', marginTop: 10 }}>
              Pour {mesure} cm · règle Ø ÷ 2 + 1
            </p>
          </>
        ) : (
          <p style={{ fontSize: '.82rem', color: 'var(--f-muted)' }}>Entrez une mesure ci-dessus</p>
        )}
      </div>
    </>
  )
}

function CalculatriceSaumon() {
  const [poids, setPoids] = useState(1000)
  const sel      = poids * 3.4 / 100
  const sucre    = poids * 1.7 / 100
  const genievre = poids * 0.1 / 100
  return (
    <>
      <SliderInput label="Poids du poisson" value={poids} onChange={setPoids} min={100} max={4000} step={50} unit="g" />
      <IngCard rows={[
        { nom: 'Sel fin ou gros sel', valeur: sel.toFixed(1),      unite: 'g' },
        { nom: 'Sucre',               valeur: sucre.toFixed(1),    unite: 'g' },
        { nom: 'Aromates (genièvre, aneth…)', valeur: genievre.toFixed(2), unite: 'g' },
      ]} />
    </>
  )
}

function CalculatriceFoieGras() {
  const [poids, setPoids] = useState(600)
  const sel    = poids * 1.2 / 100
  const poivre = poids * 0.2 / 100
  const sucre  = poids * 0.6 / 100
  const qepi   = poids * 0.1 / 100
  const liq    = poids * 3   / 100
  return (
    <>
      <SliderInput label="Poids du foie gras" value={poids} onChange={setPoids} min={200} max={2000} step={50} unit="g" />
      <IngCard rows={[
        { nom: 'Sel',           valeur: sel.toFixed(1),    unite: 'g' },
        { nom: 'Poivre',        valeur: poivre.toFixed(2), unite: 'g' },
        { nom: 'Sucre',         valeur: sucre.toFixed(1),  unite: 'g' },
        { nom: '4 épices',      valeur: qepi.toFixed(2),   unite: 'g' },
        { nom: 'Vin liquoreux', valeur: liq.toFixed(1),    unite: 'g' },
      ]} />
    </>
  )
}

function CalculatriceSaumure() {
  const [volume, setVolume] = useState(2)
  const sel      = volume * 60
  const sucre    = volume * 30
  const geni     = volume * 10
  const poivre   = volume * 5
  const sauge    = volume * 2
  // Thym, clous, feuilles : des unités entières (au moins 1)
  const thym     = Math.max(1, Math.round(volume))
  const girofle  = Math.max(1, Math.round(volume))
  const laurier  = Math.max(1, Math.round(volume * 2))
  return (
    <>
      <SliderInput label="Volume d'eau" value={volume} onChange={setVolume} min={0.5} max={15} step={0.5} unit="L" />
      <IngCard rows={[
        { nom: 'Sel fin',          valeur: sel.toFixed(1),     unite: 'g' },
        { nom: 'Sucre roux',       valeur: sucre.toFixed(1),   unite: 'g' },
        { nom: 'Baie de genièvre', valeur: geni.toFixed(1),    unite: 'g' },
        { nom: 'Poivre en grain',  valeur: poivre.toFixed(1),  unite: 'g' },
        { nom: 'Sauge',            valeur: sauge.toFixed(1),   unite: 'g' },
        { nom: 'Thym',             valeur: thym,               unite: thym > 1 ? 'branches' : 'branche' },
        { nom: 'Clou de girofle',  valeur: girofle,            unite: girofle > 1 ? 'clous' : 'clou' },
        { nom: 'Laurier',          valeur: laurier,            unite: laurier > 1 ? 'feuilles' : 'feuille' },
      ]} />
    </>
  )
}

function Calculatrice() {
  // ?onglet=ssv : lien direct vers un onglet (ex. depuis le guide)
  const [params] = useSearchParams()
  const [actif, setActif] = useState(() => (CALCULATRICES.some(c => c.id === params.get('onglet')) ? params.get('onglet') : 'viande'))
  const calc = CALCULATRICES.find(c => c.id === actif)

  return (
    <div style={{ maxWidth: 560, margin: '0 auto' }}>
      <SEO
        titre="Calculatrice de salaison — Sel, épices & temps de séchage | PC Le Fumoir"
        description="Calculez précisément les quantités de sel, d'épices et le temps de salage pour vos charcuteries maison : viandes sous-vide, saumon fumé, foie gras, saumure."
        url="/calculatrice"
      />

      <h1 style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--f-heading)', letterSpacing: '-.025em', marginBottom: 4, textWrap: 'balance' }}>
        Calculatrice de salaison
      </h1>
      <p style={{ fontSize: '.78rem', color: 'var(--f-muted)', marginBottom: 24 }}>
        Entrez un poids — les quantités s'ajustent en temps réel.
      </p>

      {/* Onglets pill */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>
        {CALCULATRICES.map(c => (
          <button key={c.id} onClick={() => setActif(c.id)} style={{
            display: 'flex', alignItems: 'center', gap: 5,
            padding: '6px 13px',
            borderRadius: 20,
            fontSize: '.73rem',
            fontWeight: actif === c.id ? 700 : 500,
            border: '1px solid',
            borderColor: actif === c.id ? 'var(--f-accent)' : 'var(--f-border)',
            background: actif === c.id ? 'var(--f-accent)' : 'var(--f-card)',
            color: actif === c.id ? 'var(--f-on-accent)' : 'var(--f-muted)',
            cursor: 'pointer',
            transition: 'all 0.18s ease',
            whiteSpace: 'nowrap',
          }}>
            <span style={{ fontSize: '.85rem' }}>{c.icon}</span>
            {c.label}
          </button>
        ))}
      </div>

      {/* Carte principale */}
      <div style={{
        background: 'var(--f-card)',
        border: '1px solid var(--f-border)',
        borderTop: '2px solid var(--f-accent)',
        borderRadius: 14,
        padding: '24px 20px',
        boxShadow: '0 4px 24px rgba(0,0,0,0.25)',
      }}>
        {/* Header de la carte */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 22, paddingBottom: 16, borderBottom: '1px solid var(--f-border)' }}>
          <span style={{ fontSize: '1.4rem' }}>{calc.icon}</span>
          <div>
            <p style={{ fontSize: '.6rem', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--f-muted)', marginBottom: 1 }}>Calculatrice</p>
            <p style={{ fontSize: '.95rem', fontWeight: 700, color: 'var(--f-heading)' }}>{calc.label}</p>
          </div>
        </div>

        {/* Contenu animé */}
        <AnimatedPanel id={actif}>
          {actif === 'viande'   && <CalculatriceViande />}
          {actif === 'ssv'      && <CalculatriceSSV />}
          {actif === 'saumon'   && <CalculatriceSaumon />}
          {actif === 'foiegras' && <CalculatriceFoieGras />}
          {actif === 'saumure'  && <CalculatriceSaumure />}
        </AnimatedPanel>
      </div>

      <style>{`
        @keyframes calcFadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}

export default Calculatrice
