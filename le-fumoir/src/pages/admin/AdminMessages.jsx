import { useCallback, useEffect, useState } from 'react'
import { Reply, Trash2, MailOpen, Mail, Inbox } from 'lucide-react'
import { supabase } from '../../supabase'
import { useNotifications } from '../../context/NotificationContext'
import Button from '../../components/ui/Button'

const dateLongue = d => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

// Messages reçus via la page contact, façon boîte mail : ouvrir = lu, répondre = votre messagerie
function AdminMessages() {
  const { confirmer, notifier } = useNotifications()
  const [messages, setMessages] = useState(null)
  const [ouvert, setOuvert] = useState(null)
  const [nonLusSeulement, setNonLusSeulement] = useState(false)

  const charger = useCallback(async () => {
    const { data } = await supabase.from('messages_contact').select('*').order('created_at', { ascending: false })
    setMessages(data || [])
  }, [])

  useEffect(() => { charger() }, [charger])

  async function marquer(m, lu) {
    setMessages(l => l.map(x => (x.id === m.id ? { ...x, lu } : x)))
    await supabase.from('messages_contact').update({ lu }).eq('id', m.id)
    // Met à jour les pastilles du menu (Admin, Messages)
    window.dispatchEvent(new Event('fumoir:compteurs'))
  }

  function ouvrir(m) {
    setOuvert(m.id === ouvert ? null : m.id)
    if (!m.lu) marquer(m, true)
  }

  async function supprimer(m) {
    if (!(await confirmer('Supprimer ce message ?', { danger: true }))) return
    const { error } = await supabase.from('messages_contact').delete().eq('id', m.id)
    if (error) return notifier(error.message, 'erreur')
    setMessages(l => l.filter(x => x.id !== m.id))
    notifier('Message supprimé')
  }

  if (!messages) return <p style={{ color: 'var(--f-muted)' }}>Chargement…</p>

  const nonLus = messages.filter(m => !m.lu).length
  const liste = nonLusSeulement ? messages.filter(m => !m.lu) : messages

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl" style={{ color: 'var(--f-heading)' }}>Messages</h2>
          <p className="text-xs" style={{ color: 'var(--f-muted)' }}>{nonLus} non lu{nonLus > 1 ? 's' : ''} sur {messages.length}</p>
        </div>
        <label className="flex items-center gap-2 text-sm" style={{ color: 'var(--f-text)' }}>
          <input type="checkbox" checked={nonLusSeulement} onChange={e => setNonLusSeulement(e.target.checked)} style={{ accentColor: 'var(--f-accent)' }} />
          Non lus seulement
        </label>
      </div>

      {liste.length === 0 ? (
        <div className="text-center py-14 rounded-xl border" style={{ borderColor: 'var(--f-border)', color: 'var(--f-muted)' }}>
          <Inbox size={32} className="mx-auto mb-2" strokeWidth={1.5} /> Aucun message.
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--f-border)' }}>
          {liste.map(m => (
            <div key={m.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--f-border)', background: 'var(--f-card)' }}>
              <button onClick={() => ouvrir(m)} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-[var(--f-hover)]">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: m.lu ? 'transparent' : 'var(--f-accent)' }} />
                <span className={`w-40 shrink-0 truncate text-sm ${m.lu ? '' : 'font-semibold'}`} style={{ color: 'var(--f-heading)' }}>{m.nom || 'Anonyme'}</span>
                <span className="flex-1 truncate text-sm" style={{ color: m.lu ? 'var(--f-muted)' : 'var(--f-text)' }}>{m.message}</span>
                <span className="text-xs shrink-0 hidden sm:block" style={{ color: 'var(--f-muted)' }}>{new Date(m.created_at).toLocaleDateString('fr-FR')}</span>
              </button>
              {ouvert === m.id && (
                <div className="px-4 pb-4 pl-9 flex flex-col gap-3">
                  <p className="text-xs" style={{ color: 'var(--f-muted)' }}>{m.email} · {dateLongue(m.created_at)}</p>
                  <p className="text-sm whitespace-pre-line" style={{ color: 'var(--f-heading)' }}>{m.message}</p>
                  <div className="flex flex-wrap gap-2">
                    {m.email && (
                      <Button size="sm" icon={<Reply size={14} />}
                        onClick={() => { window.location.href = `mailto:${m.email}?subject=${encodeURIComponent('Re : votre message à PC Le Fumoir')}` }}>
                        Répondre
                      </Button>
                    )}
                    <Button size="sm" variant="secondary" icon={m.lu ? <Mail size={14} /> : <MailOpen size={14} />} onClick={() => marquer(m, !m.lu)}>
                      Marquer {m.lu ? 'non lu' : 'lu'}
                    </Button>
                    <Button size="sm" variant="danger" icon={<Trash2 size={14} />} onClick={() => supprimer(m)}>Supprimer</Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default AdminMessages
