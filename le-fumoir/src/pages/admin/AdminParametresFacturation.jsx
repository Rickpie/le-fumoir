import { useEffect, useState } from 'react'
import { supabase } from '../../supabase'
import ChampFacture from './ChampFacture'
import { CONDITIONS_PAR_DEFAUT, MENTIONS_PAR_DEFAUT } from './facturation'
import { useNotifications } from '../../context/NotificationContext'

function AdminParametresFacturation() {
  const { notifier } = useNotifications()
  const [params, setParams] = useState(null)
  const [chargement, setChargement] = useState(true)
  const [enregistrement, setEnregistrement] = useState(false)
  const [succes, setSucces] = useState(false)

  useEffect(() => {
    supabase.from('parametres_facturation').select('*').limit(1).maybeSingle()
      .then(({ data }) => {
        setParams(data || {
          vendeur_nom: 'Le Fumoir',
          vendeur_adresse: '',
          vendeur_siret: '',
          vendeur_email: '',
          vendeur_telephone: '',
          conditions_paiement: CONDITIONS_PAR_DEFAUT,
          mentions_legales: MENTIONS_PAR_DEFAUT,
        })
        setChargement(false)
      })
  }, [])

  function maj(champ, valeur) {
    setParams(prev => ({ ...prev, [champ]: valeur }))
  }

  async function enregistrer() {
    setEnregistrement(true)
    let error
    if (params.id) {
      ({ error } = await supabase.from('parametres_facturation')
        .update({ ...params, updated_at: new Date().toISOString() })
        .eq('id', params.id))
    } else {
      const res = await supabase.from('parametres_facturation').insert(params).select().single()
      error = res.error
      if (res.data) setParams(res.data)
    }
    if (error) {
      setEnregistrement(false)
      return notifier('Paramètres non enregistrés : ' + error.message, 'erreur')
    }
    setSucces(true)
    setTimeout(() => setSucces(false), 3000)
    setEnregistrement(false)
  }

  if (chargement) return <p style={{ color: 'var(--f-text)' }}>Chargement…</p>

  return (
    <div>
      <h2 className="text-lg font-medium mb-1" style={{ color: 'var(--f-heading)' }}>Paramètres de facturation</h2>
      <p className="text-sm mb-5" style={{ color: 'var(--f-text)' }}>
        Ces informations pré-remplissent automatiquement chaque nouvelle facture.
      </p>

      <div className="flex flex-col gap-4 max-w-2xl">
        {/* Infos vendeur */}
        <div className="rounded-xl border p-4 flex flex-col gap-3" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--f-accent)' }}>Vos informations</p>
          <ChampFacture label="Nom / Raison sociale" value={params.vendeur_nom || ''} onChange={v => maj('vendeur_nom', v)} />
          <ChampFacture label="Adresse complète" value={params.vendeur_adresse || ''} onChange={v => maj('vendeur_adresse', v)} multiline placeholder={"15 rue des Fumeurs\n75001 Paris"} />
          <ChampFacture label="SIRET" value={params.vendeur_siret || ''} onChange={v => maj('vendeur_siret', v)} placeholder="XXX XXX XXX XXXXX" />
          <ChampFacture label="Email" value={params.vendeur_email || ''} onChange={v => maj('vendeur_email', v)} type="email" />
          <ChampFacture label="Téléphone" value={params.vendeur_telephone || ''} onChange={v => maj('vendeur_telephone', v)} placeholder="06 XX XX XX XX" />
        </div>

        {/* Textes par défaut */}
        <div className="rounded-xl border p-4 flex flex-col gap-3" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--f-accent)' }}>Textes par défaut</p>
          <ChampFacture
            label="Conditions de paiement"
            value={params.conditions_paiement || ''}
            onChange={v => maj('conditions_paiement', v)}
            multiline
          />
          <ChampFacture
            label="Mentions légales"
            value={params.mentions_legales || ''}
            onChange={v => maj('mentions_legales', v)}
            multiline
          />
          <div className="rounded-lg p-3 text-xs" style={{ background: 'var(--f-bg)', color: 'var(--f-text)', lineHeight: '1.6' }}>
            <p className="font-semibold mb-1" style={{ color: 'var(--f-heading)' }}>Mentions obligatoires en France :</p>
            <ul className="list-disc pl-4 flex flex-col gap-1">
              <li>Si auto-entrepreneur sans TVA : <span style={{ color: 'var(--f-accent)' }}>TVA non applicable, art. 293 B du CGI</span></li>
              <li>Pénalités de retard (taux légal × 3)</li>
              <li>Indemnité forfaitaire de recouvrement : 40 €</li>
              <li>Absence d'escompte pour paiement anticipé</li>
            </ul>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={enregistrer} disabled={enregistrement}
            className="px-4 py-2 rounded-lg text-sm font-semibold"
            style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)', opacity: enregistrement ? 0.6 : 1 }}>
            {enregistrement ? 'Enregistrement…' : 'Enregistrer'}
          </button>
          {succes && <span className="text-xs" style={{ color: 'var(--f-success)' }}>✓ Enregistré — ces données seront utilisées pour les prochaines factures</span>}
        </div>
      </div>
    </div>
  )
}

export default AdminParametresFacturation
