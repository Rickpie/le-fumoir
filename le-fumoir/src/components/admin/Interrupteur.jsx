// Interrupteur visuel "en vente / masqué"
function Interrupteur({ actif, onClick }) {
  return (
    <button type="button" onClick={onClick} role="switch" aria-checked={actif}
      title={actif ? 'En vente — cliquer pour masquer' : 'Masqué — cliquer pour mettre en vente'}
      className="relative w-10 h-6 rounded-full transition-colors shrink-0"
      style={{ background: actif ? 'var(--f-success)' : 'var(--f-border)' }}>
      <span className="absolute top-1 w-4 h-4 rounded-full bg-white transition-all" style={{ left: actif ? 20 : 4 }} />
    </button>
  )
}

export default Interrupteur
