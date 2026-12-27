import { Link } from 'react-router-dom';
import { LEGAL, formatSiren, fullAddress } from '@/lib/legal';
import { Fill, LegalNav, LegalPage, LegalSection, SellerContact } from '@/components/LegalParts';
import { SITE_OUVERT } from '@/lib/ouverture';

export default function MentionsLegalesPage() {
  const s = LEGAL.seller;
  const m = LEGAL.mediator;
  return (
    <LegalPage eyebrow="Informations légales" title={<>Mentions <em>légales</em></>}>
      <LegalSection title="Éditrice du site">
        <p>
          Le site Emerelys est édité par <strong><Fill value={s.legalName} label="Prénom NOM" /></strong>, entrepreneur individuel (EI),
          {' '}sous le régime de la micro-entreprise, exerçant sous le nom commercial <strong>{s.tradeName}</strong>.
        </p>
        <ul className="info-list">
          <li>Adresse : <Fill value={fullAddress(s)} label="adresse de l’entreprise" /></li>
          <li>Immatriculation : {s.registry}, SIREN <Fill value={formatSiren(s.siren)} label="SIREN" /></li>
          <li>TVA : {s.vatMention}</li>
          <li>Contact : <SellerContact /></li>
        </ul>
        <p>Directrice de la publication : <Fill value={s.legalName} label="Prénom NOM" />.</p>
      </LegalSection>

      <LegalSection title="Hébergement">
        <p>Le site est hébergé par :</p>
        <ul className="info-list">
          <li>
            <strong>{LEGAL.siteHost.name}</strong>, <Fill value={LEGAL.siteHost.address} label="adresse de l’hébergeur" />,
            {' '}{LEGAL.siteHost.phone ? <>téléphone : {LEGAL.siteHost.phone}</> : <>contact : {LEGAL.siteHost.email} (l’hébergeur ne communique pas de numéro de téléphone)</>}, {LEGAL.siteHost.website}
          </li>
        </ul>
        <p>La boutique, les comptes clients, les commandes et le paiement sont gérés par :</p>
        <ul className="info-list">
          <li><strong>{LEGAL.shopHost.name}</strong>, {LEGAL.shopHost.address}, {LEGAL.shopHost.website}</li>
        </ul>
      </LegalSection>

      {/* Affiché à l'ouverture : le nom du médiateur est à renseigner dans legal.ts avant de vendre. */}
      {SITE_OUVERT && (
        <LegalSection title="Médiation de la consommation">
          <p>
            En cas de litige, et après une réclamation écrite adressée à Emerelys restée sans solution, vous pouvez recourir gratuitement
            {' '}au médiateur de la consommation suivant :
          </p>
          <ul className="info-list">
            <li><strong><Fill value={m.name} label="nom du médiateur" /></strong></li>
            <li><Fill value={m.address} label="adresse du médiateur" /></li>
            <li><Fill value={m.website} label="site internet du médiateur" /></li>
          </ul>
        </LegalSection>
      )}

      <LegalSection title="Propriété intellectuelle">
        <p>
          Les textes, photographies, créations, logos et illustrations présentés sur ce site appartiennent à Emerelys, sauf mention contraire.
          {' '}Toute reproduction, même partielle, sans autorisation écrite préalable est interdite.
        </p>
      </LegalSection>

      <LegalSection title="Données personnelles">
        <p>
          Le traitement de vos données et l’utilisation des traceurs sont décrits dans la page{' '}
          <Link className="text-link" to="/confidentialite">Confidentialité &amp; cookies</Link>.
        </p>
      </LegalSection>

      <LegalNav />
    </LegalPage>
  );
}
