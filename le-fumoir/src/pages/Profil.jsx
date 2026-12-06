import { useState, useEffect } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabase'
import { traduireErreurAuth } from '../utils/erreursAuth'
import { useNotifications } from '../context/NotificationContext'
import { euros } from '../utils/montant'

// Les commandes « en_attente » (paiement jamais terminé) ne sont pas affichées au client
const STATUTS = {
  autorisee:     { label: 'Reçue',                    couleur: 'var(--f-amber)', info: "Votre commande a bien été reçue. Le montant est réservé sur votre carte : il ne sera débité qu'à la validation de la commande." },
  confirmee:     { label: 'Confirmée',                couleur: 'var(--f-accent)', info: 'Votre commande est confirmée et va être préparée.' },
  en_preparation:{ label: 'En préparation',           couleur: 'var(--f-success)', info: 'Votre commande est en cours de préparation.' },
  expediee:      { label: 'Expédiée',                 couleur: 'var(--f-blue)', info: 'Votre commande est en route !' },
  annulee:       { label: 'Annulée',                  couleur: 'var(--f-danger)', info: 'Cette commande a été annulée.' },
}

function badgeStatut(statut) {
  const s = STATUTS[statut] || { label: statut, couleur: 'var(--f-muted)' }
  return (
    <span className="text-xs px-2 py-0.5 rounded-full font-medium"
      style={{ background: `color-mix(in srgb, ${s.couleur} 13%, transparent)`, color: s.couleur, border: `1px solid color-mix(in srgb, ${s.couleur} 27%, transparent)` }}>
      {s.label}
    </span>
  )
}

function ContenuProfil() {
  const { confirmer, notifier } = useNotifications()
  const { profil, utilisateur, seDeconnecter, rechargerProfil } = useAuth()
  const navigate = useNavigate()

  // Infos profil
  const [prenom, setPrenom] = useState(profil?.prenom || '')
  const [nom, setNom] = useState(profil?.nom || '')
  const [adresse, setAdresse] = useState(profil?.adresse || '')
  const [codePostal, setCodePostal] = useState(profil?.code_postal || '')
  const [telephone, setTelephone] = useState(profil?.telephone || '')
  const [enregistrement, setEnregistrement] = useState(false)
  const [succes, setSucces] = useState(false)

  // Changement mot de passe
  const [mdpActuel, setMdpActuel] = useState('')
  const [mdpNouveau, setMdpNouveau] = useState('')
  const [mdpConfirm, setMdpConfirm] = useState('')
  const [visibleMdp, setVisibleMdp] = useState(false)
  const [mdpChargement, setMdpChargement] = useState(false)
  const [mdpSucces, setMdpSucces] = useState('')
  const [mdpErreur, setMdpErreur] = useState('')

  // Suppression compte
  const [suppressionEnCours, setSuppressionEnCours] = useState(false)

  // Commandes
  const [commandes, setCommandes] = useState([])
  const [commandeOuverte, setCommandeOuverte] = useState(null)
  const [chargementCommandes, setChargementCommandes] = useState(true)

  async function chargerCommandes() {
    const { data } = await supabase
      .from('commandes').select('*')
      .eq('profil_id', utilisateur.id)
      // 'en_attente' = paiement Stripe jamais finalisé : ce n'est pas une vraie commande pour le client
      .neq('statut', 'en_attente')
      .order('created_at', { ascending: false })
    setCommandes(data || [])
    setChargementCommandes(false)
  }

  useEffect(() => {
    if (utilisateur?.id) chargerCommandes()
    // rechargé seulement quand le compte change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [utilisateur])

  async function enregistrer(e) {
    e.preventDefault()
    setEnregistrement(true)
    setSucces(false)
    const { error } = await supabase.from('profils').update({ prenom: prenom.trim(), nom: nom.trim(), adresse: adresse.trim(), code_postal: codePostal.trim(), telephone: telephone.trim() }).eq('id', utilisateur.id)
    setEnregistrement(false)
    if (error) return notifier('Informations non enregistrées, réessayez.', 'erreur')
    rechargerProfil()
    setSucces(true)
    setTimeout(() => setSucces(false), 3000)
  }

  async function changerMotDePasse(e) {
    e.preventDefault()
    setMdpErreur('')
    setMdpSucces('')
    if (mdpNouveau.length < 8) { setMdpErreur('Le mot de passe doit faire au moins 8 caractères.'); return }
    if (mdpNouveau !== mdpConfirm) { setMdpErreur('Les mots de passe ne correspondent pas.'); return }
    setMdpChargement(true)
    // Vérifier l'ancien mot de passe en se reconnectant
    const { error: errVerif } = await supabase.auth.signInWithPassword({ email: utilisateur.email, password: mdpActuel })
    if (errVerif) { setMdpErreur('Mot de passe actuel incorrect.'); setMdpChargement(false); return }
    const { error } = await supabase.auth.updateUser({ password: mdpNouveau })
    if (error) { setMdpErreur(traduireErreurAuth(error)) }
    else { setMdpSucces('Mot de passe modifié avec succès.'); setMdpActuel(''); setMdpNouveau(''); setMdpConfirm('') }
    setMdpChargement(false)
  }

  async function supprimerCompte() {
    if (!(await confirmer('Êtes-vous sûr de vouloir supprimer votre compte ? Cette action est irréversible.', { danger: true, titre: 'Supprimer mon compte', texteBouton: 'Supprimer mon compte' }))) return
    if (!(await confirmer('Dernière confirmation : toutes vos données seront effacées.', { danger: true, texteBouton: 'Tout effacer' }))) return
    setSuppressionEnCours(true)
    const { error } = await supabase.functions.invoke('supprimer-compte')
    if (error) {
      notifier('Erreur lors de la suppression. Veuillez contacter le support.', 'erreur')
      setSuppressionEnCours(false)
      return
    }
    await seDeconnecter()
    navigate('/')
  }

  const labelStyle = { color: 'var(--f-text)' }
  const inputStyle = { borderColor: 'var(--f-border)', background: 'var(--f-bg)', color: 'var(--f-heading)' }

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-8">

      {/* Infos personnelles */}
      <div>
        <h1 className="text-2xl font-medium mb-4" style={{ color: 'var(--f-heading)' }}>Mon profil</h1>
        <form onSubmit={enregistrer} className="rounded-xl border p-4 flex flex-col gap-3"
          style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          <div>
            <label htmlFor="profil-email" className="block text-xs mb-1 font-medium" style={labelStyle}>Email</label>
            <input id="profil-email" value={utilisateur?.email || ''} disabled
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none opacity-50" style={inputStyle} />
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label htmlFor="profil-prenom" className="block text-xs mb-1 font-medium" style={labelStyle}>Prénom</label>
              <input id="profil-prenom" value={prenom} onChange={e => setPrenom(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
            </div>
            <div className="flex-1">
              <label htmlFor="profil-nom" className="block text-xs mb-1 font-medium" style={labelStyle}>Nom</label>
              <input id="profil-nom" value={nom} onChange={e => setNom(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
            </div>
          </div>
          <div>
            <label htmlFor="profil-adresse-de-livraison" className="block text-xs mb-1 font-medium" style={labelStyle}>Adresse de livraison</label>
            <input id="profil-adresse-de-livraison" value={adresse} onChange={e => setAdresse(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label htmlFor="profil-code-postal" className="block text-xs mb-1 font-medium" style={labelStyle}>Code postal</label>
              <input id="profil-code-postal" value={codePostal} onChange={e => setCodePostal(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
            </div>
            <div className="flex-1">
              <label htmlFor="profil-telephone" className="block text-xs mb-1 font-medium" style={labelStyle}>Téléphone</label>
              <input id="profil-telephone" value={telephone} onChange={e => setTelephone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={inputStyle} />
            </div>
          </div>
          {succes && <p className="text-xs" style={{ color: 'var(--f-success)' }}>✓ Profil mis à jour</p>}
          <button type="submit" disabled={enregistrement}
            className="px-4 py-2 rounded-lg text-sm font-semibold self-start transition-opacity"
            style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)', opacity: enregistrement ? 0.6 : 1 }}>
            {enregistrement ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </form>
      </div>

      {/* Changer le mot de passe */}
      <div>
        <h2 className="text-lg font-medium mb-4" style={{ color: 'var(--f-heading)' }}>Changer le mot de passe</h2>
        <form onSubmit={changerMotDePasse} className="rounded-xl border p-4 flex flex-col gap-3"
          style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          {[
            { label: 'Mot de passe actuel', val: mdpActuel, set: setMdpActuel },
            { label: 'Nouveau mot de passe', val: mdpNouveau, set: setMdpNouveau },
            { label: 'Confirmer le nouveau mot de passe', val: mdpConfirm, set: setMdpConfirm },
          ].map(({ label, val, set }) => (
            <div key={label}>
              <label className="block text-xs mb-1 font-medium" style={labelStyle}>{label}</label>
              <div className="relative">
                <input type={visibleMdp ? 'text' : 'password'} value={val} onChange={e => set(e.target.value)} required
                  className="w-full px-3 py-2 rounded-lg border text-sm outline-none pr-20" style={inputStyle} />
                <button type="button" onClick={() => setVisibleMdp(v => !v)} tabIndex={-1}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs"
                  style={{ color: 'var(--f-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>
                  {visibleMdp ? 'Masquer' : 'Afficher'}
                </button>
              </div>
            </div>
          ))}
          {mdpErreur && <p className="text-xs" style={{ color: 'var(--f-danger)' }}>{mdpErreur}</p>}
          {mdpSucces && <p className="text-xs" style={{ color: 'var(--f-success)' }}>✓ {mdpSucces}</p>}
          <button type="submit" disabled={mdpChargement}
            className="px-4 py-2 rounded-lg text-sm font-semibold self-start transition-opacity"
            style={{ background: 'var(--f-card)', color: 'var(--f-heading)', border: '1px solid var(--f-border)', opacity: mdpChargement ? 0.6 : 1 }}>
            {mdpChargement ? 'Modification…' : 'Changer le mot de passe'}
          </button>
        </form>
      </div>

      {/* Historique des commandes */}
      <div>
        <h2 className="text-lg font-medium mb-4" style={{ color: 'var(--f-heading)' }}>Mes commandes</h2>
        {chargementCommandes ? (
          <p className="text-sm" style={{ color: 'var(--f-text)' }}>Chargement…</p>
        ) : commandes.length === 0 ? (
          <div className="rounded-xl border p-6 text-center" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
            <p className="text-3xl mb-2">🛍️</p>
            <p className="text-sm" style={{ color: 'var(--f-text)' }}>Vous n'avez pas encore de commande.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {commandes.map(c => {
              const s = STATUTS[c.statut] || { label: c.statut, couleur: 'var(--f-muted)', info: '' }
              const ouvert = commandeOuverte === c.id
              return (
                <div key={c.id} className="rounded-xl border overflow-hidden"
                  style={{ background: 'var(--f-card)', borderColor: ouvert ? 'var(--f-accent)' : 'var(--f-border)' }}>
                  <div style={{ height: 3, background: s.couleur }} />
                  <button onClick={() => setCommandeOuverte(ouvert ? null : c.id)}
                    className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-[var(--f-hover)] transition-all">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium" style={{ color: 'var(--f-heading)' }}>
                        {new Date(c.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </span>
                      {badgeStatut(c.statut)}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold" style={{ color: 'var(--f-accent)' }}>
                        {c.total != null ? euros(c.total) : '—'}
                      </span>
                      <span style={{ color: 'var(--f-text)', fontSize: '0.7rem' }}>{ouvert ? '▲' : '▼'}</span>
                    </div>
                  </button>
                  {ouvert && (
                    <div className="border-t px-4 py-4 flex flex-col gap-3" style={{ borderColor: 'var(--f-border)' }}>
                      <p className="text-xs rounded-lg px-3 py-2" style={{ background: `color-mix(in srgb, ${s.couleur} 8%, transparent)`, color: s.couleur, border: `1px solid color-mix(in srgb, ${s.couleur} 20%, transparent)` }}>
                        {s.info}
                      </p>
                      {c.lignes && c.lignes.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: 'var(--f-muted)' }}>
                            Produits commandés
                          </p>
                          <div className="flex flex-col gap-1">
                            {c.lignes.map((l, i) => (
                              <div key={i} className="flex items-center justify-between text-sm py-1.5 border-b last:border-0"
                                style={{ borderColor: 'var(--f-border)' }}>
                                <div>
                                  <span style={{ color: 'var(--f-heading)' }}>{l.nom}</span>
                                  {l.epices?.length > 0 && (
                                    <span className="text-xs ml-2" style={{ color: 'var(--f-muted)' }}>
                                      · {l.epices.map(e => e.nom).join(', ')}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 flex-shrink-0">
                                  <span style={{ color: 'var(--f-text)' }}>× {l.quantite ?? 1}</span>
                                  <span style={{ color: 'var(--f-accent)' }}>
                                    {l.prix_unitaire != null ? euros(l.prix_unitaire) : ''}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {c.adresse_livraison && (
                        <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
                          Livraison : {c.adresse_livraison}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Zone danger — Suppression du compte */}
      <div>
        <h2 className="text-lg font-medium mb-4" style={{ color: 'var(--f-danger)' }}>Zone danger</h2>
        <div className="rounded-xl border p-4" style={{ background: 'color-mix(in srgb, var(--f-danger) 8%, transparent)', borderColor: 'color-mix(in srgb, var(--f-danger) 30%, transparent)' }}>
          <p className="text-sm mb-3" style={{ color: 'var(--f-text)' }}>
            La suppression de votre compte est <strong>irréversible</strong>. Toutes vos données (profil, historique de commandes) seront définitivement effacées.
          </p>
          <button onClick={supprimerCompte} disabled={suppressionEnCours}
            className="px-4 py-2 rounded-lg text-sm font-semibold transition-opacity"
            style={{ background: 'color-mix(in srgb, var(--f-danger) 15%, transparent)', color: 'var(--f-danger)', border: '1px solid color-mix(in srgb, var(--f-danger) 40%, transparent)', opacity: suppressionEnCours ? 0.6 : 1 }}>
            {suppressionEnCours ? 'Suppression…' : 'Supprimer mon compte'}
          </button>
        </div>
      </div>
    </div>
  )
}

// Le formulaire n'est affiché qu'une fois le profil chargé : sinon, après un rechargement de la page,
// les champs resteraient vides et « Enregistrer » effacerait le nom et l'adresse du client.
function Profil() {
  const { utilisateur, profil, chargement } = useAuth()
  if (chargement) return <p className="text-sm" style={{ color: 'var(--f-muted)' }}>Chargement…</p>
  if (!utilisateur) return <Navigate to="/connexion" replace state={{ retour: '/profil' }} />
  if (!profil) return <p className="text-sm" style={{ color: 'var(--f-muted)' }}>Chargement du profil…</p>
  return <ContenuProfil key={profil.id} />
}

export default Profil
