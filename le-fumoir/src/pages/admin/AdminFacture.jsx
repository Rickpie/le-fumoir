import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../../supabase'
import ChampFacture from './ChampFacture'
import { CONDITIONS_PAR_DEFAUT, MENTIONS_PAR_DEFAUT, styleChamp, styleLibelle } from './facturation'
import { euros } from '../../utils/montant'
import { libelleMode, dateFr } from './compta/donnees'
import PaiementFacture from './compta/PaiementFacture'
import { fabriquerPdf, partagerPdf } from '../../utils/facturePdf'

function AdminFacture() {
  // /admin/facture/:commandeId      : facture d'une commande du site
  // /admin/facture/vente/:mouvementId : facture d'une vente du livre des recettes (espèces, Wero…)
  // /admin/facture/libre/:factureId   : facture faite à la main (« nouvelle » pour en créer une)
  const { commandeId, mouvementId, factureId } = useParams()
  const lien = mouvementId ? { mouvement_id: mouvementId } : commandeId ? { commande_id: commandeId } : null
  const [colonne, valeurLien] = lien ? Object.entries(lien)[0] : []
  const creationLancee = useRef(false) // évite de créer deux factures libres si la page se charge deux fois
  const navigate = useNavigate()
  const [facture, setFacture] = useState(null)
  const [chargement, setChargement] = useState(true)
  const [enregistrement, setEnregistrement] = useState(false)
  const [succes, setSucces] = useState(false)
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState('') // '' | 'preparation' | message affiché après l'envoi
  const [pdfPret, setPdfPret] = useState(null) // PDF prêt, si le navigateur demande d'appuyer à nouveau
  // /admin/facture/exemple : facture fictive pour voir le rendu (rien n'est lu ni écrit côté commandes et factures)
  const exemple = commandeId === 'exemple'

  async function _initialiserFacture() {
    if (exemple) {
      const { data: params } = await supabase.from('parametres_facturation').select('*').limit(1).maybeSingle()
      setFacture({
        numero: `FAC-${new Date().getFullYear()}-000`,
        date_emission: new Date().toISOString().split('T')[0],
        vendeur_nom: params?.vendeur_nom || 'Le Fumoir',
        vendeur_adresse: params?.vendeur_adresse || '',
        vendeur_siret: params?.vendeur_siret || '',
        vendeur_email: params?.vendeur_email || '',
        vendeur_telephone: params?.vendeur_telephone || '',
        client_nom: 'Jeanne Exemple',
        client_adresse: '12 rue des Lilas\n44000 Nantes',
        client_email: 'jeanne.exemple@exemple.fr',
        nature_operation: 'Livraison de biens',
        lignes: [
          { description: 'Magret de canard fumé', quantite: 1, prix_ht: 27 },
          { description: 'Filet mignon fumé', quantite: 2, prix_ht: 22 },
        ],
        tva_applicable: false,
        tva_taux: 5.5,
        notes: '',
        conditions_paiement: params?.conditions_paiement || CONDITIONS_PAR_DEFAUT,
        mentions_legales: params?.mentions_legales || MENTIONS_PAR_DEFAUT,
      })
      setChargement(false)
      return
    }
    if (factureId && factureId !== 'nouvelle') {
      const { data } = await supabase.from('factures').select('*').eq('id', factureId).maybeSingle()
      setFacture(data)
      setChargement(false)
      return
    }
    if (factureId === 'nouvelle') {
      if (creationLancee.current) return
      creationLancee.current = true
    }
    const { data: existante } = lien
      ? await supabase.from('factures').select('*').eq(colonne, valeurLien).maybeSingle()
      : { data: null }

    if (existante) {
      setFacture(existante)
      setChargement(false)
      return
    }

    const [{ data: commande }, { data: vente }, { data: params }] = await Promise.all([
      !commandeId ? { data: null } : supabase.from('commandes').select('*, profils(prenom, nom, email, adresse, code_postal)').eq('id', commandeId).single(),
      mouvementId ? supabase.from('compta_mouvements').select('*').eq('id', mouvementId).single() : { data: null },
      supabase.from('parametres_facturation').select('*').limit(1).maybeSingle(),
    ])
    if (lien && !commande && !vente) { setChargement(false); return }

    const annee = new Date().getFullYear()
    const { data: numeros } = await supabase.from('factures').select('numero').like('numero', `FAC-${annee}-%`)
    const dernier = Math.max(0, ...(numeros || []).map(f => parseInt(f.numero.split('-')[2]) || 0))
    const numero = `FAC-${annee}-${String(dernier + 1).padStart(3, '0')}`

    const nouvelleFacture = {
      ...lien,
      numero,
      date_livraison: vente?.date || null,
      date_emission: new Date().toISOString().split('T')[0],
      vendeur_nom: params?.vendeur_nom || 'Le Fumoir',
      vendeur_adresse: params?.vendeur_adresse || '',
      vendeur_siret: params?.vendeur_siret || '',
      vendeur_email: params?.vendeur_email || '',
      vendeur_telephone: params?.vendeur_telephone || '',
      client_nom: vente ? vente.tiers : `${commande?.profils?.prenom || ''} ${commande?.profils?.nom || ''}`.trim(),
      client_adresse: vente ? '' : [commande?.profils?.adresse, commande?.profils?.code_postal].filter(Boolean).join(' ') || '',
      client_email: vente ? '' : commande?.profils?.email || '',
      // Vente hors site : une seule ligne au montant encaissé, à détailler si besoin
      lignes: !lien
        ? [{ description: '', quantite: 1, prix_ht: 0 }]
        : vente
        ? [{ description: vente.libelle, quantite: 1, prix_ht: parseFloat(vente.montant) || 0 }]
        : (commande?.lignes || []).map(l => ({
          description: l.nom || '',
          quantite: l.quantite || 1,
          prix_ht: parseFloat(l.prix_unitaire) || 0,
        })),
      tva_applicable: false,
      tva_taux: 5.5,
      notes: commande?.notes || '',
      conditions_paiement: vente
        ? `Réglée ${vente.mode_paiement === 'especes' ? 'en espèces' : `par ${libelleMode(vente.mode_paiement).toLowerCase()}`} le ${dateFr(vente.date)}.`
        : params?.conditions_paiement || CONDITIONS_PAR_DEFAUT,
      mentions_legales: params?.mentions_legales || MENTIONS_PAR_DEFAUT,
      statut: 'brouillon',
    }

    const { data: created } = await supabase.from('factures').insert(nouvelleFacture).select().single()
    // Le livre des recettes renvoie vers cette facture
    if (created && vente && !vente.reference) {
      await supabase.from('compta_mouvements').update({ reference: created.numero }).eq('id', vente.id)
    }
    if (factureId === 'nouvelle') {
      if (created) navigate(`/admin/facture/libre/${created.id}`, { replace: true })
      else { setErreur("La facture n'a pas pu être créée (rechargez la page)."); setChargement(false) }
      return
    }
    // Échec (ex. facture créée au même moment dans un autre onglet) : on reprend celle qui existe
    const { data: enBase } = created ? { data: created } : await supabase.from('factures').select('*').eq(colonne, valeurLien).maybeSingle()
    setFacture(enBase || nouvelleFacture)
    setChargement(false)
  }

  async function initialiserFacture() {
    try { await _initialiserFacture() } catch { setChargement(false) }
  }

  const cle = factureId || valeurLien
  useEffect(() => {
    if (!cle) return
    setChargement(true)
    initialiserFacture()
    // rechargé seulement quand on change de facture, de commande ou de vente
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle])

  function maj(champ, valeur) {
    setFacture(prev => ({ ...prev, [champ]: valeur }))
  }

  function majLigne(index, champ, valeur) {
    const lignes = [...facture.lignes]
    lignes[index] = { ...lignes[index], [champ]: valeur }
    maj('lignes', lignes)
  }

  function ajouterLigne() {
    maj('lignes', [...(facture.lignes || []), { description: '', quantite: 1, prix_ht: 0 }])
  }

  function supprimerLigne(index) {
    maj('lignes', facture.lignes.filter((_, i) => i !== index))
  }

  async function enregistrer() {
    setEnregistrement(true)
    setErreur('')
    const { error } = facture.id
      ? await supabase.from('factures').update({ ...facture, updated_at: new Date().toISOString() }).eq('id', facture.id)
      : { error: { message: "la facture n'a pas pu être créée en base (rechargez la page)" } }
    if (error) {
      setErreur('Non enregistré : ' + error.message)
      setEnregistrement(false)
      return false
    }
    setSucces(true)
    setTimeout(() => setSucces(false), 3000)
    setEnregistrement(false)
    return true
  }

  // Enregistre (sauf exemple), fabrique le PDF puis ouvre le menu « Partager » du téléphone
  async function envoyer() {
    setPdfPret(null)
    if (!exemple && !(await enregistrer())) return
    setEnvoi('preparation')
    try {
      const fichier = await fabriquerPdf(document.getElementById('facture-print'), `Facture-${facture.numero || 'brouillon'}.pdf`)
      await partager(fichier)
    } catch (err) {
      setEnvoi('PDF impossible : ' + (err.message || err))
    }
  }

  async function partager(fichier) {
    const resultat = await partagerPdf(fichier, `Facture ${facture.numero} — ${facture.vendeur_nom}`)
    if (resultat === 'geste') { setPdfPret(fichier); setEnvoi(''); return }
    setPdfPret(null)
    setEnvoi(resultat === 'telecharge' ? 'PDF téléchargé : joignez-le à votre email.' : '')
  }

  if (chargement) return <p style={{ color: 'var(--f-text)' }}>Chargement…</p>
  if (!facture) return <p style={{ color: 'var(--f-text)' }}>{erreur || (mouvementId ? 'Vente introuvable.' : commandeId ? 'Commande introuvable.' : 'Facture introuvable.')}</p>

  const totalHT = (facture.lignes || []).reduce((sum, l) =>
    sum + ((parseFloat(l.prix_ht) || 0) * (parseInt(l.quantite) || 1)), 0)
  const montantTVA = facture.tva_applicable ? totalHT * (parseFloat(facture.tva_taux) || 0) / 100 : 0
  const totalTTC = totalHT + montantTVA

  const dateLongue = jour => (jour
    ? new Date(jour + 'T12:00:00').toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
    : '')
  const dateFormatee = dateLongue(facture.date_emission)

  return (
    <div>
      {/* ─── Zone édition (masquée à l'impression) ─── */}
      <div className="no-print">
        <div className="flex items-center gap-3 mb-5 flex-wrap">
          <button onClick={() => navigate(-1)} style={{ color: 'var(--f-text)', fontSize: '0.875rem', background: 'none', border: 'none', cursor: 'pointer' }}>
            ← Retour
          </button>
          <h2 className="text-lg font-medium" style={{ color: 'var(--f-heading)' }}>Facture {facture.numero}</h2>
        </div>
        {exemple && (
          <p className="text-sm rounded-lg p-3 mb-4" style={{ background: 'color-mix(in srgb, var(--f-amber) 12%, transparent)', color: 'var(--f-heading)' }}>
            Exemple fictif : vos informations viennent du « Modèle de facture », le client et les lignes sont inventés.
            Vous pouvez tout modifier pour essayer et imprimer, rien n'est enregistré.
          </p>
        )}

        {/* Grille vendeur / client */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="rounded-xl border p-4 flex flex-col gap-3" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--f-accent)' }}>Vendeur</p>
            <ChampFacture label="Nom / Raison sociale" value={facture.vendeur_nom} onChange={v => maj('vendeur_nom', v)} />
            <ChampFacture label="Adresse" value={facture.vendeur_adresse} onChange={v => maj('vendeur_adresse', v)} multiline />
            <ChampFacture label="SIRET" value={facture.vendeur_siret} onChange={v => maj('vendeur_siret', v)} placeholder="XXX XXX XXX XXXXX" />
            <ChampFacture label="Email" value={facture.vendeur_email} onChange={v => maj('vendeur_email', v)} type="email" />
            <ChampFacture label="Téléphone" value={facture.vendeur_telephone} onChange={v => maj('vendeur_telephone', v)} />
          </div>

          <div className="rounded-xl border p-4 flex flex-col gap-3" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--f-accent)' }}>Client &amp; Référence</p>
            <ChampFacture label="Nom complet ou raison sociale" value={facture.client_nom} onChange={v => maj('client_nom', v)} />
            <ChampFacture label="Adresse de facturation" value={facture.client_adresse} onChange={v => maj('client_adresse', v)} multiline placeholder="Adresse complète du client" />
            <ChampFacture label="SIREN du client (professionnel)" value={facture.client_siren || ''} onChange={v => maj('client_siren', v)} placeholder="Vide pour un particulier" />
            <ChampFacture label="Adresse de livraison (si différente)" value={facture.adresse_livraison || ''} onChange={v => maj('adresse_livraison', v)} multiline />
            <ChampFacture label="Email" value={facture.client_email} onChange={v => maj('client_email', v)} type="email" />
            <ChampFacture label="N° de facture" value={facture.numero || ''} onChange={v => maj('numero', v)} />
            <ChampFacture label="Date d'émission" value={facture.date_emission || ''} onChange={v => maj('date_emission', v)} type="date" />
            <ChampFacture label="Date de la vente / livraison" value={facture.date_livraison || ''} onChange={v => maj('date_livraison', v || null)} type="date" />
            <ChampFacture label="À payer au plus tard le (professionnel)" value={facture.date_echeance || ''} onChange={v => maj('date_echeance', v || null)} type="date" />
            <ChampFacture label="Nature de l'opération" value={facture.nature_operation || ''} onChange={v => maj('nature_operation', v)} placeholder="Livraison de biens" />
          </div>
        </div>

        {/* Lignes */}
        <div className="rounded-xl border p-4 mb-4" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--f-accent)' }}>Lignes de la facture</p>
            <button onClick={ajouterLigne} className="text-xs px-3 py-1.5 rounded-lg font-medium"
              style={{ background: 'var(--f-bg)', color: 'var(--f-heading)', border: '1px solid var(--f-border)' }}>
              + Ajouter une ligne
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {(facture.lignes || []).map((ligne, i) => (
              // Téléphone : désignation sur toute la largeur, puis quantité et prix en dessous
              <div key={i} className="grid items-end gap-2 grid-cols-[64px_1fr_28px] sm:grid-cols-[1fr_70px_120px_28px] pb-2 sm:pb-0 border-b sm:border-0"
                style={{ borderColor: 'var(--f-border)' }}>
                <div className="col-span-3 sm:col-span-1">
                  {i === 0 && <span style={styleLibelle}>Désignation</span>}
                  <input value={ligne.description || ''} onChange={e => majLigne(i, 'description', e.target.value)}
                    placeholder="Description" style={styleChamp} />
                </div>
                <div>
                  {i === 0 && <span style={styleLibelle}>Qté</span>}
                  <input type="number" min="1" value={ligne.quantite || 1}
                    onChange={e => majLigne(i, 'quantite', parseInt(e.target.value) || 1)} style={styleChamp} />
                </div>
                <div>
                  {i === 0 && <span style={styleLibelle}>Prix unit. HT (€)</span>}
                  <input type="number" step="0.01" value={ligne.prix_ht ?? 0}
                    onChange={e => majLigne(i, 'prix_ht', parseFloat(e.target.value) || 0)} style={styleChamp} />
                </div>
                <button onClick={() => supprimerLigne(i)} aria-label="Supprimer la ligne" title="Supprimer la ligne"
                  style={{ color: 'var(--f-danger)', fontSize: '1.2rem', background: 'none', border: 'none', cursor: 'pointer', paddingBottom: i === 0 ? '0' : undefined }}>
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-4 mt-4 pt-4 border-t" style={{ borderColor: 'var(--f-border)' }}>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={!!facture.tva_applicable}
                onChange={e => maj('tva_applicable', e.target.checked)} />
              <span className="text-sm" style={{ color: 'var(--f-text)' }}>TVA applicable</span>
            </label>
            {facture.tva_applicable && (
              <div className="flex items-center gap-2">
                <span className="text-sm" style={{ color: 'var(--f-text)' }}>Taux :</span>
                <input type="number" step="0.1" value={facture.tva_taux ?? 5.5}
                  onChange={e => maj('tva_taux', parseFloat(e.target.value))}
                  style={{ ...styleChamp, width: '80px' }} />
                <span className="text-sm" style={{ color: 'var(--f-text)' }}>%</span>
              </div>
            )}
          </div>
        </div>

        {/* Notes / Conditions / Mentions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
          <ChampFacture label="Notes (optionnel)" value={facture.notes || ''} onChange={v => maj('notes', v)} multiline placeholder="Informations complémentaires…" />
          <ChampFacture label="Conditions de paiement" value={facture.conditions_paiement || ''} onChange={v => maj('conditions_paiement', v)} multiline />
          <ChampFacture label="Mentions légales" value={facture.mentions_legales || ''} onChange={v => maj('mentions_legales', v)} multiline />
        </div>

        {/* Facture faite à la main : inscrire le paiement au livre des recettes */}
        {factureId && facture.id && (
          <PaiementFacture facture={facture} total={totalTTC} enregistrer={enregistrer}
            onLie={id => maj('mouvement_id', id)} />
        )}

        {/* Actions */}
        <div className="flex gap-3 items-center flex-wrap mb-8">
          {!exemple && (
            <button onClick={enregistrer} disabled={enregistrement}
              className="px-4 py-2 rounded-lg text-sm font-semibold"
              style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)', opacity: enregistrement ? 0.6 : 1 }}>
              {enregistrement ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          )}
          {pdfPret ? (
            <button onClick={() => partager(pdfPret)}
              className="px-4 py-2 rounded-lg text-sm font-semibold"
              style={{ background: 'var(--f-accent)', color: 'var(--f-on-accent)' }}>
              PDF prêt : envoyer
            </button>
          ) : (
            <button onClick={envoyer} disabled={envoi === 'preparation' || enregistrement}
              className="px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-60"
              style={{ background: 'var(--f-card)', color: 'var(--f-accent)', border: '1px solid var(--f-accent)' }}
              title="Fabrique le PDF et l'envoie par email, WhatsApp… (sur ordinateur : le télécharge)">
              {envoi === 'preparation' ? 'Préparation du PDF…' : 'Envoyer (PDF)'}
            </button>
          )}
          <button onClick={() => window.print()}
            className="px-4 py-2 rounded-lg text-sm font-semibold"
            style={{ background: 'var(--f-card)', color: 'var(--f-heading)', border: '1px solid var(--f-border)' }}>
            Imprimer / PDF
          </button>
          {succes && <span className="text-xs" style={{ color: 'var(--f-success)' }}>✓ Enregistré</span>}
          {envoi && envoi !== 'preparation' && <span className="text-xs" style={{ color: 'var(--f-text)' }}>{envoi}</span>}
          {erreur && <span className="text-xs" style={{ color: 'var(--f-danger)' }}>{erreur}</span>}
        </div>

        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--f-text)' }}>Aperçu</p>
      </div>

      {/* ─── FACTURE IMPRIMABLE ─── */}
      <div id="facture-print" style={{
        background: '#ffffff', color: '#1a1a1a',
        fontFamily: '"Segoe UI", Arial, sans-serif',
        fontSize: '13px', lineHeight: '1.6',
        padding: '48px 52px', maxWidth: '800px',
        borderRadius: '8px', border: '1px solid #e0d8cc',
      }}>
        {/* En-tête */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#1a1a1a', margin: '0 0 10px' }}>
              {facture.vendeur_nom}
            </h1>
            {facture.vendeur_adresse && <p style={{ margin: '0 0 3px', color: '#555', whiteSpace: 'pre-line' }}>{facture.vendeur_adresse}</p>}
            {facture.vendeur_siret && <p style={{ margin: '0 0 3px', color: '#555' }}>SIRET : {facture.vendeur_siret}</p>}
            {facture.vendeur_email && <p style={{ margin: '0 0 3px', color: '#555' }}>{facture.vendeur_email}</p>}
            {facture.vendeur_telephone && <p style={{ margin: '0', color: '#555' }}>{facture.vendeur_telephone}</p>}
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontSize: '10px', letterSpacing: '0.15em', textTransform: 'uppercase', color: '#c8922a', margin: '0 0 4px', fontWeight: '700' }}>Facture</p>
            <p style={{ fontSize: '22px', fontWeight: '700', color: '#1a1a1a', margin: '0 0 6px' }}>{facture.numero}</p>
            <p style={{ color: '#666', margin: '0', fontSize: '13px' }}>Émise le {dateFormatee}</p>
            {facture.date_livraison && facture.date_livraison !== facture.date_emission && (
              <p style={{ color: '#666', margin: '0', fontSize: '13px' }}>Vente du {dateLongue(facture.date_livraison)}</p>
            )}
            {facture.date_echeance && (
              <p style={{ color: '#1a1a1a', margin: '0', fontSize: '13px', fontWeight: '600' }}>À payer avant le {dateLongue(facture.date_echeance)}</p>
            )}
          </div>
        </div>

        {/* Séparateur doré */}
        <div style={{ height: '2px', background: 'linear-gradient(to right, #c8922a, #f0dba0, transparent)', marginBottom: '28px' }} />

        {/* Destinataire */}
        <div style={{ marginBottom: '32px' }}>
          <p style={{ fontSize: '10px', fontWeight: '700', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#aaa', margin: '0 0 8px' }}>Facturer à</p>
          <p style={{ fontWeight: '600', fontSize: '15px', margin: '0 0 4px', color: '#1a1a1a' }}>{facture.client_nom}</p>
          {facture.client_adresse && <p style={{ margin: '0 0 3px', color: '#555', whiteSpace: 'pre-line' }}>{facture.client_adresse}</p>}
          {facture.client_siren && <p style={{ margin: '0 0 3px', color: '#555' }}>SIREN : {facture.client_siren}</p>}
          {facture.client_email && <p style={{ margin: '0', color: '#555' }}>{facture.client_email}</p>}
          {facture.adresse_livraison && (
            <p style={{ margin: '10px 0 0', color: '#555', whiteSpace: 'pre-line' }}>
              <strong style={{ color: '#1a1a1a' }}>Livraison : </strong>{facture.adresse_livraison}
            </p>
          )}
          {facture.nature_operation && (
            <p style={{ margin: '10px 0 0', color: '#555' }}>
              <strong style={{ color: '#1a1a1a' }}>Opération : </strong>{facture.nature_operation}
            </p>
          )}
        </div>

        {/* Tableau des lignes */}
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #c8922a' }}>
              {[['Désignation', 'left', ''], ['Qté', 'center', '60px'], ['Prix unit. HT', 'right', '130px'], ['Total HT', 'right', '130px']].map(([t, a, w]) => (
                <th key={t} style={{ textAlign: a, padding: '8px 10px 8px ' + (a === 'left' ? '0' : '10px'), fontSize: '10px', fontWeight: '700', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#c8922a', width: w || 'auto' }}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(facture.lignes || []).map((ligne, i) => {
              const total = (parseFloat(ligne.prix_ht) || 0) * (parseInt(ligne.quantite) || 1)
              return (
                <tr key={i} style={{ borderBottom: '1px solid #ede5d8' }}>
                  <td style={{ padding: '10px 10px 10px 0', color: '#1a1a1a' }}>{ligne.description}</td>
                  <td style={{ padding: '10px', textAlign: 'center', color: '#555' }}>{ligne.quantite}</td>
                  <td style={{ padding: '10px', textAlign: 'right', color: '#555' }}>{euros(ligne.prix_ht)}</td>
                  <td style={{ padding: '10px 0 10px 10px', textAlign: 'right', fontWeight: '600', color: '#1a1a1a' }}>{euros(total)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {/* Totaux */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '32px' }}>
          <div style={{ width: '280px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #ede5d8' }}>
              <span style={{ color: '#666' }}>Total HT</span>
              <span style={{ fontWeight: '600' }}>{euros(totalHT)}</span>
            </div>
            {facture.tva_applicable ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #ede5d8' }}>
                <span style={{ color: '#666' }}>TVA ({facture.tva_taux} %)</span>
                <span style={{ fontWeight: '600' }}>{euros(montantTVA)}</span>
              </div>
            ) : (
              <div style={{ padding: '7px 0', borderBottom: '1px solid #ede5d8' }}>
                <span style={{ color: '#aaa', fontSize: '11px' }}>TVA non applicable — art. 293 B du CGI</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: '#fdf6ec', borderRadius: '6px', marginTop: '6px' }}>
              <span style={{ fontWeight: '700', fontSize: '15px', color: '#1a1a1a' }}>Total TTC</span>
              <span style={{ fontWeight: '700', fontSize: '15px', color: '#c8922a' }}>{euros(totalTTC)}</span>
            </div>
          </div>
        </div>

        {/* Notes */}
        {facture.notes && (
          <div style={{ marginBottom: '24px', padding: '14px 16px', background: '#fdf6ec', borderRadius: '6px', borderLeft: '3px solid #c8922a' }}>
            <p style={{ fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#c8922a', margin: '0 0 5px' }}>Notes</p>
            <p style={{ margin: 0, color: '#555', whiteSpace: 'pre-line' }}>{facture.notes}</p>
          </div>
        )}

        {/* Pied */}
        <div style={{ borderTop: '1px solid #ede5d8', paddingTop: '18px' }}>
          {facture.conditions_paiement && (
            <p style={{ margin: '0 0 8px', color: '#555', fontSize: '12px' }}>
              <strong style={{ color: '#1a1a1a' }}>Conditions de paiement : </strong>
              {facture.conditions_paiement}
            </p>
          )}
          {facture.mentions_legales && (
            <p style={{ margin: 0, color: '#999', fontSize: '11px', fontStyle: 'italic', lineHeight: '1.5' }}>
              {facture.mentions_legales}
            </p>
          )}
        </div>
      </div>

      <style>{`
        @media print {
          body * { visibility: hidden; }
          #facture-print, #facture-print * { visibility: visible; }
          .no-print { display: none !important; }
          body, html { background: white !important; }
          #facture-print {
            position: absolute !important; left: 0; top: 0; width: 100%;
            border: none !important;
            border-radius: 0 !important;
            max-width: 100% !important;
            padding: 16mm 18mm !important;
            box-shadow: none !important;
          }
        }
      `}</style>
    </div>
  )
}

export default AdminFacture
