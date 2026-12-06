import { Link } from 'react-router-dom'
import { PageTexte, Section, Info } from '../components/PageTexte'

function Confidentialite() {
  return (
    <PageTexte titre="Politique de confidentialité" url="/confidentialite"
      description="Comment PC Le Fumoir collecte, utilise et protège vos données personnelles.">

      <Section titre="Responsable du traitement">
        <p>
          <Info champ="responsable" libelle="prénom et nom" />, pour <Info champ="nomCommercial" />,
          {' '}<Info champ="adresse" libelle="adresse" />. Contact : <Info champ="email" libelle="email de contact" />.
        </p>
      </Section>

      <Section titre="Données collectées et utilisation">
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li><strong>Compte client</strong> (email, prénom, nom, adresse, code postal, téléphone) : gestion du compte et livraison des commandes — base légale : exécution du contrat.</li>
          <li><strong>Commandes</strong> (produits, montants, adresse de livraison) : traitement, facturation et suivi — base légale : exécution du contrat et obligations comptables.</li>
          <li><strong>Messages de contact</strong> (nom, email, message) : réponse à vos demandes — base légale : intérêt légitime.</li>
          <li><strong>Mesure d'audience</strong> : un identifiant anonyme permet de compter le nombre de visiteurs du site. Il n'est pas croisé avec d'autres données — base légale : intérêt légitime.</li>
        </ul>
        <p>Les données de carte bancaire sont saisies directement chez Stripe : le site n'y a jamais accès.</p>
      </Section>

      <Section titre="Durées de conservation">
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>Compte client : jusqu'à sa suppression par vous (bouton « Supprimer mon compte » dans votre profil) ou 3 ans sans activité.</li>
          <li>Commandes et factures : 10 ans (obligation comptable).</li>
          <li>Messages de contact : 1 an.</li>
          <li>Identifiant de mesure d'audience : 13 mois maximum.</li>
        </ul>
      </Section>

      <Section titre="Destinataires">
        <p>Vos données ne sont jamais vendues. Elles sont accessibles uniquement à l'exploitant du site et à ses prestataires techniques :</p>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li><strong>Supabase</strong> : hébergement de la base de données et des comptes ;</li>
          <li><strong>Stripe</strong> : paiement sécurisé ;</li>
          <li><strong>Resend</strong> : envoi des emails (confirmation de commande, mot de passe) ;</li>
          <li><strong>Vercel</strong> : hébergement du site.</li>
        </ul>
        <p>
          Certains de ces prestataires sont situés hors de l'Union européenne (États-Unis). Les transferts sont encadrés
          par les clauses contractuelles types de la Commission européenne ou le cadre de protection des données UE–États-Unis.
        </p>
      </Section>

      <Section titre="Cookies et stockage local">
        <p>Le site n'utilise ni publicité, ni réseaux sociaux, ni outil de suivi tiers. Il enregistre dans votre navigateur uniquement :</p>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>votre session de connexion et le contenu de votre panier (indispensables au fonctionnement du site) ;</li>
          <li>votre choix d'affichage (thème sombre, clair ou confort visuel) et votre progression dans le tuto express du guide ;</li>
          <li>l'identifiant anonyme de mesure d'audience décrit ci-dessus.</li>
        </ul>
        <p>Conformément aux recommandations de la CNIL, ces éléments ne nécessitent pas votre consentement préalable.</p>
      </Section>

      <Section titre="Vos droits">
        <p>
          Vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation, d'opposition et de portabilité
          de vos données. Vous pouvez modifier vos informations et supprimer votre compte depuis votre
          {' '}<Link to="/profil" style={{ color: 'var(--f-accent)' }}>profil</Link>, ou nous écrire à <Info champ="email" libelle="email de contact" />.
          Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir la CNIL (cnil.fr).
        </p>
      </Section>
    </PageTexte>
  )
}

export default Confidentialite
