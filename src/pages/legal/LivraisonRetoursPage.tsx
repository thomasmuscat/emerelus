import { Link } from 'react-router-dom';
import { LEGAL } from '@/lib/legal';
import { Fill, LegalNav, LegalPage, LegalSection, sellerEmail } from '@/components/LegalParts';

export default function LivraisonRetoursPage() {
  const sh = LEGAL.shipping;
  const r = LEGAL.returns;
  const mail = sellerEmail();
  return (
    <LegalPage
      eyebrow="À votre écoute"
      title={<>Livraison <em>&amp; retours</em></>}
      intro="Chaque bijou est préparé à la main, emballé avec soin et offert dans un écrin prêt à offrir."
    >
      <LegalSection id="livraison" title="Livraison">
        <ul className="info-list">
          <li><strong>Zone :</strong> France métropolitaine et Union européenne ({sh.europeCountries}). Aucun frais de douane à prévoir.</li>
          <li><strong>Transporteurs :</strong> <Fill value={sh.carriers} label="transporteurs" />.</li>
          <li><strong>Tarifs :</strong> <Fill value={sh.rates} label="tarifs de livraison" />. Livraison offerte dès {sh.freeFrom} d’achat. Le montant exact est affiché avant la validation de la commande.</li>
          <li><strong>Préparation :</strong> <Fill value={sh.preparation} label="délai de préparation" />.</li>
          <li><strong>Acheminement :</strong> <Fill value={sh.transit} label="délai de transport" /> après l’expédition.</li>
          <li><strong>Emballage cadeau :</strong> offert sur toutes les commandes.</li>
        </ul>
        <p>Un e-mail vous prévient de l’expédition, avec le numéro de suivi du colis. Sauf délai différent annoncé pour une création sur mesure, votre commande vous est livrée au plus tard trente jours après la commande.</p>
        <p>Colis abîmé, incomplet ou perdu ? Écrivez-moi à <a className="text-link" href={`mailto:${mail}`}>{mail}</a> : le bijou voyage sous ma responsabilité jusqu’à ce que vous l’ayez en main, je m’occupe du transporteur et vous propose un nouvel envoi ou un remboursement.</p>
      </LegalSection>

      <LegalSection id="retours" title="Retours et rétractation">
        <p>Vous avez changé d’avis ? Vous disposez de <strong>quatorze jours</strong> après la réception de votre commande pour vous rétracter, sans avoir à vous justifier.</p>
        <ol className="info-list">
          <li>Prévenez-moi par e-mail à <a className="text-link" href={`mailto:${mail}`}>{mail}</a>, ou avec le <Link className="text-link" to="/retractation">formulaire de rétractation</Link>.</li>
          <li>Renvoyez le bijou en bon état, dans son emballage, dans les quatorze jours qui suivent, à : <Fill value={r.address} label="adresse de retour" />.</li>
          <li>Vous êtes remboursée de la commande et des frais de livraison standard au plus tard quatorze jours après votre demande (le remboursement peut attendre la réception du bijou ou la preuve de son envoi).</li>
        </ol>
        <p>
          {r.costPaidBy === 'client' ? 'Les frais de renvoi restent à votre charge. ' : 'Les frais de renvoi sont offerts. '}
          Je vous conseille un envoi suivi : le colis de retour voyage sous votre responsabilité.
        </p>
        {(LEGAL.customOrders || r.sealedEarrings) && (
          <p>
            Ne peuvent pas être retournés
            {LEGAL.customOrders && ' les bijoux personnalisés ou réalisés sur mesure'}
            {LEGAL.customOrders && r.sealedEarrings && ', ainsi que'}
            {r.sealedEarrings && ' les boucles d’oreilles dont le sachet hygiénique scellé a été ouvert'}.
          </p>
        )}
      </LegalSection>

      <LegalSection id="garanties" title="Un défaut sur votre bijou ?">
        <p>
          Tous les bijoux bénéficient pendant deux ans de la garantie légale de conformité, ainsi que de la garantie des vices cachés.
          {' '}Écrivez-moi avec votre numéro de commande et une photo : je répare ou remplace le bijou sans frais pour vous, ou je vous rembourse
          {' '}dans les cas prévus par la loi. Le détail figure dans les <Link className="text-link" to="/cgv#article-8">conditions générales de vente</Link>.
        </p>
      </LegalSection>

      <LegalNav />
    </LegalPage>
  );
}
