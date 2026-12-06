import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Paperclip, Pencil, Trash2, Download, Plus } from 'lucide-react'
import { supabase } from '../../../supabase'
import { euros } from '../../../utils/montant'
import FormulaireMouvement from './FormulaireMouvement'
import {
  libelleCategorie, dateFr, total, exporterCsv, ouvrirJustificatif, supprimerJustificatif, trimestre, NOMS_TRIMESTRES,
} from './donnees'

// Le total est arrêté à la fin de chaque trimestre : vrai après la dernière ligne du trimestre
const finTrimestre = (lignes, i) => i === lignes.length - 1 || trimestre(lignes[i + 1].date) !== trimestre(lignes[i].date)
const totalTrimestre = (lignes, i) => total(lignes.filter(l => trimestre(l.date) === trimestre(lignes[i].date)))

const TEXTES = {
  recette: {
    titre: 'Livre des recettes',
    aide: "Tout l'argent encaissé, dans l'ordre des dates. Les ventes du site s'ajoutent toutes seules quand vous encaissez une commande (et une ligne négative apparaît si vous la remboursez). Ajoutez ici les ventes faites hors du site (marché, espèces, virement…).",
    ajouter: 'Ajouter une vente hors site',
    tiers: 'Client',
    vide: 'Aucune recette cette année.',
  },
  achat: {
    titre: 'Registre des achats',
    aide: "Tous vos achats pour l'activité : viande, sel, emballages, envois, matériel… Joignez la photo ou le PDF de chaque facture : ils sont gardés ici, à l'abri (à conserver 10 ans).",
    ajouter: 'Ajouter un achat',
    tiers: 'Fournisseur',
    vide: 'Aucun achat enregistré cette année.',
  },
}

const bouton = 'text-sm px-3 py-1.5 rounded-lg border hover:bg-[var(--f-hover)] inline-flex items-center gap-1.5'

function Registre({ type, annee, lignes, onChange }) {
  const [edition, setEdition] = useState(null) // null : fermé, 'nouveau', ou la ligne modifiée
  const t = TEXTES[type]

  async function supprimer(ligne) {
    if (!confirm(`Supprimer « ${ligne.libelle} » (${euros(ligne.montant)}) du ${t.titre.toLowerCase()} ?`)) return
    const { error } = await supabase.from('compta_mouvements').delete().eq('id', ligne.id)
    if (error?.code === '23503') {
      alert("Cette vente a une facture : elle ne peut plus être supprimée (une facture émise se garde 10 ans). Pour l'annuler, ajoutez une ligne avec le montant en négatif.")
      return
    }
    if (error) { alert('Non supprimé : ' + error.message); return }
    if (ligne.justificatif) await supprimerJustificatif(ligne.justificatif)
    onChange()
  }

  function exporter() {
    exporterCsv(
      `${type === 'achat' ? 'registre-achats' : 'livre-recettes'}-${annee}.csv`,
      ['N°', 'Date', t.tiers, 'Nature', 'Catégorie', 'Moyen de paiement', 'Pièce justificative', 'Montant (€)'],
      [
        ...lignes.flatMap((l, i) => [
          [i + 1, dateFr(l.date), l.tiers, l.libelle, libelleCategorie(type, l.categorie), l.mode, l.reference, l.montant],
          ...(finTrimestre(lignes, i) ? [['', '', '', '', '', '', `Total ${NOMS_TRIMESTRES[trimestre(l.date)]} ${annee}`, totalTrimestre(lignes, i)]] : []),
        ]),
        ['', '', '', '', '', '', `TOTAL ANNÉE ${annee}`, total(lignes)],
      ],
    )
  }

  const fermer = () => setEdition(null)

  return (
    <div>
      <p className="text-sm mb-3" style={{ color: 'var(--f-text)' }}>{t.aide}</p>
      <div className="flex flex-wrap gap-2 mb-4">
        <button onClick={() => setEdition('nouveau')} className={bouton}
          style={{ borderColor: 'var(--f-accent)', color: 'var(--f-accent)' }}>
          <Plus size={15} /> {t.ajouter}
        </button>
        <button onClick={exporter} disabled={lignes.length === 0} className={`${bouton} disabled:opacity-50`}
          style={{ borderColor: 'var(--f-border)', color: 'var(--f-text)' }}>
          <Download size={15} /> Télécharger pour Excel
        </button>
      </div>

      {edition && (
        <FormulaireMouvement key={edition === 'nouveau' ? 'nouveau' : edition.id} type={type}
          mouvement={edition === 'nouveau' ? null : edition}
          onFini={() => { fermer(); onChange() }} onAnnuler={fermer} />
      )}

      {lignes.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--f-muted)' }}>{t.vide}</p>
      ) : (
        <div className="rounded-xl overflow-x-auto border" style={{ borderColor: 'var(--f-border)' }}>
          <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--f-card)' }}>
                {['N°', 'Date', t.tiers, 'Nature', 'Paiement', 'Pièce', 'Montant', ''].map((h, i) => (
                  <th key={i} className={`px-3 py-2 text-xs font-semibold uppercase tracking-wider ${h === 'Montant' ? 'text-right' : 'text-left'}`}
                    style={{ color: 'var(--f-muted)', borderBottom: '1px solid var(--f-border)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lignes.map((l, i) => [
                <tr key={l.id} style={{ borderBottom: '1px solid var(--f-border)', background: i % 2 === 0 ? 'var(--f-bg)' : 'var(--f-card)' }}>
                  <td className="px-3 py-2" style={{ color: 'var(--f-muted)' }}>{i + 1}</td>
                  <td className="px-3 py-2 whitespace-nowrap" style={{ color: 'var(--f-heading)' }}>{dateFr(l.date)}</td>
                  <td className="px-3 py-2" style={{ color: 'var(--f-text)' }}>{l.tiers}</td>
                  <td className="px-3 py-2" style={{ color: 'var(--f-text)' }}>
                    {l.libelle}
                    <span className="block text-xs" style={{ color: 'var(--f-muted)' }}>
                      {libelleCategorie(type, l.categorie)}{l.source === 'site' ? ' · commande du site' : ''}{l.notes ? ` · ${l.notes}` : ''}
                    </span>
                  </td>
                  <td className="px-3 py-2" style={{ color: 'var(--f-text)' }}>{l.mode}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {l.source === 'site' ? (
                      <Link to={`/admin/facture/${l.commandeId}`} className="text-xs underline"
                        style={{ color: l.reference ? 'var(--f-accent)' : 'var(--f-danger)' }}>
                        {l.reference || 'Créer la facture'}
                      </Link>
                    ) : (
                      <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--f-text)' }}>
                        {type === 'recette' ? (
                          <Link to={`/admin/facture/vente/${l.id}`} className="text-xs underline" style={{ color: 'var(--f-accent)' }}
                            title={l.reference ? 'Ouvrir la facture' : 'Faire une facture pour cette vente'}>
                            {l.reference || 'Faire une facture'}
                          </Link>
                        ) : l.reference}
                        {l.justificatif ? (
                          <button onClick={() => ouvrirJustificatif(l.justificatif)} title="Voir le justificatif" aria-label="Voir le justificatif"
                            style={{ color: 'var(--f-accent)' }}><Paperclip size={15} /></button>
                        ) : type === 'achat' && (
                          <span className="text-xs" style={{ color: 'var(--f-danger)' }}>sans justificatif</span>
                        )}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold whitespace-nowrap"
                    style={{ color: l.montant < 0 ? 'var(--f-danger)' : 'var(--f-heading)' }}>{euros(l.montant)}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-right">
                    {l.source === 'manuel' && (
                      <span className="inline-flex gap-2">
                        <button onClick={() => setEdition(l)} title="Modifier" aria-label="Modifier" style={{ color: 'var(--f-text)' }}><Pencil size={15} /></button>
                        <button onClick={() => supprimer(l)} title="Supprimer" aria-label="Supprimer" style={{ color: 'var(--f-danger)' }}><Trash2 size={15} /></button>
                      </span>
                    )}
                  </td>
                </tr>,
                finTrimestre(lignes, i) && (
                  <tr key={`t-${l.id}`} style={{ borderBottom: '1px solid var(--f-border)' }}>
                    <td colSpan={6} className="px-3 py-1.5 text-right text-xs font-semibold" style={{ color: 'var(--f-muted)' }}>
                      Total {NOMS_TRIMESTRES[trimestre(l.date)]}
                    </td>
                    <td className="px-3 py-1.5 text-right text-xs font-semibold whitespace-nowrap" style={{ color: 'var(--f-text)' }}>{euros(totalTrimestre(lignes, i))}</td>
                    <td />
                  </tr>
                ),
              ])}
              <tr style={{ background: 'var(--f-card)' }}>
                <td colSpan={6} className="px-3 py-2.5 text-right font-semibold" style={{ color: 'var(--f-heading)' }}>Total année {annee}</td>
                <td className="px-3 py-2.5 text-right font-bold whitespace-nowrap" style={{ color: 'var(--f-accent)' }}>{euros(total(lignes))}</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default Registre
