import { styleChamp, styleLibelle } from './facturation'

// Champ libellé (le libellé est relié au champ : un clic dessus place le curseur)
function ChampFacture({ label, value, onChange, placeholder, type = 'text', multiline = false }) {
  return (
    <label className="block">
      <span style={styleLibelle}>{label}</span>
      {multiline
        ? <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={3}
            style={{ ...styleChamp, resize: 'vertical' }} />
        : <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
            style={styleChamp} />
      }
    </label>
  )
}

export default ChampFacture
