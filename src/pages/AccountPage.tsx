import { Link } from 'react-router-dom';
import { ArrowRight, Bell, Heart, LogIn, Package, ShieldCheck, Sparkles, UserRound } from 'lucide-react';

const STORE_DOMAIN = import.meta.env.VITE_SHOPIFY_STORE_DOMAIN;
const ACCOUNT_LOGIN_URL = `https://${STORE_DOMAIN}/account/login`;

const benefits = [
  { icon: Package, title: 'Suivi de vos commandes', text: 'Retrouvez l’historique et le statut de vos commandes en un coup d’œil.' },
  { icon: Heart, title: 'Vos adresses enregistrées', text: 'Livrez vos commandes sans devoir ressaisir votre adresse à chaque fois.' },
  { icon: Sparkles, title: 'Les nouveautés en avant-première', text: 'Soyez avertie des nouvelles créations de l’atelier avant tout le monde.' },
];

export default function AccountPage() {
  return (
    <div className="shop-page account-page">
      <section className="shop-hero">
        <span className="eyebrow">Mon compte</span>
        <h1>Bienvenue dans <em>votre espace</em></h1>
        <p>Connectez-vous pour suivre vos commandes, ou commandez en tant qu’invitée : les deux sont possibles.</p>
      </section>

      <div className="account-options">
        <div className="account-card">
          <span className="account-card-icon"><UserRound size={20} strokeWidth={1.5} /></span>
          <h2>Commander en tant qu’invitée</h2>
          <p>Aucun compte nécessaire. Ajoutez vos créations préférées au panier, puis renseignez votre adresse de livraison au moment du paiement. Simple et rapide.</p>
          <Link to="/boutique" className="button button-light">Commencer mes achats <ArrowRight size={15} /></Link>
        </div>

        <div className="account-card account-card-highlight">
          <span className="account-card-icon"><LogIn size={20} strokeWidth={1.5} /></span>
          <h2>Se connecter ou créer un compte</h2>
          <p>Créez votre compte client en quelques secondes, ou connectez-vous si vous en avez déjà un. La création et la connexion se font en toute sécurité sur la page de la boutique.</p>
          <a className="button button-light" href={ACCOUNT_LOGIN_URL} target="_blank" rel="noreferrer">Se connecter / Créer un compte <ArrowRight size={15} /></a>
        </div>
      </div>

      <div className="account-benefits">
        {benefits.map((benefit) => (
          <div className="account-benefit" key={benefit.title}>
            <benefit.icon size={17} strokeWidth={1.5} />
            <span><strong>{benefit.title}</strong><small>{benefit.text}</small></span>
          </div>
        ))}
      </div>

      <div className="account-checkout-info">
        <ShieldCheck size={18} strokeWidth={1.5} />
        <p>
          <strong>Le paiement reste sécurisé.</strong> Que vous commandiez en invitée ou avec un compte,
          vos informations de livraison et votre paiement sont collectés uniquement sur la page de paiement
          sécurisée de notre boutique Shopify — jamais sur ce site.
        </p>
      </div>

      <div className="account-checkout-info">
        <Bell size={18} strokeWidth={1.5} />
        <p>
          <strong>Mes notifications.</strong> Installez la boutique sur votre téléphone et soyez avertie dès
          qu’une nouvelle création rejoint la boutique.{' '}
          <Link to="/notifications" style={{ color: '#f2f2db', textDecoration: 'underline' }}>Gérer mes notifications</Link>
        </p>
      </div>
    </div>
  );
}
