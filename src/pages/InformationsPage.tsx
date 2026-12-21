import { Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CONTACT_EMAIL, POLICY_LINKS, SOCIAL_LINKS } from '@/lib/links';

export default function InformationsPage() {
  return (
    <div className="shop-page info-page">
      <section className="shop-hero">
        <span className="eyebrow">Informations</span>
        <h1>Tout savoir sur <em>l’atelier</em></h1>
        <p>Livraison, entretien, tailles : l’essentiel pour choisir et porter vos bijoux sereinement.</p>
      </section>

      <div className="info-body">
        <section className="info-section" id="livraison">
          <span className="eyebrow">Livraison &amp; retours</span>
          <h2>Une commande <em>soignée</em></h2>
          <p>Je livre en France métropolitaine et dans toute l’Union européenne, en Lettre suivie. La livraison est offerte dès 150 € d’achat, et l’emballage cadeau est offert. Chaque création est préparée à la main avant son départ de l’atelier.</p>
          <p>
            <Link className="text-link" to={POLICY_LINKS.shipping}>Conditions de livraison</Link>
            <span className="info-sep" />
            <Link className="text-link" to={POLICY_LINKS.refund}>Conditions de retour</Link>
          </p>
        </section>

        <section className="info-section" id="entretien">
          <span className="eyebrow">Prendre soin de vos bijoux</span>
          <h2>Faits pour <em>durer</em></h2>
          <p>Les perles de culture sont délicates : quelques gestes simples préservent leur éclat.</p>
          <ul className="info-list">
            <li>Mettez vos bijoux en dernier, après le parfum, les crèmes et la laque.</li>
            <li>Évitez le contact avec l’eau, la mer, la piscine et les produits ménagers.</li>
            <li>Essuyez-les d’un chiffon doux et sec après chaque port.</li>
            <li>Rangez-les séparément, à l’abri de l’humidité et de la lumière directe.</li>
          </ul>
        </section>

        <section className="info-section" id="tailles">
          <span className="eyebrow">Guide des tailles</span>
          <h2>Trouver la <em>bonne mesure</em></h2>
          <p>Quelques repères généraux. Les dimensions exactes de chaque création sont précisées sur sa fiche.</p>
          <ul className="info-list">
            <li><strong>Colliers :</strong> 40 cm pour un tour de cou, 45 cm sur la clavicule, 50 cm sur le décolleté.</li>
            <li><strong>Bracelets :</strong> mesurez votre poignet et ajoutez 1,5 à 2 cm pour un port confortable.</li>
            <li><strong>Bagues :</strong> mesurez le tour de votre doigt en millimètres, la taille française est cette valeur moins 40.</li>
          </ul>
          <p>Un doute ? Écrivez-moi, je vous conseille avec plaisir.</p>
        </section>

        <section className="info-section" id="contact">
          <span className="eyebrow">Me contacter</span>
          <h2>Une question, <em>un message</em></h2>
          <p>Je réponds personnellement à chaque message.</p>
          <p>
            <a className="button button-light" href={`mailto:${CONTACT_EMAIL}`}><Mail size={15} /> M’écrire</a>
          </p>
          {(SOCIAL_LINKS.instagram || SOCIAL_LINKS.facebook) && (
            <p>
              {SOCIAL_LINKS.instagram && <a className="text-link" href={SOCIAL_LINKS.instagram} target="_blank" rel="noreferrer">Instagram</a>}
              {SOCIAL_LINKS.instagram && SOCIAL_LINKS.facebook && <span className="info-sep" />}
              {SOCIAL_LINKS.facebook && <a className="text-link" href={SOCIAL_LINKS.facebook} target="_blank" rel="noreferrer">Facebook</a>}
            </p>
          )}
          <p>
            <Link className="text-link" to={POLICY_LINKS.privacy}>Confidentialité</Link>
            <span className="info-sep" />
            <Link className="text-link" to={POLICY_LINKS.terms}>Conditions générales de vente</Link><span className="info-sep" /><Link className="text-link" to={POLICY_LINKS.legal}>Mentions légales</Link>
          </p>
        </section>
      </div>
    </div>
  );
}