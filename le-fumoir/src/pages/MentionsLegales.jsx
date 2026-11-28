import { Link } from 'react-router-dom'
import { PageTexte, Section, Info } from '../components/PageTexte'
import { SITE } from '../config/entreprise'

function MentionsLegales() {
  return (
    <PageTexte titre="Mentions légales" url="/mentions-legales"
      description="Mentions légales du site PC Le Fumoir : éditeur, hébergeur et propriété intellectuelle.">

      <Section titre="Éditeur du site">
        <p>
          Le site <strong>{SITE}</strong> est édité par <Info champ="responsable" libelle="prénom et nom" />,
          {' '}<Info champ="statut" libelle="statut juridique" />, exerçant sous le nom commercial <Info champ="nomCommercial" />.
        </p>
        <ul className="list-disc pl-5">
          <li>SIRET : <Info champ="siret" libelle="n° SIRET" /></li>
          <li>Adresse : <Info champ="adresse" libelle="adresse" /></li>
          <li>Email : <Info champ="email" libelle="email de contact" /></li>
          <li>TVA intracommunautaire : <Info champ="tvaIntracom" libelle="n° de TVA, ou « non assujetti »" /></li>
          <li>Agrément / déclaration sanitaire : <Info champ="agrementSanitaire" libelle="n° DDPP" /></li>
        </ul>
        <p>Directeur de la publication : <Info champ="responsable" libelle="prénom et nom" />.</p>
      </Section>

      <Section titre="Hébergement">
        <p>
          Le site est hébergé par <strong>Vercel Inc.</strong>, 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis
          (vercel.com). Les données (comptes, commandes) sont stockées par <strong>Supabase Inc.</strong> (supabase.com).
        </p>
      </Section>

      <Section titre="Propriété intellectuelle">
        <p>
          Les textes, photographies, logos et éléments graphiques de ce site sont la propriété de
          {' '}<Info champ="nomCommercial" /> sauf mention contraire. Toute reproduction sans autorisation écrite est interdite.
        </p>
      </Section>

      <Section titre="Données personnelles et cookies">
        <p>
          Le traitement de vos données est détaillé dans la <Link to="/confidentialite" style={{ color: 'var(--f-accent)' }}>politique de confidentialité</Link>.
          Les conditions de vente sont disponibles dans les <Link to="/cgv" style={{ color: 'var(--f-accent)' }}>conditions générales de vente</Link>.
        </p>
      </Section>
    </PageTexte>
  )
}

export default MentionsLegales
