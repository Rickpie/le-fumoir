import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search, ChevronDown, CreditCard, ChefHat, Truck, Store, FileText, Undo2, Trash2, XCircle, Bell, Printer } from 'lucide-react'
import { supabase } from '../../../supabase'
import { useNotifications } from '../../../context/NotificationContext'
import Button from '../../../components/ui/Button'
import { ETAPES, etape } from './statuts'
import { euros } from '../../../utils/montant'

const date = d => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const surPlace = c => c.adresse_livraison === 'Récupération sur place'
// Raison exacte renvoyée par une fonction serveur (ex. « Commande déjà encaissée ») plutôt qu'un message technique
async function erreurFonction(error) {
  try { return new Error((await error.context.json()).error || error.message) } catch { return error }
}

// Détail d'une commande : ce qu'il faut préparer, et pour qui
function DetailCommande({ c }) {
  // Lignes sans type = produits à préparer ; « remise » et « frais » = montants seulement
  const produits = (c.lignes || []).filter(l => !l.type)
  const frais = (c.lignes || []).filter(l => l.type === 'remise' || l.type === 'frais')
  return (
    <div className="flex flex-col gap-3 pt-3 border-t" style={{ borderColor: 'var(--f-border)' }}>
      <ul className="flex flex-col gap-2">
        {produits.map((l, i) => (
          <li key={i} className="rounded-lg p-3" style={{ background: 'var(--f-bg-subtle)' }}>
            <div className="flex justify-between gap-2">
              <span className="font-semibold" style={{ color: 'var(--f-heading)' }}>
                {l.quantite > 1 && <span style={{ color: 'var(--f-accent)' }}>{l.quantite} × </span>}{l.nom}
              </span>
              <span className="text-sm whitespace-nowrap" style={{ color: 'var(--f-text)' }}>{euros(l.prix_unitaire * (l.quantite || 1))}</span>
            </div>
            {l.epices?.length > 0 && (
              <p className="text-sm mt-1" style={{ color: 'var(--f-text)' }}>
                <span style={{ color: 'var(--f-muted)' }}>Épices : </span>{l.epices.map(e => e.nom).join(', ')}
              </p>
            )}
            {l.inserts?.length > 0 && (
              <p className="text-sm" style={{ color: 'var(--f-text)' }}>
                <span style={{ color: 'var(--f-muted)' }}>Inserts : </span>{l.inserts.map(x => x.nom).join(', ')}
              </p>
            )}
          </li>
        ))}
      </ul>
      {frais.length > 0 && (
        <div className="text-xs flex flex-col gap-0.5" style={{ color: 'var(--f-muted)' }}>
          {frais.map((f, i) => <div key={i} className="flex justify-between"><span>{f.nom}</span><span>{euros(f.prix_unitaire)}</span></div>)}
        </div>
      )}
      <div className="flex justify-between font-semibold" style={{ color: 'var(--f-heading)' }}>
        <span>Total</span><span style={{ color: 'var(--f-accent)' }}>{euros(c.total)}</span>
      </div>
      <div className="text-sm flex items-start gap-2" style={{ color: 'var(--f-text)' }}>
        {surPlace(c) ? <Store size={16} className="shrink-0 mt-0.5" /> : <Truck size={16} className="shrink-0 mt-0.5" />}
        <span>{c.adresse_livraison || 'Adresse non renseignée dans le profil du client'}</span>
      </div>
      <p className="text-[11px]" style={{ color: 'var(--f-muted)' }}>Commande n° {c.id.slice(0, 8).toUpperCase()}</p>
    </div>
  )
}

function Commandes() {
  const { confirmer, notifier } = useNotifications()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const onglet = params.get('onglet') || 'autorisee'
  const [commandes, setCommandes] = useState(null)
  // ?q=<n° de commande> : arrivée depuis la fiche d'un client
  const [recherche, setRecherche] = useState(() => params.get('q') || '')
  const [ouvertes, setOuvertes] = useState({})
  const [action, setAction] = useState(null) // id de la commande en cours de traitement
  const [nouvelle, setNouvelle] = useState(false)
  const [aImprimer, setAImprimer] = useState(null)

  const charger = useCallback(async () => {
    const { data } = await supabase.from('commandes').select('*').order('created_at', { ascending: false })
    const ids = [...new Set((data || []).map(c => c.profil_id).filter(Boolean))]
    const { data: profils } = ids.length
      ? await supabase.from('profils').select('id, prenom, nom, telephone').in('id', ids)
      : { data: [] }
    const parId = Object.fromEntries((profils || []).map(p => [p.id, p]))
    setCommandes((data || []).map(c => ({ ...c, client: parId[c.profil_id] || null })))
    window.dispatchEvent(new Event('fumoir:compteurs')) // pastilles du menu à jour
  }, [])

  useEffect(() => {
    charger()
    // Mise à jour en direct quand une commande arrive ou change
    const canal = supabase.channel('admin-commandes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'commandes' }, payload => {
        if (payload.eventType === 'UPDATE' && payload.new?.statut === 'autorisee' && payload.old?.statut !== 'autorisee') {
          setNouvelle(true)
          setTimeout(() => setNouvelle(false), 15000)
        }
        charger()
      })
      .subscribe()
    return () => { supabase.removeChannel(canal) }
  }, [charger])

  async function executer(c, travail, succes) {
    setAction(c.id)
    try {
      await travail()
      notifier(succes)
      await charger()
    } catch (e) {
      notifier('Action impossible : ' + (e.message || e), 'erreur')
    }
    setAction(null)
  }

  const changerStatut = (c, statut, succes) => executer(c, async () => {
    const { error } = await supabase.from('commandes').update({ statut }).eq('id', c.id)
    if (error) throw error
  }, succes)

  async function encaisser(c) {
    if (!(await confirmer(`Valider la commande de ${nomClient(c)} et encaisser ${euros(c.total)} ?`, { titre: 'Valider et encaisser', texteBouton: 'Encaisser' }))) return
    executer(c, async () => {
      const { error } = await supabase.functions.invoke('capturer-paiement', { body: { commandeId: c.id } })
      if (error) throw await erreurFonction(error)
    }, `Commande encaissée (${euros(c.total)}) — elle passe dans « À préparer »`)
  }

  async function annulerOuRembourser(c) {
    const simpleAnnulation = c.statut === 'autorisee'
    const ok = await confirmer(
      simpleAnnulation
        ? `Refuser la commande de ${nomClient(c)} ?\nLa réservation de ${euros(c.total)} sur sa carte est libérée : il ne paie rien.`
        : `Rembourser ${euros(c.total)} à ${nomClient(c)} ?\nLe client est remboursé sur sa carte et la commande est annulée.`,
      { danger: true, titre: simpleAnnulation ? 'Refuser la commande' : 'Rembourser', texteBouton: simpleAnnulation ? 'Refuser' : 'Rembourser' })
    if (!ok) return
    executer(c, async () => {
      const { error } = await supabase.functions.invoke('rembourser-commande', { body: { commandeId: c.id } })
      if (error) throw await erreurFonction(error)
    }, simpleAnnulation ? 'Commande refusée, rien n\'a été prélevé' : 'Client remboursé')
  }

  async function supprimer(c) {
    if (!(await confirmer('Supprimer définitivement cette commande ?\nCela ne rembourse pas le client.', { danger: true }))) return
    executer(c, async () => {
      const { error } = await supabase.from('commandes').delete().eq('id', c.id)
      if (error) throw error
    }, 'Commande supprimée')
  }

  // Fiche de préparation : imprime seulement cette commande (styles « impression » dans index.css)
  function imprimer(c) {
    setOuvertes(o => ({ ...o, [c.id]: true }))
    setAImprimer(c.id)
    document.body.classList.add('impression')
    setTimeout(() => {
      window.print()
      document.body.classList.remove('impression')
      setAImprimer(null)
    }, 100)
  }

  if (!commandes) return <p style={{ color: 'var(--f-muted)' }}>Chargement des commandes…</p>

  const compte = id => commandes.filter(c => c.statut === id).length
  const etapeCourante = etape(onglet)
  const terme = recherche.trim().toLowerCase()
  const liste = commandes.filter(c =>
    (terme ? true : c.statut === onglet) &&
    (!terme || nomClient(c).toLowerCase().includes(terme) || c.id.toLowerCase().startsWith(terme)))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-2xl" style={{ color: 'var(--f-heading)' }}>Commandes</h2>
        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--f-muted)' }} />
          <input value={recherche} onChange={e => setRecherche(e.target.value)} placeholder="Client ou n° de commande…" aria-label="Rechercher une commande"
            className="w-full pl-9 pr-3 py-2 rounded-lg border text-sm outline-none"
            style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)', color: 'var(--f-heading)' }} />
        </div>
      </div>

      {nouvelle && (
        <div className="flex items-center gap-2 rounded-xl border px-4 py-3 text-sm"
          style={{ borderColor: 'var(--f-purple)', background: 'color-mix(in srgb, var(--f-purple) 10%, transparent)', color: 'var(--f-heading)' }}>
          <Bell size={16} style={{ color: 'var(--f-purple)' }} /> Nouvelle commande payée à valider !
        </div>
      )}

      {/* Étapes */}
      {!terme && (
        <div className="flex gap-1 overflow-x-auto pb-1 -mx-1 px-1">
          {ETAPES.map(e => {
            const n = compte(e.id)
            const actif = onglet === e.id
            return (
              <button key={e.id} onClick={() => setParams({ onglet: e.id })}
                className="shrink-0 flex items-center gap-2 text-sm px-3 py-2 rounded-lg border whitespace-nowrap"
                style={actif
                  ? { borderColor: e.couleur, background: 'var(--f-card)', color: 'var(--f-heading)' }
                  : { borderColor: 'transparent', color: e.id === 'en_attente' || e.id === 'annulee' ? 'var(--f-muted)' : 'var(--f-text)' }}>
                {e.label}
                {n > 0 && <span className="text-xs font-bold px-1.5 rounded-full" style={{ background: e.couleur, color: 'var(--f-on-accent)' }}>{n}</span>}
              </button>
            )
          })}
        </div>
      )}
      {!terme && <p className="text-xs -mt-2" style={{ color: 'var(--f-muted)' }}>{etapeCourante.aide}</p>}

      {liste.length === 0 && (
        <p className="text-center py-14 rounded-xl border text-sm" style={{ borderColor: 'var(--f-border)', color: 'var(--f-muted)' }}>
          {terme ? 'Aucune commande ne correspond.' : `Aucune commande « ${etapeCourante.label.toLowerCase()} ».`}
        </p>
      )}

      <div className="flex flex-col gap-3">
        {liste.map(c => {
          const ouverte = ouvertes[c.id] ?? ['autorisee', 'confirmee', 'en_preparation'].includes(c.statut)
          const occupe = action === c.id
          const nbArticles = (c.lignes || []).filter(l => !l.type).reduce((s, l) => s + (l.quantite || 1), 0)
          return (
            <article key={c.id} className={`rounded-xl border p-4 flex flex-col gap-3 ${aImprimer === c.id ? 'a-imprimer' : ''}`}
              style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)', borderLeft: `3px solid ${etape(c.statut).couleur}` }}>
              <button className="flex flex-wrap items-center gap-x-3 gap-y-1 text-left" onClick={() => setOuvertes(o => ({ ...o, [c.id]: !ouverte }))}>
                <span className="font-semibold" style={{ color: 'var(--f-heading)' }}>{nomClient(c)}</span>
                {terme && <span className="text-xs px-2 py-0.5 rounded-full" style={{ color: etape(c.statut).couleur, border: `1px solid ${etape(c.statut).couleur}` }}>{etape(c.statut).label}</span>}
                <span className="text-xs" style={{ color: 'var(--f-muted)' }}>{date(c.created_at)} · {nbArticles} article{nbArticles > 1 ? 's' : ''} · {surPlace(c) ? 'retrait sur place' : 'livraison'}</span>
                <span className="ml-auto font-semibold" style={{ color: 'var(--f-accent)' }}>{euros(c.total)}</span>
                <ChevronDown size={16} style={{ color: 'var(--f-muted)', transform: ouverte ? 'rotate(180deg)' : 'none' }} />
              </button>

              {ouverte && <DetailCommande c={c} />}

              {/* Actions selon l'étape */}
              <div className="flex flex-wrap items-center gap-2 no-print">
                {c.statut === 'autorisee' && <>
                  <Button size="sm" disabled={occupe} icon={<CreditCard size={15} />} onClick={() => encaisser(c)}>Valider et encaisser</Button>
                  <Button size="sm" variant="ghost" disabled={occupe} icon={<XCircle size={15} />} onClick={() => annulerOuRembourser(c)}>Refuser</Button>
                </>}
                {c.statut === 'confirmee' &&
                  <Button size="sm" disabled={occupe} icon={<ChefHat size={15} />} onClick={() => changerStatut(c, 'en_preparation', 'Commande passée en préparation')}>Commencer la préparation</Button>}
                {c.statut === 'en_preparation' &&
                  <Button size="sm" disabled={occupe} icon={surPlace(c) ? <Store size={15} /> : <Truck size={15} />}
                    onClick={() => changerStatut(c, 'expediee', surPlace(c) ? 'Commande marquée comme retirée' : 'Commande marquée comme expédiée')}>
                    {surPlace(c) ? 'Marquer comme retirée' : 'Marquer comme expédiée'}
                  </Button>}
                {['confirmee', 'en_preparation', 'expediee'].includes(c.statut) &&
                  <Button size="sm" variant="secondary" icon={<FileText size={15} />} onClick={() => navigate(`/admin/facture/${c.id}`)}>Facture</Button>}
                {['autorisee', 'confirmee', 'en_preparation'].includes(c.statut) &&
                  <Button size="sm" variant="ghost" icon={<Printer size={15} />} onClick={() => imprimer(c)}>Fiche de préparation</Button>}
                {['confirmee', 'en_preparation', 'expediee'].includes(c.statut) &&
                  <Button size="sm" variant="ghost" disabled={occupe} icon={<Undo2 size={15} />} onClick={() => annulerOuRembourser(c)}>Rembourser</Button>}
                {['en_attente', 'annulee'].includes(c.statut) &&
                  <Button size="sm" variant="danger" disabled={occupe} icon={<Trash2 size={15} />} onClick={() => supprimer(c)}>Supprimer</Button>}
                {c.statut === 'en_preparation' &&
                  <button className="text-xs ml-auto" style={{ color: 'var(--f-muted)' }} onClick={() => changerStatut(c, 'confirmee', 'Commande remise « à préparer »')}>Revenir à « à préparer »</button>}
                {c.statut === 'expediee' &&
                  <button className="text-xs ml-auto" style={{ color: 'var(--f-muted)' }} onClick={() => changerStatut(c, 'en_preparation', 'Commande remise en préparation')}>Revenir à « en préparation »</button>}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}

function nomClient(c) {
  return [c.client?.prenom, c.client?.nom].filter(Boolean).join(' ') || 'Client inconnu'
}

export default Commandes
