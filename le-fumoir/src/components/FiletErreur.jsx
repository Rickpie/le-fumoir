import { Component } from 'react'

// Si une page plante, on affiche le message d'erreur et un bouton « Recharger »
// au lieu d'un écran vide (le reste du site, menu compris, reste utilisable).
export default class FiletErreur extends Component {
  constructor(props) {
    super(props)
    this.state = { erreur: null }
  }

  static getDerivedStateFromError(erreur) {
    return { erreur }
  }

  componentDidCatch(erreur, info) {
    console.error('Page en erreur :', erreur, info?.componentStack)
  }

  render() {
    const { erreur } = this.state
    if (!erreur) return this.props.children
    // Fichier introuvable après une mise en ligne : ce n'est pas un bug, juste une ancienne version de la page
    const nouvelleVersion = /dynamically imported module|Importing a module script failed|error loading dynamically/i.test(String(erreur?.message || erreur))
    if (nouvelleVersion) {
      return (
        <div className="max-w-lg mx-auto mt-10 rounded-2xl border p-6 flex flex-col gap-3"
          style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          <h1 className="text-xl font-medium" style={{ color: 'var(--f-heading)' }}>Le site a été mis à jour</h1>
          <p className="text-sm" style={{ color: 'var(--f-text)' }}>Rechargez la page pour afficher la nouvelle version.</p>
          <button onClick={() => window.location.reload()} className="self-start rounded-lg px-4 py-2 font-medium"
            style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)' }}>
            Recharger
          </button>
        </div>
      )
    }
    return (
      <div className="max-w-lg mx-auto mt-10 rounded-2xl border p-6 flex flex-col gap-3"
        style={{ background: 'var(--f-card)', borderColor: 'color-mix(in srgb, var(--f-danger) 50%, transparent)' }}>
        <h1 className="text-xl font-medium" style={{ color: 'var(--f-heading)' }}>Oups, cette page n'a pas pu s'afficher</h1>
        <p className="text-sm" style={{ color: 'var(--f-text)' }}>Rechargez la page. Si le problème continue, envoyez-nous une capture de ce message.</p>
        <pre className="text-xs whitespace-pre-wrap rounded-lg p-3 overflow-auto max-h-60" style={{ background: 'var(--f-bg)', color: 'var(--f-muted)' }}>
          {String(erreur?.message || erreur)}
        </pre>
        <button onClick={() => window.location.reload()} className="self-start rounded-lg px-4 py-2 font-medium"
          style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)' }}>
          Recharger
        </button>
      </div>
    )
  }
}
