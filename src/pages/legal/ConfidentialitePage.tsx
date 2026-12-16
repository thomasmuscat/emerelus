import { LEGAL, fullAddress } from '@/lib/legal';
import { Fill, LegalNav, LegalPage, LegalSection, sellerEmail } from '@/components/LegalParts';

type Row = { what: string; data: string; basis: string; keep: string };

const rows: Row[] = [
  {
    what: 'Passer et suivre votre commande, livrer, gérer les retours et le service après-vente',
    data: 'Nom, adresses, e-mail, téléphone, articles commandés, montants',
    basis: 'Exécution du contrat',
    keep: 'Durée de la relation commerciale, puis 5 ans (prescription)',
  },
  {
    what: 'Établir et conserver les factures',
    data: 'Nom, adresses, e-mail, détail et montant de la commande',
    basis: 'Obligation légale (comptabilité)',
    keep: '10 ans',
  },
  {
    what: 'Gérer votre compte client',
    data: 'Nom, e-mail, mot de passe ou code de connexion, historique de commandes',
    basis: 'Exécution du contrat',
    keep: 'Jusqu’à la suppression du compte, ou 3 ans sans connexion',
  },
  {
    what: 'Envoyer la newsletter',
    data: 'Adresse e-mail, date d’inscription',
    basis: 'Consentement',
    keep: 'Jusqu’à la désinscription, ou 3 ans sans ouverture',
  },
  {
    what: 'Envoyer les notifications de nouvelles créations',
    data: 'Identifiant d’abonnement du navigateur, type d’appareil, navigateur, langue',
    basis: 'Consentement (autorisation donnée dans le navigateur)',
    keep: 'Jusqu’au désabonnement',
  },
  {
    what: 'Répondre à vos messages',
    data: 'E-mail, nom, contenu du message',
    basis: 'Intérêt légitime (vous répondre)',
    keep: '3 ans après le dernier échange',
  },
  {
    what: 'Lutter contre la fraude au paiement',
    data: 'Données de commande et de paiement',
    basis: 'Intérêt légitime (sécurité des paiements)',
    keep: 'Durée fixée par le prestataire de paiement',
  },
];

export default function ConfidentialitePage() {
  const s = LEGAL.seller;
  const mail = sellerEmail();
  return (
    <LegalPage
      eyebrow="Informations légales"
      title={<>Confidentialité <em>&amp; cookies</em></>}
      intro="Quelles données sont utilisées, pourquoi, combien de temps, et comment exercer vos droits."
    >
      <LegalSection title="Responsable du traitement">
        <p>
          <Fill value={s.legalName} label="Prénom NOM" />, entrepreneur individuel (Emerelys), <Fill value={fullAddress(s)} label="adresse de l’entreprise" />.
          {' '}Pour toute question sur vos données : <a className="text-link" href={`mailto:${mail}`}>{mail}</a>.
        </p>
      </LegalSection>

      <LegalSection title="Données utilisées et finalités">
        <p>Emerelys ne collecte que les données nécessaires, ne les vend pas et ne les utilise pas pour de la publicité ciblée.</p>
        <div className="legal-table-wrap">
          <table className="legal-table">
            <thead>
              <tr><th>Pourquoi</th><th>Quelles données</th><th>Base légale</th><th>Durée de conservation</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.what}><td>{row.what}</td><td>{row.data}</td><td>{row.basis}</td><td>{row.keep}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Les champs nécessaires à la commande sont indiqués comme obligatoires : sans eux, la commande ne peut pas être traitée.
          {' '}L’inscription à la newsletter et aux notifications est facultative.
        </p>
      </LegalSection>

      <LegalSection title="Qui reçoit vos données">
        <p>Vos données sont traitées par Emerelys et par les prestataires techniques suivants, uniquement pour les besoins indiqués :</p>
        <ul className="info-list">
          <li><strong>Shopify</strong> : boutique, commandes, comptes clients et paiement ;</li>
          <li><strong>les transporteurs</strong> (<Fill value={LEGAL.shipping.carriers} label="transporteurs" />) : nom, adresse et téléphone, pour livrer le colis ;</li>
          <li><strong>Supabase</strong> : hébergement des factures et des abonnements aux notifications ;</li>
          <li><strong>OneSignal</strong> : envoi des notifications ;</li>
          <li><strong><Fill value={LEGAL.providers.newsletter} label="outil de newsletter" /></strong> : envoi de la newsletter ;</li>
          <li><strong>Resend</strong> : envoi des factures par e-mail ;</li>
          <li><strong>{LEGAL.siteHost.name}</strong> : hébergement du site.</li>
        </ul>
        <p>
          Certains de ces prestataires peuvent traiter des données hors de l’Union européenne, notamment aux États-Unis ou au Canada.
          {' '}Ces transferts sont encadrés par une décision d’adéquation de la Commission européenne (dont le Data Privacy Framework UE–États-Unis)
          {' '}ou par les clauses contractuelles types de la Commission. Vous pouvez en obtenir le détail sur simple demande.
        </p>
      </LegalSection>

      <LegalSection title="Vos droits">
        <p>
          Vous pouvez à tout moment accéder à vos données, les faire rectifier ou effacer, vous opposer à leur traitement ou en demander
          {' '}la limitation, recevoir les données que vous avez fournies dans un format réutilisable (portabilité), retirer votre consentement
          {' '}et définir des directives sur le sort de vos données après votre décès.
        </p>
        <p>
          Écrivez à <a className="text-link" href={`mailto:${mail}`}>{mail}</a> : une réponse vous est apportée dans un délai d’un mois.
          {' '}Chaque newsletter contient un lien de désinscription, et les notifications se désactivent depuis la page Notifications ou les réglages
          {' '}de votre navigateur. Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL
          {' '}(www.cnil.fr).
        </p>
      </LegalSection>

      <LegalSection id="cookies" title="Cookies et traceurs">
        <p>Le site n’utilise ni cookie publicitaire, ni outil de mesure d’audience. Il enregistre uniquement dans votre navigateur :</p>
        <ul className="info-list">
          <li>votre panier, pour le retrouver d’une visite à l’autre ;</li>
          <li>vos favoris, qui restent sur votre appareil ;</li>
          <li>si vous l’avez accepté, votre abonnement aux notifications.</li>
        </ul>
        <p>
          Ces éléments sont nécessaires au fonctionnement des services que vous demandez : ils ne nécessitent pas votre consentement préalable,
          {' '}à l’exception des notifications, que votre navigateur n’active qu’avec votre autorisation. Vous pouvez les effacer à tout moment
          {' '}depuis les réglages de votre navigateur. La page de paiement Shopify utilise ses propres cookies, nécessaires à la commande et
          {' '}à la sécurité du paiement.
        </p>
        <p>
          Certaines photos du site sont affichées depuis des services d’hébergement d’images, qui reçoivent à cette occasion l’adresse IP
          {' '}de votre appareil, comme pour toute page internet. Les polices de caractères sont hébergées avec le site.
        </p>
      </LegalSection>

      <LegalNav />
    </LegalPage>
  );
}
