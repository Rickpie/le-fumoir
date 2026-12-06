import { euros } from '../../../utils/montant'
import { nb } from '../../../utils/texte'
import { MOIS, NOMS_TRIMESTRES, trimestre, total } from './donnees'

const mois = jour => parseInt(jour.slice(5, 7)) - 1

function Carte({ titre, valeur, aide, couleur }) {
  return (
    <div className="rounded-xl border p-4" style={{ background: 'var(--f-card)', borderColor: 'var(--f-border)' }}>
      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--f-muted)' }}>{titre}</p>
      <p className="text-2xl font-bold mt-1" style={{ color: couleur }}>{euros(valeur)}</p>
      <p className="text-xs mt-1" style={{ color: 'var(--f-text)' }}>{aide}</p>
    </div>
  )
}

function Tableau({ entetes, lignes, piedDePage }) {
  return (
    <div className="rounded-xl overflow-x-auto border" style={{ borderColor: 'var(--f-border)' }}>
      <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: 'var(--f-card)' }}>
            {entetes.map((h, i) => (
              <th key={h} className={`px-3 py-2 text-xs font-semibold uppercase tracking-wider ${i ? 'text-right' : 'text-left'}`}
                style={{ color: 'var(--f-muted)', borderBottom: '1px solid var(--f-border)' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...lignes, piedDePage].map((cellules, li) => (
            <tr key={li} style={{
              borderBottom: '1px solid var(--f-border)',
              background: li === lignes.length ? 'var(--f-card)' : li % 2 ? 'var(--f-card)' : 'var(--f-bg)',
            }}>
              {cellules.map((c, ci) => (
                <td key={ci} className={`px-3 py-2 whitespace-nowrap ${ci ? 'text-right' : ''} ${li === lignes.length || ci === 1 ? 'font-semibold' : ''}`}
                  style={{ color: ci === 1 ? 'var(--f-heading)' : 'var(--f-text)' }}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Synthese({ annee, recettes, achats, onOnglet }) {
  const ca = total(recettes)
  const depenses = total(achats)
  const sansFacture = recettes.filter(r => r.source === 'site' && !r.reference && r.montant > 0).length
  const sansJustificatif = achats.filter(a => !a.justificatif).length

  const parPeriode = (cle, n) => Array.from({ length: n }, (_, i) => [
    total(recettes.filter(r => cle(r.date) === i)),
    total(achats.filter(a => cle(a.date) === i)),
  ])
  const ligne = (nom, [r, a]) => [nom, euros(r), euros(a), euros(r - a)]

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Carte titre={`Chiffre d'affaires ${annee}`} valeur={ca} couleur="var(--f-accent)"
          aide="Argent encaissé, remboursements déduits. C'est ce montant que vous déclarez." />
        <Carte titre={`Achats ${annee}`} valeur={depenses} couleur="var(--f-heading)"
          aide="Total du registre des achats." />
        <Carte titre="Reste (pour information)" valeur={ca - depenses} couleur={ca - depenses < 0 ? 'var(--f-danger)' : 'var(--f-heading)'}
          aide="Chiffre d'affaires moins achats, avant cotisations et impôts." />
      </div>

      {(sansFacture > 0 || sansJustificatif > 0) && (
        <div className="rounded-xl border p-3 text-sm flex flex-col gap-1"
          style={{ borderColor: 'var(--f-danger)', background: 'color-mix(in srgb, var(--f-danger) 8%, transparent)', color: 'var(--f-heading)' }}>
          {sansFacture > 0 && (
            <p>{nb(sansFacture, 'vente')} du site sans facture.{' '}
              <button className="underline" style={{ color: 'var(--f-accent)' }} onClick={() => onOnglet('recettes')}>Voir le livre des recettes</button>
            </p>
          )}
          {sansJustificatif > 0 && (
            <p>{nb(sansJustificatif, 'achat')} sans justificatif joint.{' '}
              <button className="underline" style={{ color: 'var(--f-accent)' }} onClick={() => onOnglet('achats')}>Voir le registre des achats</button>
            </p>
          )}
        </div>
      )}

      <div>
        <h3 className="text-sm font-semibold mb-1" style={{ color: 'var(--f-heading)' }}>Par trimestre</h3>
        <p className="text-xs mb-2" style={{ color: 'var(--f-text)' }}>
          Si vous déclarez chaque trimestre à l'URSSAF, reportez la colonne « Chiffre d'affaires » du trimestre écoulé.
        </p>
        <Tableau entetes={['Trimestre', "Chiffre d'affaires", 'Achats', 'Reste']}
          lignes={parPeriode(trimestre, 4).map((v, i) => ligne(NOMS_TRIMESTRES[i], v))}
          piedDePage={ligne(`Année ${annee}`, [ca, depenses])} />
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-1" style={{ color: 'var(--f-heading)' }}>Par mois</h3>
        <p className="text-xs mb-2" style={{ color: 'var(--f-text)' }}>
          Si vous déclarez chaque mois, reportez la colonne « Chiffre d'affaires » du mois écoulé.
        </p>
        <Tableau entetes={['Mois', "Chiffre d'affaires", 'Achats', 'Reste']}
          lignes={parPeriode(mois, 12).map((v, i) => ligne(MOIS[i], v))}
          piedDePage={ligne(`Année ${annee}`, [ca, depenses])} />
      </div>
    </div>
  )
}

export default Synthese
