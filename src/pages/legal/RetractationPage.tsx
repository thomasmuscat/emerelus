import { Link } from 'react-router-dom';
import { LEGAL, fullAddress } from '@/lib/legal';
import { Fill, LegalNav, LegalPage, LegalSection, sellerEmail } from '@/components/LegalParts';

export default function RetractationPage() {
  const s = LEGAL.seller;
  const mail = sellerEmail();
  const body = encodeURIComponent(
    `À l’attention de ${s.legalName || '[nom]'} (Emerelys), ${fullAddress(s) || '[adresse]'}, ${mail} :\n\n`
    + 'Je vous notifie par la présente ma rétractation du contrat portant sur la vente du bien ci-dessous :\n\n'
    + 'Bijou(x) concerné(s) :\nNuméro de commande :\nCommandé le :\nReçu le :\nNom :\nAdresse :\n\nDate :\n',
  );
  return (
    <LegalPage
      eyebrow="Informations légales"
      title={<>Droit de <em>rétractation</em></>}
      intro="Vous disposez de quatorze jours après la réception de votre commande pour changer d’avis."
    >
      <LegalSection title="Comment faire">
        <p>
          Envoyez-moi une déclaration claire de votre décision, par exemple avec le formulaire ci-dessous, à{' '}
          <a className="text-link" href={`mailto:${mail}`}>{mail}</a> ou par courrier. Son utilisation n’est pas obligatoire.
          {' '}Toutes les conditions (renvoi, remboursement, exceptions) figurent à l’
          <Link className="text-link" to="/cgv#article-7">article 7 des conditions générales de vente</Link>.
        </p>
        <p>
          <a className="button button-light" href={`mailto:${mail}?subject=${encodeURIComponent('Rétractation de ma commande')}&body=${body}`}>
            Envoyer le formulaire par e-mail
          </a>
        </p>
      </LegalSection>

      <LegalSection title="Formulaire de rétractation">
        <div className="legal-box legal-form">
          <p><em>(Veuillez compléter et renvoyer le présent formulaire uniquement si vous souhaitez vous rétracter du contrat.)</em></p>
          <p>
            À l’attention de <Fill value={s.legalName} label="Prénom NOM" /> (Emerelys),{' '}
            <Fill value={fullAddress(s)} label="adresse de l’entreprise" />, {mail} :
          </p>
          <p>Je/Nous (*) vous notifie/notifions (*) par la présente ma/notre (*) rétractation du contrat portant sur la vente du bien (*)/pour la prestation de services (*) ci-dessous :</p>
          <p>Commandé le (*)/reçu le (*) :</p>
          <p>Nom du (des) consommateur(s) :</p>
          <p>Adresse du (des) consommateur(s) :</p>
          <p>Signature du (des) consommateur(s) (uniquement en cas de notification du présent formulaire sur papier) :</p>
          <p>Date :</p>
          <p>(*) Rayez la mention inutile.</p>
        </div>
      </LegalSection>

      <LegalNav />
    </LegalPage>
  );
}
