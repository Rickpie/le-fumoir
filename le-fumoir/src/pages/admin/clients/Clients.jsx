import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Search, X, Mail, Phone, MapPin, Ban, Trash2, ShoppingBag, MessageSquare } from 'lucide-react'
import { supabase } from '../../../supabase'
import { useNotifications } from '../../../context/NotificationContext'
import Button from '../../../components/ui/Button'
import { etape } from '../commandes/statuts'
import { euros } from '../../../utils/montant'

const dateCourte = d => (d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')
const PAYEES = ['confirmee', 'en_preparation', 'expediee']
const nomComplet = c => [c.prenom, c.nom].filter(Boolean).join(' ') || c.email || 'Sans nom'

function FicheClient({ client, messages, onFerme, onMaj, onSupprime }) {
  const { confirmer, notifier } = useNotifications()
  const [note, setNote] = useState(client.note_admin || '')

  async function enregistrerNote() {
    if (note === (client.note_admin || '')) return
    // Table à part, lisible par l'admin seulement (jamais par le client)
    const { error } = await supabase.from('notes_clients').upsert({ profil_id: client.id, note, updated_at: new Date().toISOString() })
    if (error) return notifier('Note non enregistrée : ' + error.message, 'erreur')
    onMaj({ note_admin: note })
    notifier('Note enregistrée')
  }

  async function basculerBan() {
    const banni = !client.banni
    if (banni && !(await confirmer(`Bannir ${nomComplet(client)} ?\nCe compte ne pourra plus se connecter ni commander.`, { danger: true, texteBouton: 'Bannir' }))) return
    const { error } = await supabase.from('profils').update({ banni }).eq('id', client.id)
    if (error) return notifier(error.message, 'erreur')
    onMaj({ banni })
    notifier(banni ? 'Client banni' : 'Client réactivé')
  }

  async function supprimer() {
    if (!(await confirmer(`Supprimer définitivement le compte de ${nomComplet(client)} ?\nSes commandes restent dans l'historique.`, { danger: true, titre: 'Supprimer le compte' }))) return
    const { error } = await supabase.functions.invoke('admin-supprimer-utilisateur', { body: { userId: client.id } })
    if (error) {
      let raison = error.message
      try { raison = (await error.context.json()).error || raison } catch { /* message par défaut */ }
      return notifier('Suppression impossible : ' + raison, 'erreur')
    }
    notifier('Compte supprimé')
    onSupprime()
  }

  const ligne = (Icon, contenu) => contenu && (
    <p className="flex items-start gap-2 text-sm" style={{ color: 'var(--f-text)' }}><Icon size={15} className="shrink-0 mt-0.5" style={{ color: 'var(--f-muted)' }} />{contenu}</p>
  )

  return (
    <>
      <motion.div className="fixed inset-0 z-40" style={{ background: 'rgba(0,0,0,0.55)' }}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onFerme} />
      <motion.aside className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-lg flex flex-col border-l"
        style={{ background: 'var(--f-bg)', borderColor: 'var(--f-border)' }}
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}>
        <header className="flex items-start justify-between gap-3 px-5 py-4 border-b" style={{ borderColor: 'var(--f-border)' }}>
          <div>
            <h2 className="text-xl" style={{ color: 'var(--f-heading)' }}>{nomComplet(client)}</h2>
            <p className="text-xs" style={{ color: 'var(--f-muted)' }}>
              Client depuis le {dateCourte(client.created_at)}{client.banni && <span style={{ color: 'var(--f-danger)' }}> · BANNI</span>}
            </p>
          </div>
          <button onClick={onFerme} aria-label="Fermer" style={{ color: 'var(--f-muted)' }}><X size={22} /></button>
        </header>

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">
          <section className="flex flex-col gap-2">
            {ligne(Mail, client.email && <a href={`mailto:${client.email}`} style={{ color: 'var(--f-accent)' }}>{client.email}</a>)}
            {ligne(Phone, client.telephone && <a href={`tel:${client.telephone}`} style={{ color: 'var(--f-accent)' }}>{client.telephone}</a>)}
            {ligne(MapPin, [client.adresse, client.code_postal].filter(Boolean).join(' — '))}
          </section>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium" style={{ color: 'var(--f-text)' }}>Note privée (visible par vous seul)</span>
            <textarea value={note} onChange={e => setNote(e.target.value)} onBlur={enregistrerNote} rows={3}
              placeholder="ex : préfère le retrait sur place, allergique aux noix…"
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none resize-y"
              style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)', color: 'var(--f-heading)' }} />
          </label>

          <section className="flex flex-col gap-2">
            <h3 className="text-sm uppercase tracking-wider flex items-center gap-2" style={{ color: 'var(--f-muted)' }}>
              <ShoppingBag size={14} /> Commandes ({client.commandes.length}) · {euros(client.depense)} dépensés
            </h3>
            {client.commandes.length === 0 && <p className="text-sm" style={{ color: 'var(--f-muted)' }}>Aucune commande.</p>}
            {client.commandes.map(c => (
              <Link key={c.id} to={`/admin/commandes?q=${c.id.slice(0, 8)}`}
                className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-[var(--f-hover)]"
                style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)' }}>
                <span style={{ color: 'var(--f-text)' }}>{dateCourte(c.created_at)}</span>
                <span className="text-xs" style={{ color: etape(c.statut).couleur }}>{etape(c.statut).label}</span>
                <span className="font-semibold" style={{ color: 'var(--f-accent)' }}>{euros(c.total)}</span>
              </Link>
            ))}
          </section>

          {messages.length > 0 && (
            <section className="flex flex-col gap-2">
              <h3 className="text-sm uppercase tracking-wider flex items-center gap-2" style={{ color: 'var(--f-muted)' }}>
                <MessageSquare size={14} /> Messages ({messages.length})
              </h3>
              {messages.map(m => (
                <div key={m.id} className="rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)' }}>
                  <p className="text-xs mb-1" style={{ color: 'var(--f-muted)' }}>{dateCourte(m.created_at)}</p>
                  <p className="whitespace-pre-line" style={{ color: 'var(--f-text)' }}>{m.message}</p>
                </div>
              ))}
            </section>
          )}
        </div>

        <footer className="flex flex-wrap gap-2 px-5 py-3 border-t" style={{ borderColor: 'var(--f-border)', background: 'var(--f-sidebar)' }}>
          <Button size="sm" variant="secondary" icon={<Ban size={14} />} onClick={basculerBan}>{client.banni ? 'Réactiver' : 'Bannir'}</Button>
          <Button size="sm" variant="danger" icon={<Trash2 size={14} />} onClick={supprimer}>Supprimer le compte</Button>
        </footer>
      </motion.aside>
    </>
  )
}

function Clients() {
  const [clients, setClients] = useState(null)
  const [messages, setMessages] = useState([])
  const [recherche, setRecherche] = useState('')
  const [filtre, setFiltre] = useState('tous')
  const [ouvert, setOuvert] = useState(null)

  const charger = useCallback(async () => {
    const [{ data: profils }, { data: commandes }, { data: msgs }, { data: notes }] = await Promise.all([
      supabase.from('profils').select('*').neq('role', 'admin'),
      supabase.from('commandes').select('id, profil_id, statut, total, created_at').neq('statut', 'en_attente').order('created_at', { ascending: false }),
      supabase.from('messages_contact').select('*').order('created_at', { ascending: false }),
      supabase.from('notes_clients').select('profil_id, note'),
    ])
    const noteDe = Object.fromEntries((notes || []).map(n => [n.profil_id, n.note]))
    setMessages(msgs || [])
    setClients((profils || []).map(p => {
      const leurs = (commandes || []).filter(c => c.profil_id === p.id)
      return { ...p, note_admin: noteDe[p.id] || '', commandes: leurs, depense: leurs.filter(c => PAYEES.includes(c.statut)).reduce((s, c) => s + (parseFloat(c.total) || 0), 0) }
    }).sort((a, b) => b.depense - a.depense || nomComplet(a).localeCompare(nomComplet(b), 'fr')))
  }, [])

  useEffect(() => { charger() }, [charger])

  if (!clients) return <p style={{ color: 'var(--f-muted)' }}>Chargement des clients…</p>

  const terme = recherche.trim().toLowerCase()
  const liste = clients.filter(c =>
    (filtre === 'tous' || (filtre === 'acheteurs' && c.depense > 0) || (filtre === 'bannis' && c.banni)) &&
    (!terme || [c.prenom, c.nom, c.email, c.telephone].join(' ').toLowerCase().includes(terme)))
  const clientOuvert = ouvert && clients.find(c => c.id === ouvert)
  const messagesDe = c => messages.filter(m => c.email && m.email?.toLowerCase() === c.email.toLowerCase())

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl" style={{ color: 'var(--f-heading)' }}>Clients</h2>
          <p className="text-xs" style={{ color: 'var(--f-muted)' }}>{clients.length} compte{clients.length > 1 ? 's' : ''} · {clients.filter(c => c.depense > 0).length} avec au moins un achat</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--f-muted)' }} />
          <input value={recherche} onChange={e => setRecherche(e.target.value)} placeholder="Nom, email, téléphone…" aria-label="Rechercher un client"
            className="w-full pl-9 pr-3 py-2 rounded-lg border text-sm outline-none"
            style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)', color: 'var(--f-heading)' }} />
        </div>
      </div>

      <div className="flex gap-1">
        {[['tous', 'Tous'], ['acheteurs', 'Ont acheté'], ['bannis', 'Bannis']].map(([id, label]) => (
          <button key={id} onClick={() => setFiltre(id)} className="text-xs px-3 py-1.5 rounded-full border"
            style={filtre === id ? { background: 'var(--f-accent)', borderColor: 'var(--f-accent)', color: 'var(--f-on-accent)' } : { borderColor: 'var(--f-border)', color: 'var(--f-text)' }}>
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--f-border)' }}>
        {liste.length === 0 && <p className="text-center py-12 text-sm" style={{ color: 'var(--f-muted)' }}>Aucun client.</p>}
        {liste.map(c => (
          <button key={c.id} onClick={() => setOuvert(c.id)}
            className="w-full flex flex-wrap md:flex-nowrap items-center gap-x-4 gap-y-1 px-4 py-3 border-b last:border-b-0 text-left hover:bg-[var(--f-hover)]"
            style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)' }}>
            <span className="font-medium flex-1 min-w-[160px]" style={{ color: c.banni ? 'var(--f-danger)' : 'var(--f-heading)' }}>
              {nomComplet(c)}{c.banni && ' (banni)'}
            </span>
            <span className="text-xs md:w-56 truncate" style={{ color: 'var(--f-muted)' }}>{c.email || '—'}</span>
            <span className="text-xs md:w-24" style={{ color: 'var(--f-text)' }}>{c.commandes.length} cmd</span>
            <span className="text-sm font-semibold md:w-24 text-right" style={{ color: 'var(--f-accent)' }}>{euros(c.depense)}</span>
          </button>
        ))}
      </div>

      <AnimatePresence>
        {clientOuvert && (
          <FicheClient key={clientOuvert.id} client={clientOuvert} messages={messagesDe(clientOuvert)}
            onFerme={() => setOuvert(null)}
            onMaj={champs => setClients(l => l.map(c => (c.id === clientOuvert.id ? { ...c, ...champs } : c)))}
            onSupprime={() => { setOuvert(null); charger() }} />
        )}
      </AnimatePresence>
    </div>
  )
}

export default Clients
