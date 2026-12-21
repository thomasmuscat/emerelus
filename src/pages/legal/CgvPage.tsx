import { Link } from 'react-router-dom';
import { LEGAL } from '@/lib/legal';
import { Fill, LegalNav, LegalPage, LegalSection, SellerContact, SellerIdentity, sellerEmail } from '@/components/LegalParts';

// Encadré obligatoire sur les garanties légales : texte du modèle officiel
// (annexe à l'article D. 211-2 du code de la consommation). Ne pas le modifier.
export function GarantiesEncadre() {
  return (
    <div className="legal-box" role="note" aria-label="Garanties légales">
      <p>Le consommateur dispose d’un délai de deux ans à compter de la délivrance du bien pour obtenir la mise en œuvre de la garantie légale de conformité en cas d’apparition d’un défaut de conformité. Durant ce délai, le consommateur n’est tenu d’établir que l’existence du défaut de conformité et non la date d’apparition de celui-ci.</p>
      <p>Lorsque le contrat de vente du bien prévoit la fourniture d’un contenu numérique ou d’un service numérique de manière continue pendant une durée supérieure à deux ans, la garantie légale est applicable à ce contenu numérique ou ce service numérique tout au long de la période de fourniture prévue. Durant ce délai, le consommateur n’est tenu d’établir que l’existence du défaut de conformité affectant le contenu numérique ou le service numérique et non la date d’apparition de celui-ci.</p>
      <p>La garantie légale de conformité emporte obligation pour le professionnel, le cas échéant, de fournir toutes les mises à jour nécessaires au maintien de la conformité du bien.</p>
      <p>La garantie légale de conformité donne au consommateur droit à la réparation ou au remplacement du bien dans un délai de trente jours suivant sa demande, sans frais et sans inconvénient majeur pour lui.</p>
      <p>Si le bien est réparé dans le cadre de la garantie légale de conformité, le consommateur bénéficie d’une extension de six mois de la garantie initiale.</p>
      <p>Si le consommateur demande la réparation du bien, mais que le vendeur impose le remplacement, la garantie légale de conformité est renouvelée pour une période de deux ans à compter de la date de remplacement du bien.</p>
      <p>Le consommateur peut obtenir une réduction du prix d’achat en conservant le bien ou mettre fin au contrat en se faisant rembourser intégralement contre restitution du bien, si :</p>
      <p>1° Le professionnel refuse de réparer ou de remplacer le bien ;<br />
        2° La réparation ou le remplacement du bien intervient après un délai de trente jours ;<br />
        3° La réparation ou le remplacement du bien occasionne un inconvénient majeur pour le consommateur, notamment lorsque le consommateur supporte définitivement les frais de reprise ou d’enlèvement du bien non conforme, ou s’il supporte les frais d’installation du bien réparé ou de remplacement ;<br />
        4° La non-conformité du bien persiste en dépit de la tentative de mise en conformité du vendeur restée infructueuse.</p>
      <p>Le consommateur a également droit à une réduction du prix du bien ou à la résolution du contrat lorsque le défaut de conformité est si grave qu’il justifie que la réduction du prix ou la résolution du contrat soit immédiate. Le consommateur n’est alors pas tenu de demander la réparation ou le remplacement du bien au préalable.</p>
      <p>Le consommateur n’a pas droit à la résolution de la vente si le défaut de conformité est mineur.</p>
      <p>Toute période d’immobilisation du bien en vue de sa réparation ou de son remplacement suspend la garantie qui restait à courir jusqu’à la délivrance du bien remis en état.</p>
      <p>Les droits mentionnés ci-dessus résultent de l’application des articles L. 217-1 à L. 217-32 du code de la consommation.</p>
      <p>Le vendeur qui fait obstacle de mauvaise foi à la mise en œuvre de la garantie légale de conformité encourt une amende civile d’un montant maximal de 300 000 euros, qui peut être porté jusqu’à 10 % du chiffre d’affaires moyen annuel (article L. 241-5 du code de la consommation).</p>
      <p>Le consommateur bénéficie également de la garantie légale des vices cachés en application des articles 1641 à 1649 du code civil, pour une durée de deux ans à compter de la découverte du défaut. Cette garantie donne droit à une réduction de prix si le bien est conservé ou à un remboursement intégral contre restitution du bien.</p>
    </div>
  );
}

export default function CgvPage() {
  const sh = LEGAL.shipping;
  const r = LEGAL.returns;
  const m = LEGAL.mediator;
  return (
    <LegalPage
      eyebrow="Informations légales"
      title={<>Conditions générales <em>de vente</em></>}
      intro="Ces conditions s’appliquent à toute commande passée sur le site Emerelys par un particulier."
    >
      <LegalSection id="article-1" title="1. Vendeuse et champ d’application">
        <p>Les créations présentées sur ce site sont vendues par <SellerIdentity /> (<SellerContact />).</p>
        <p>
          Les présentes conditions générales de vente (CGV) régissent les ventes conclues à distance sur ce site avec des consommateurs,
          {' '}pour une livraison en {sh.zones}. Elles sont accessibles à tout moment en bas de chaque page et doivent être acceptées avant
          {' '}toute commande. Les CGV applicables sont celles en vigueur au jour de la commande. Vous pouvez les enregistrer ou les imprimer.
        </p>
      </LegalSection>

      <LegalSection id="article-2" title="2. Les créations">
        <p>
          Chaque bijou est imaginé et façonné à la main dans l’atelier Emerelys. Ses caractéristiques essentielles (matières, dimensions,
          {' '}finition, taille le cas échéant) sont indiquées sur sa fiche. Les matières sont désignées selon les règles applicables aux bijoux :
          {' '}par exemple « perle de culture d’eau douce », « doré à l’or fin », « plaqué or » (uniquement pour une couche d’or d’au moins 3 microns)
          {' '}ou « acier inoxydable ».
        </p>
        <p>
          Les perles et pierres sont des matières naturelles : leur forme, leur nuance et leur lustre varient légèrement d’une pièce à l’autre,
          {' '}ce qui fait le caractère unique de chaque bijou. Ces variations, décrites sur la fiche, ne constituent pas un défaut.
        </p>
        <p>
          Les créations sont proposées dans la limite des stocks disponibles. Beaucoup sont des pièces uniques ou de petites séries :
          {' '}si un bijou n’était plus disponible après votre commande, vous en seriez informée sans délai et intégralement remboursée,
          {' '}au plus tard dans les quatorze jours suivant le paiement.
        </p>
        {LEGAL.customOrders && (
          <p>
            Certains bijoux peuvent être personnalisés ou réalisés sur mesure selon vos indications (taille, longueur, gravure, choix de perles).
            {' '}Ces commandes font l’objet d’un accord préalable sur leurs caractéristiques et leur délai de réalisation.
          </p>
        )}
      </LegalSection>

      <LegalSection id="article-3" title="3. Prix">
        <p>
          Les prix sont indiqués en euros, toutes taxes comprises. {LEGAL.seller.vatMention} : aucune TVA n’est facturée en sus.
        </p>
        <p>
          Les frais de livraison ne sont pas compris dans le prix des bijoux. Ils sont indiqués sur la page{' '}
          <Link className="text-link" to="/livraison-retours">Livraison &amp; retours</Link> et affichés avant la validation de la commande.
          {' '}La livraison est offerte à partir de {sh.freeFrom} d’achat. Le prix facturé est celui affiché au moment de la commande.
        </p>
      </LegalSection>

      <LegalSection id="article-4" title="4. Commande">
        <p>Pour commander :</p>
        <ol className="info-list">
          <li>ajoutez les créations choisies à votre panier ;</li>
          <li>cliquez sur « Passer au paiement » : vous êtes dirigée vers la page de commande sécurisée de la boutique ;</li>
          <li>indiquez vos coordonnées et votre adresse de livraison, puis choisissez le mode de livraison ;</li>
          <li>vérifiez le récapitulatif (articles, prix, frais de livraison, total) et corrigez-le si besoin ;</li>
          <li>validez votre commande en cliquant sur le bouton de paiement, ce qui vous engage à payer.</li>
        </ol>
        <p>
          Le contrat est conclu à la validation du paiement. Un e-mail de confirmation récapitulant la commande vous est ensuite envoyé,
          {' '}avec votre facture. Conservez-les : ils constituent la preuve de votre achat. Emerelys conserve les commandes et factures
          {' '}pendant dix ans, et vous pouvez en demander une copie à tout moment.
        </p>
        <p>
          Emerelys peut refuser une commande anormale, passée de mauvaise foi ou présentant un risque sérieux de fraude.
          {' '}Vous en seriez alors informée, et tout montant débité vous serait remboursé.
        </p>
      </LegalSection>

      <LegalSection id="article-5" title="5. Paiement">
        <p>
          Le paiement s’effectue à la commande, en une fois, par {LEGAL.payment.methods}. Votre compte est débité à la validation de la commande.
          {' '}Le paiement est traité par la solution sécurisée de Shopify et de ses partenaires de paiement : Emerelys n’a jamais accès
          {' '}à vos données bancaires.
        </p>
      </LegalSection>

      <LegalSection id="article-6" title="6. Livraison">
        <p>
          Les commandes sont livrées en {sh.zones} ({sh.europeCountries}), par <Fill value={sh.carriers} label="transporteurs" />, à l’adresse indiquée lors de la commande.
          {' '}Les envois restent au sein de l’Union européenne : aucun droit de douane n’est dû.
          {' '}Chaque bijou est préparé à la main en <Fill value={sh.preparation} label="délai de préparation" />, puis acheminé
          {' '}en <Fill value={sh.transit} label="délai de transport" />. Le délai total est rappelé avant la validation de la commande
          {' '}et, sauf délai différent indiqué pour une création sur mesure, la livraison intervient au plus tard trente jours après la commande.
        </p>
        <p>
          Si le bijou n’est pas livré dans le délai prévu, vous pouvez demander par écrit (e-mail ou courrier) qu’il soit livré dans un délai
          {' '}supplémentaire raisonnable ; à défaut de livraison dans ce nouveau délai, vous pouvez annuler la commande. Vous êtes alors
          {' '}remboursée de toutes les sommes versées au plus tard dans les quatorze jours.
        </p>
        <p>
          Le bijou voyage aux risques d’Emerelys : vous n’en devenez responsable qu’au moment où vous (ou une personne que vous avez désignée)
          {' '}en prenez physiquement possession. Si un colis arrive abîmé ou incomplet, ou s’il est perdu, écrivez-moi : je m’occupe
          {' '}du transporteur et vous propose une solution (nouvel envoi ou remboursement).
        </p>
      </LegalSection>

      <LegalSection id="article-7" title="7. Droit de rétractation">
        <p>
          Vous disposez d’un délai de <strong>quatorze jours</strong> à compter de la réception de votre commande pour vous rétracter,
          {' '}sans avoir à vous justifier ni à payer de pénalité. Pour une commande de plusieurs bijoux livrés séparément, le délai court
          {' '}à compter de la réception du dernier.
        </p>
        <p>
          Pour l’exercer, informez Emerelys de votre décision avant la fin du délai, par une déclaration claire envoyée à{' '}
          <a className="text-link" href={`mailto:${sellerEmail()}`}>{sellerEmail()}</a> ou par courrier, ou à l’aide du{' '}
          <Link className="text-link" to="/retractation">formulaire de rétractation</Link>.
        </p>
        <p>
          Renvoyez ensuite le bijou, dans son emballage et en bon état, au plus tard quatorze jours après votre décision, à l’adresse
          {' '}suivante : <Fill value={r.address} label="adresse de retour" />.{' '}
          {r.costPaidBy === 'client'
            ? 'Les frais de renvoi sont à votre charge.'
            : 'Les frais de renvoi sont pris en charge par Emerelys.'}
          {' '}Votre responsabilité n’est engagée qu’en cas de dépréciation du bijou résultant de manipulations autres que celles nécessaires
          {' '}pour l’examiner (par exemple s’il a été porté ou abîmé).
        </p>
        <p>
          Emerelys vous rembourse la totalité des sommes versées, frais de livraison standard compris, au plus tard quatorze jours après
          {' '}avoir été informée de votre décision. Le remboursement peut être différé jusqu’à la réception du bijou ou jusqu’à ce que vous
          {' '}ayez fourni une preuve de son expédition. Il est effectué par le même moyen de paiement que celui utilisé pour la commande,
          {' '}sauf accord de votre part pour un autre moyen, et sans frais pour vous. Si vous aviez choisi un mode de livraison plus coûteux
          {' '}que la livraison standard, la différence n’est pas remboursée.
        </p>
        <p><strong>Exceptions.</strong> Conformément à l’article L. 221-28 du code de la consommation, le droit de rétractation ne s’applique pas :</p>
        <ul className="info-list">
          {LEGAL.customOrders && <li>aux bijoux confectionnés selon vos spécifications ou nettement personnalisés (sur mesure, gravure, composition choisie) ;</li>}
          {r.sealedEarrings && <li>aux boucles d’oreilles livrées sous emballage hygiénique scellé, lorsque celui-ci a été ouvert après la livraison, car elles ne peuvent être renvoyées pour des raisons d’hygiène.</li>}
          {!LEGAL.customOrders && !r.sealedEarrings && <li>sans objet : toutes les créations du site peuvent faire l’objet d’une rétractation.</li>}
        </ul>
      </LegalSection>

      <LegalSection id="article-8" title="8. Garanties légales">
        <p>
          Tous les bijoux bénéficient de la garantie légale de conformité (articles L. 217-1 et suivants du code de la consommation)
          {' '}et de la garantie des vices cachés (articles 1641 et suivants du code civil). Pour les mettre en œuvre, écrivez à{' '}
          <a className="text-link" href={`mailto:${sellerEmail()}`}>{sellerEmail()}</a> en précisant votre numéro de commande et le défaut
          {' '}constaté, si possible avec une photo. Les frais de renvoi d’un bijou défectueux sont à la charge d’Emerelys.
        </p>
        <p>Les conditions de ces garanties sont présentées dans l’encadré ci-dessous.</p>
        <GarantiesEncadre />
        <p>Emerelys ne propose pas de garantie commerciale en plus de ces garanties légales.</p>
      </LegalSection>

      <LegalSection id="article-9" title="9. Responsabilité">
        <p>
          Emerelys est responsable de la bonne exécution de la commande. Sa responsabilité ne peut être écartée que si l’inexécution
          {' '}ou la mauvaise exécution est imputable à l’acheteuse, au fait imprévisible et insurmontable d’un tiers, ou à un cas de force majeure.
          {' '}Les conseils d’entretien figurant sur la page{' '}
          <Link className="text-link" to="/informations#entretien">Prendre soin de vos bijoux</Link> aident à préserver leur éclat.
        </p>
      </LegalSection>

      <LegalSection id="article-10" title="10. Données personnelles">
        <p>
          Les données nécessaires à votre commande sont traitées comme décrit dans la page{' '}
          <Link className="text-link" to="/confidentialite">Confidentialité &amp; cookies</Link>.
        </p>
      </LegalSection>

      <LegalSection id="article-11" title="11. Réclamations et médiation">
        <p>
          Pour toute question ou réclamation, écrivez à <a className="text-link" href={`mailto:${sellerEmail()}`}>{sellerEmail()}</a>.
          {' '}Je réponds personnellement à chaque message.
        </p>
        <p>
          Si votre réclamation écrite n’a pas trouvé de solution, vous pouvez saisir gratuitement, dans un délai d’un an à compter de
          {' '}cette réclamation, le médiateur de la consommation : <strong><Fill value={m.name} label="nom du médiateur" /></strong>,{' '}
          <Fill value={m.address} label="adresse du médiateur" />, <Fill value={m.website} label="site du médiateur" />.
        </p>
        <p>
          Si vous résidez dans un autre pays de l’Union européenne, vous pouvez aussi vous faire aider gratuitement par le Centre européen
          {' '}des consommateurs France (www.europe-consommateurs.eu), qui traite les litiges entre consommateurs et professionnels de pays différents.
        </p>
      </LegalSection>

      <LegalSection id="article-12" title="12. Droit applicable et langue">
        <p>
          Les présentes CGV sont rédigées en français et soumises au droit français, sans vous priver de la protection que vous accordent
          {' '}les dispositions impératives de la loi de votre pays de résidence. À défaut d’accord amiable ou de médiation, le litige peut être
          {' '}porté devant les juridictions compétentes selon les règles de droit commun.
        </p>
      </LegalSection>

      <LegalNav />
    </LegalPage>
  );
}
