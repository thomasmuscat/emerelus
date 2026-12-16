import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CONTACT_EMAIL } from '@/lib/links';
import { LEGAL, formatSiren, fullAddress } from '@/lib/legal';

// Valeur issue de legal.ts, ou repère surligné tant qu'elle n'est pas renseignée.
export function Fill({ value, label }: { value: string; label: string }) {
  if (value && value.trim()) return <>{value}</>;
  return <mark className="legal-todo">[à compléter : {label}]</mark>;
}

export const sellerEmail = () => LEGAL.seller.email || CONTACT_EMAIL;

// Identité courte de la vendeuse, reprise dans plusieurs pages.
export function SellerIdentity() {
  const s = LEGAL.seller;
  return (
    <>
      <Fill value={s.legalName} label="Prénom NOM" />, entrepreneur individuel (EI) exerçant sous le nom commercial {s.tradeName},
      {' '}dont l’adresse professionnelle est <Fill value={fullAddress(s)} label="adresse de l’entreprise" />,
      {' '}immatriculée au {s.registry} sous le numéro SIREN <Fill value={formatSiren(s.siren)} label="SIREN" />
    </>
  );
}

export function SellerContact() {
  return (
    <>
      e-mail : <a className="text-link" href={`mailto:${sellerEmail()}`}>{sellerEmail()}</a>,
      {' '}téléphone : <Fill value={LEGAL.seller.phone} label="téléphone" />
    </>
  );
}

export function LegalPage({ eyebrow, title, intro, children }: { eyebrow: string; title: ReactNode; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="shop-page info-page legal-page">
      <section className="shop-hero">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
        <p className="legal-updated">Dernière mise à jour : <Fill value={LEGAL.lastUpdate} label="date" /></p>
      </section>
      <div className="info-body">{children}</div>
    </div>
  );
}

export function LegalSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section className="info-section legal-section" id={id}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

// Liens entre les pages légales, en bas de chacune.
export function LegalNav() {
  return (
    <nav className="legal-nav" aria-label="Informations légales">
      <Link to="/mentions-legales">Mentions légales</Link>
      <Link to="/cgv">Conditions générales de vente</Link>
      <Link to="/livraison-retours">Livraison &amp; retours</Link>
      <Link to="/retractation">Droit de rétractation</Link>
      <Link to="/confidentialite">Confidentialité &amp; cookies</Link>
    </nav>
  );
}
