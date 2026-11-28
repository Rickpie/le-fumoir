import { Link } from 'react-router-dom'
import { PageTexte, Section, Info } from '../components/PageTexte'
import { ENTREPRISE, SITE } from '../config/entreprise'

const lien = { color: 'var(--f-accent)' }

function CGV() {
  const franchiseTVA = !ENTREPRISE.tvaIntracom

  return (
    <PageTexte titre="Conditions générales de vente" url="/cgv"
      description="Conditions générales de vente de PC Le Fumoir : commande, paiement, livraison, rétractation.">

      <Section titre="1. Objet">
        <p>
          Les présentes conditions régissent les ventes de produits de charcuterie artisanale (viandes salées, fumées
          et séchées) conclues sur le site {SITE} entre <Info champ="nomCommercial" />
          {' '}(<Info champ="statut" libelle="statut juridique" />, SIRET <Info champ="siret" libelle="n° SIRET" />,
          {' '}<Info champ="adresse" libelle="adresse" />), ci-après « le Vendeur », et toute personne physique
          passant commande, ci-après « le Client ». Passer commande implique l'acceptation de ces conditions.
        </p>
      </Section>

      <Section titre="2. Produits">
        <p>
          Les produits sont préparés artisanalement, à la commande. Deux formules peuvent être proposées :
          la pièce <strong>assaisonnée, à affiner soi-même</strong> (le Client réalise l'affinage chez lui en suivant
          le guide fourni), ou la pièce <strong>affinée par l'artisan</strong>, prête à déguster.
          Le poids indiqué est indicatif : s'agissant de pièces de viande entières, il peut varier.
        </p>
        <p>
          Les allergènes et les conditions de conservation figurent sur chaque fiche produit. Les charcuteries crues
          sont déconseillées aux femmes enceintes, aux jeunes enfants et aux personnes immunodéprimées.
        </p>
      </Section>

      <Section titre="3. Prix">
        <p>
          Les prix sont indiqués en euros, toutes taxes comprises{franchiseTVA && ' (TVA non applicable, article 293 B du CGI)'}.
          Les frais de préparation et, en cas de livraison, les frais d'envoi sont détaillés dans le panier avant
          le paiement. Le prix applicable est celui affiché au moment de la commande.
        </p>
      </Section>

      <Section titre="4. Commande et paiement">
        <p>
          Le Client choisit ses produits et options (épices, inserts), puis valide son panier et paie par carte bancaire
          via la plateforme sécurisée <strong>Stripe</strong>. Le Vendeur n'a jamais accès aux données de carte.
        </p>
        <p>
          Au moment de la commande, le montant est <strong>réservé</strong> sur la carte du Client. Il n'est débité
          qu'après validation de la commande par le Vendeur. Si le Vendeur ne peut pas honorer la commande,
          la réservation est annulée et aucune somme n'est prélevée. Un email confirme l'enregistrement de la commande.
        </p>
      </Section>

      <Section titre="5. Préparation, livraison et retrait">
        <p>
          Délai de préparation indicatif : <Info champ="delaiPreparation" libelle="délai de préparation" />.
          Les produits sont expédiés sous vide, dans un emballage adapté au transport de denrées alimentaires,
          vers l'adresse renseignée dans le compte du Client (zone : {ENTREPRISE.zoneLivraison}).
        </p>
        <p>
          Lorsque le retrait sur place est proposé, il s'effectue à l'adresse suivante :
          {' '}<Info champ="lieuRetrait" libelle="adresse de retrait" />, aux horaires convenus avec le Vendeur.
        </p>
        <p>
          Le Client vérifie l'état du colis à réception et signale tout problème (colis endommagé, produit non conforme)
          dans les 48 heures via la <Link to="/contact" style={lien}>page contact</Link>, photos à l'appui.
          À réception, les produits doivent être placés immédiatement au réfrigérateur.
        </p>
      </Section>

      <Section titre="6. Droit de rétractation">
        <p>
          Conformément à l'article L221-28 du Code de la consommation, le droit de rétractation <strong>ne s'applique pas</strong>
          {' '}aux denrées périssables, susceptibles de se détériorer ou de se périmer rapidement (4°), ni aux biens
          confectionnés selon les spécifications du Client, comme le choix des épices et des inserts (3°).
          Les produits vendus sur ce site entrent dans ces exceptions.
        </p>
      </Section>

      <Section titre="7. Garanties et réclamations">
        <p>
          Le Client bénéficie de la garantie légale de conformité (articles L217-3 et suivants du Code de la consommation)
          et de la garantie des vices cachés (articles 1641 et suivants du Code civil). En cas de produit non conforme,
          le Vendeur procède au remplacement ou au remboursement.
        </p>
        <p>
          Pour les pièces à affiner soi-même, le résultat dépend du respect du guide d'affinage fourni ; le Vendeur ne
          saurait être tenu responsable d'un affinage réalisé dans des conditions non conformes à ce guide.
        </p>
      </Section>

      <Section titre="8. Médiation">
        <p>
          En cas de litige non résolu avec le Vendeur, le Client peut recourir gratuitement au médiateur de la
          consommation : <Info champ="mediateurNom" libelle="nom du médiateur" /> (<Info champ="mediateurSite" libelle="site du médiateur" />),
          conformément à l'article L612-1 du Code de la consommation.
        </p>
      </Section>

      <Section titre="9. Données personnelles">
        <p>
          Les données nécessaires au traitement des commandes sont traitées comme décrit dans la
          {' '}<Link to="/confidentialite" style={lien}>politique de confidentialité</Link>.
        </p>
      </Section>

      <Section titre="10. Droit applicable">
        <p>Les présentes conditions sont soumises au droit français.</p>
      </Section>
    </PageTexte>
  )
}

export default CGV
