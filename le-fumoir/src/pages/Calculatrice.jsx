import { useState, useEffect, Fragment } from 'react'
import SEO from '../components/SEO'

const CALCULATRICES = [
  { id: 'viande',   label: 'Salaison sous-vide' },
  { id: 'ssv',      label: 'Temps SSV' },
  { id: 'saumon',   label: 'Saumon fumé' },
  { id: 'foiegras', label: 'Foie gras' },
  { id: 'saumure',  label: 'Saumure légère' },
]

const POURCENTAGES_SEL = [3, 3.5, 4, 4.5, 5, 5.5, 6]

function SliderInput({ label, value, onChange, min, max, step, unit }) {
  const [draft, setDraft] = useState(String(value))
  useEffect(() => { setDraft(String(value)) }, [value])

  const fillPct = Math.max(0, Math.min(100, Math.round(((value - min) / (max - min)) * 100)))

  function applyDraft() {
    const v = parseFloat(draft)
    if (!isNaN(v)) onChange(Math.min(Math.max(v, min), max))
    else setDraft(String(value))
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ fontSize: '.58rem', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--f-muted)', display: 'block', marginBottom: 8 }}>
        {label}
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 78px', gap: 10, alignItems: 'center' }}>
        <input
          type="range" min={min} max={max} step={step} value={value}
          className="calc-slider"
          style={{ background: `linear-gradient(to right, var(--f-heading) ${fillPct}%, var(--f-border) ${fillPct}%)` }}
          onChange={e => onChange(+e.target.value)}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'var(--f-card)', border: '1px solid var(--f-border)', borderRadius: 6, padding: '6px 8px' }}>
          <input
            type="number" min={min} max={max} step={step} value={draft}
            className="calc-num"
            onChange={e => setDraft(e.target.value)}
            onBlur={applyDraft}
            onKeyDown={e => e.key === 'Enter' && applyDraft()}
            style={{ width: '100%', background: 'none', border: 'none', outline: 'none', fontSize: '.86rem', fontWeight: 600, color: 'var(--f-heading)', textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontFamily: "ui-monospace,'SF Mono',Consolas,monospace" }}
          />
          <span style={{ fontSize: '.64rem', color: 'var(--f-muted)', whiteSpace: 'nowrap', flexShrink: 0 }}>{unit}</span>
        </div>
      </div>
    </div>
  )
}

function PctButtons({ value, onChange }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ fontSize: '.58rem', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--f-muted)', display: 'block', marginBottom: 8 }}>
        Teneur en sel
      </label>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        {POURCENTAGES_SEL.map(p => (
          <button key={p} onClick={() => onChange(p)} style={{
            padding: '4px 10px', borderRadius: 4, fontSize: '.7rem', fontWeight: 500,
            border: '1px solid',
            borderColor: value === p ? 'var(--f-heading)' : 'var(--f-border)',
            background: value === p ? 'var(--f-heading)' : 'none',
            color: value === p ? 'var(--f-bg)' : 'var(--f-muted)',
            cursor: 'pointer',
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
    <div style={{ border: '1px solid var(--f-border)', borderRadius: 8, overflow: 'hidden', marginTop: 18 }}>
      {rows.map((r, i) => (
        <Fragment key={i}>
          {i === 1 && <div style={{ height: 1, background: 'var(--f-border)' }} />}
          <div className="calc-ing-row" style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '11px 14px',
            background: i === 0 ? 'var(--f-bg-subtle)' : 'transparent',
          }}>
            <span style={{
              fontSize: i === 0 ? '.78rem' : '.76rem',
              fontWeight: i === 0 ? 600 : 400,
              color: i === 0 ? 'var(--f-heading)' : 'var(--f-text)',
            }}>
              {r.nom}
            </span>
            <span style={{
              fontFamily: "ui-monospace,'SF Mono',Consolas,monospace",
              fontSize: i === 0 ? '1.3rem' : '.88rem',
              fontWeight: i === 0 ? 700 : 600,
              color: i === 0 ? 'var(--f-heading)' : 'var(--f-text)',
              fontVariantNumeric: 'tabular-nums',
            }}>
              {r.valeur}{' '}
              <span style={{ fontSize: '.62rem', fontWeight: 400, color: i === 0 ? 'var(--f-muted)' : 'var(--f-text)', fontFamily: 'system-ui,sans-serif' }}>
                {r.unite}
              </span>
            </span>
          </div>
        </Fragment>
      ))}
    </div>
  )
}


function CalculatriceViande() {
  const [poids, setPoids] = useState(1000)
  const [pct, setPct] = useState(4)
  const sel      = poids * pct / 100
  const sucre    = poids * pct / 200
  const poivre   = poids * 0.1 / 100
  const genievre = poids * 0.1 / 100
  const qepi     = poids * 0.05 / 100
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
      <div style={{ padding: '18px 0 8px', textAlign: 'center' }}>
        <div style={{ fontSize: '.58rem', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--f-muted)', marginBottom: 5 }}>
          Temps de salage sous vide
        </div>
        {joursTexte ? (
          <>
            <div>
              <span style={{ fontSize: '3.5rem', fontWeight: 700, color: 'var(--f-heading)', lineHeight: 1, fontVariantNumeric: 'tabular-nums', letterSpacing: '-.04em', fontFamily: "ui-monospace,'SF Mono',Consolas,monospace" }}>
                {joursTexte}
              </span>
              <span style={{ fontSize: '.9rem', color: 'var(--f-muted)', marginLeft: 6 }}>jours</span>
            </div>
            <p style={{ fontSize: '.72rem', color: 'var(--f-muted)', marginTop: 7 }}>
              Pour {mesure} cm · règle Ø ÷ 2 + 1
            </p>
          </>
        ) : (
          <p style={{ fontSize: '.82rem', color: 'var(--f-muted)', paddingTop: 8 }}>Entrez une mesure ci-dessus</p>
        )}
      </div>
    </>
  )
}

function CalculatriceSaumon() {
  const [poids, setPoids] = useState(1000)
  const sel     = poids * 3.4 / 100
  const sucre   = poids * 1.7 / 100
  const genievre = poids * 0.1 / 100
  return (
    <>
      <SliderInput label="Poids du poisson" value={poids} onChange={setPoids} min={100} max={4000} step={50} unit="g" />
      <IngCard rows={[
        { nom: 'Sel fin ou gros sel', valeur: sel.toFixed(1),      unite: 'g' },
        { nom: 'Sucre',               valeur: sucre.toFixed(1),    unite: 'g' },
        { nom: 'Baie de genièvre',    valeur: genievre.toFixed(2), unite: 'g' },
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
        { nom: 'Sel',          valeur: sel.toFixed(1),    unite: 'g' },
        { nom: 'Poivre',       valeur: poivre.toFixed(2), unite: 'g' },
        { nom: 'Sucre',        valeur: sucre.toFixed(1),  unite: 'g' },
        { nom: '4 épices',     valeur: qepi.toFixed(2),   unite: 'g' },
        { nom: 'Vin liquoreux', valeur: liq.toFixed(1),   unite: 'g' },
      ]} />
    </>
  )
}

function CalculatriceSaumure() {
  const [volume, setVolume] = useState(2)
  const sel     = volume * 60
  const sucre   = volume * 30
  const geni    = volume * 10
  const poivre  = volume * 5
  const sauge   = volume * 2
  const thym    = volume * 1
  const girofle = volume * 1
  const laurier = volume * 2
  return (
    <>
      <SliderInput label="Volume d'eau" value={volume} onChange={setVolume} min={0.5} max={15} step={0.5} unit="L" />
      <IngCard rows={[
        { nom: 'Sel fin',          valeur: sel.toFixed(1),     unite: 'g' },
        { nom: 'Sucre roux',       valeur: sucre.toFixed(1),   unite: 'g' },
        { nom: 'Baie de genièvre', valeur: geni.toFixed(1),    unite: 'g' },
        { nom: 'Poivre en grain',  valeur: poivre.toFixed(1),  unite: 'g' },
        { nom: 'Sauge',            valeur: sauge.toFixed(1),   unite: 'g' },
        { nom: 'Thym',             valeur: thym.toFixed(1),    unite: 'branche(s)' },
        { nom: 'Clou de girofle',  valeur: girofle.toFixed(1), unite: 'clou(s)' },
        { nom: 'Laurier',          valeur: laurier.toFixed(1), unite: 'feuille(s)' },
      ]} />
    </>
  )
}

function Calculatrice() {
  const [actif, setActif] = useState('viande')

  return (
    <div style={{ maxWidth: 540, margin: '0 auto' }}>
      <SEO
        titre="Calculatrice de salaison — Sel, épices & temps de séchage | PC Le Fumoir"
        description="Calculez précisément les quantités de sel, d'épices et le temps de salage pour vos charcuteries maison : viandes sous-vide, saumon fumé, foie gras, saumure."
        url="/calculatrice"
      />

      <h1 style={{ fontSize: '1.35rem', fontWeight: 600, color: 'var(--f-heading)', letterSpacing: '-.025em', marginBottom: 2, textWrap: 'balance' }}>
        Calculatrice de salaison
      </h1>
      <p style={{ fontSize: '.76rem', color: 'var(--f-muted)', marginBottom: 22 }}>
        Entrez un poids — les quantités s'ajustent en temps réel.
      </p>

      {/* Navigation par onglets */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--f-border)', marginBottom: 22, overflowX: 'auto', scrollbarWidth: 'none' }}>
        {CALCULATRICES.map(c => (
          <button key={c.id} onClick={() => setActif(c.id)} style={{
            padding: '7px 12px 6px',
            fontSize: '.73rem',
            fontWeight: actif === c.id ? 600 : 500,
            color: actif === c.id ? 'var(--f-heading)' : 'var(--f-muted)',
            background: 'none', border: 'none',
            borderBottom: `2px solid ${actif === c.id ? 'var(--f-heading)' : 'transparent'}`,
            marginBottom: -1, cursor: 'pointer', whiteSpace: 'nowrap',
          }}>
            {c.label}
          </button>
        ))}
      </div>

      {actif === 'viande'   && <CalculatriceViande />}
      {actif === 'ssv'      && <CalculatriceSSV />}
      {actif === 'saumon'   && <CalculatriceSaumon />}
      {actif === 'foiegras' && <CalculatriceFoieGras />}
      {actif === 'saumure'  && <CalculatriceSaumure />}
    </div>
  )
}

export default Calculatrice
