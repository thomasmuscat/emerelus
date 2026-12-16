import { FormEvent, ReactNode, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Menu,
  ShoppingBag,
  UserRound,
  X,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useFavorites } from '@/context/FavoritesContext';
import LotusIcon from '@/components/LotusIcon';
import CartDrawer from '@/components/CartDrawer';
import { CONTACT_EMAIL, NEWSLETTER_ENDPOINT, POLICY_LINKS, SOCIAL_LINKS } from '@/lib/links';

export default function Layout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const honeypot = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { cart, openDrawer } = useCart();
  const { favorites } = useFavorites();
  const submitNewsletter = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!email.trim() || newsletterStatus === 'loading') return;
    setNewsletterStatus('loading');
    try {
      const response = await fetch(NEWSLETTER_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), website: honeypot.current?.value ?? '' }),
      });
      if (!response.ok) throw new Error(`Erreur ${response.status}`);
      setSubscribed(true);
      setEmail('');
      setNewsletterStatus('idle');
    } catch {
      setNewsletterStatus('error');
    }
  };

  return (
    <div className="site-shell">
      <CartDrawer />

      <div className="announcement">
        <span>Livraison offerte dès 150 €</span>
        <span className="announcement-divider" />
        <span>Emballage cadeau offert</span>
      </div>

      <header className="site-header">
        <Link className="wordmark header-logo" to="/" aria-label="Accueil de l’atelier Emerelys">
          <img className="header-logo-img" src="/logo-emerelys-320.webp" srcSet="/logo-emerelys-160.webp 1x, /logo-emerelys-320.webp 2x" width={193} height={160} alt="Emerelys" decoding="async" />
        </Link>
        <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`}>
          <div className="nav-group nav-left">
            <Link to="/boutique" onClick={() => setMenuOpen(false)}>La boutique <ChevronDown size={13} /></Link>
            <Link to="/atelier" onClick={() => setMenuOpen(false)}>L’atelier</Link>
            <Link to="/#journal" onClick={() => setMenuOpen(false)}>Savoir-faire</Link>
          </div>
          <div className="nav-group nav-right">
            <Link to="/favoris" onClick={() => setMenuOpen(false)} className="nav-favorites">
              <LotusIcon size={14} className={favorites.length > 0 ? 'nav-lotus-active' : ''} /> Favoris
            </Link>
            <Link to="/informations#contact" onClick={() => setMenuOpen(false)}>Me contacter</Link>
            <Link to="/compte" onClick={() => setMenuOpen(false)} className="nav-account">Mon compte</Link>
          </div>
        </nav>
        <div className="header-actions">
          <button className="icon-button desktop-only" aria-label="Mon compte" onClick={() => navigate('/compte')}><UserRound size={18} strokeWidth={1.6} /></button>
          <button className="bag-button" onClick={openDrawer} aria-label="Ouvrir le panier">
            <ShoppingBag size={18} strokeWidth={1.6} />
            <span>{cart?.totalQuantity ?? 0}</span>
          </button>
          <button className="icon-button mobile-menu" aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setMenuOpen((open: boolean) => !open)}>
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </header>

      <main>{children}</main>

      <footer className="site-footer" id="contact">
        <div className="footer-giant" aria-hidden="true">EMERELYS</div>
        <div className="footer-glass">
        <div className="footer-main">
          <div className="footer-brand"><Link className="footer-logo" to="/" aria-label="Accueil de l’atelier Emerelys"><img src="/logo-emerelys-320.webp" width={193} height={160} alt="Emerelys" loading="lazy" decoding="async" /></Link><p>Des bijoux faits main<br />pour celles qui aiment l’unique.</p><div className="socials">{SOCIAL_LINKS.instagram && <a href={SOCIAL_LINKS.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram size={17} /></a>}{SOCIAL_LINKS.facebook && <a href={SOCIAL_LINKS.facebook} target="_blank" rel="noreferrer" aria-label="Facebook"><Facebook size={17} /></a>}<a href={`mailto:${CONTACT_EMAIL}`} aria-label="Email"><Mail size={17} /></a></div></div>
          <div className="footer-links"><div><h4>Découvrir</h4><Link to="/boutique">Toutes les créations</Link><Link to="/collections">Les collections</Link><Link to="/atelier">L’atelier</Link><Link to="/#journal">Le carnet</Link></div><div><h4>À votre écoute</h4><Link to="/livraison-retours">Livraison &amp; retours</Link><Link to="/informations#entretien">Prendre soin de vos bijoux</Link><Link to="/informations#tailles">Guide des tailles</Link><Link to="/informations#contact">Me contacter</Link></div></div>
          <div className="newsletter"><h4>Les nouvelles de l’atelier</h4><p>Recevez les nouveautés, les coulisses<br />et les histoires derrière chaque pièce.</p>{subscribed ? <div className="subscribed"><Check size={16} /> Vous êtes bien inscrite.</div> : <form onSubmit={submitNewsletter}><label className="sr-only" htmlFor="email">Votre adresse e-mail</label><input id="email" type="email" placeholder="Votre adresse e-mail" value={email} onChange={(event) => setEmail(event.target.value)} required /><input ref={honeypot} type="text" name="website" className="sr-only" tabIndex={-1} autoComplete="off" aria-hidden="true" /><button aria-label="S’inscrire" disabled={newsletterStatus === 'loading'}><Check size={17} /></button></form>}{!subscribed && newsletterStatus === 'error' && <p className="newsletter-error">L’inscription n’a pas abouti. Réessayez dans un instant.</p>}{!subscribed && <p className="newsletter-note">En vous inscrivant, vous acceptez de recevoir mes e-mails. Vous pouvez vous désinscrire à tout moment. <Link to="/confidentialite">En savoir plus</Link></p>}<div className="footer-address"><MapPin size={14} /> Créations depuis mon atelier, en France</div></div>
        </div>
        <div className="footer-bottom"><span>© 2026 Emerelys — Bijoux faits main</span><span>Imaginés avec soin, portés avec émotion.</span><span className="footer-legal"><Link to={POLICY_LINKS.legal}>Mentions légales</Link><Link to={POLICY_LINKS.terms}>CGV</Link><Link to={POLICY_LINKS.withdrawal}>Rétractation</Link><Link to={POLICY_LINKS.privacy}>Confidentialité</Link></span></div>
        </div>
      </footer>
    </div>
  );
}