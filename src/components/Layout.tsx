import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useFavorites } from '@/context/FavoritesContext';
import LotusIcon from '@/components/LotusIcon';

export default function Layout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const { cart } = useCart();
  const { favorites } = useFavorites();
  const previousQuantity = useRef<number>(cart?.totalQuantity ?? 0);

  useEffect(() => {
    const quantity = cart?.totalQuantity ?? 0;
    if (quantity > previousQuantity.current) {
      setToast('La création a rejoint votre panier');
      window.setTimeout(() => setToast(''), 2400);
    }
    previousQuantity.current = quantity;
  }, [cart?.totalQuantity]);

  const submitNewsletter = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <div className="site-shell">
      {toast && <div className="toast"><Check size={15} /> {toast}</div>}

      <div className="announcement">
        <span>Livraison offerte dès 150 €</span>
        <span className="announcement-divider" />
        <span>Emballage cadeau offert</span>
      </div>

      <header className="site-header">
        <Link className="wordmark" to="/" aria-label="Accueil de l’atelier Emerelys"><LotusIcon size={34} strokeWidth={2} filled className="wordmark-lotus" />EMERELYS</Link>
        <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`}>
          <Link to="/boutique" onClick={() => setMenuOpen(false)}>La boutique <ChevronDown size={13} /></Link>
          <Link to="/atelier" onClick={() => setMenuOpen(false)}>L’atelier</Link>
          <Link to="/favoris" onClick={() => setMenuOpen(false)} className="nav-favorites">
            <LotusIcon size={14} className={favorites.length > 0 ? 'nav-lotus-active' : ''} /> Favoris
          </Link>
          <Link to="/#journal" onClick={() => setMenuOpen(false)}>Le journal</Link>
          <Link to="/#contact" onClick={() => setMenuOpen(false)}>Me contacter</Link>
        </nav>
        <div className="header-actions">
          <button className="icon-button desktop-only" aria-label="Rechercher"><Search size={18} strokeWidth={1.6} /></button>
          <button className="icon-button desktop-only" aria-label="Mon compte" onClick={() => { window.location.href = '/compte'; }}><UserRound size={18} strokeWidth={1.6} /></button>
          <Link className="bag-button" to="/panier" aria-label="Voir le panier">
            <ShoppingBag size={18} strokeWidth={1.6} />
            <span>{cart?.totalQuantity ?? 0}</span>
          </Link>
          <button className="icon-button mobile-menu" aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setMenuOpen((open: boolean) => !open)}>
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </header>

      <main>{children}</main>

      <footer className="site-footer" id="contact">
        <div className="footer-main">
          <div className="footer-brand"><Link className="wordmark footer-wordmark" to="/"><LotusIcon size={30} strokeWidth={2} filled className="wordmark-lotus" />EMERELYS</Link><p>Des bijoux faits main<br />pour celles qui aiment l’unique.</p><div className="socials"><a href="#contact" aria-label="Instagram"><Instagram size={17} /></a><a href="#contact" aria-label="Facebook"><Facebook size={17} /></a><a href="#contact" aria-label="Email"><Mail size={17} /></a></div></div>
          <div className="footer-links"><div><h4>Découvrir</h4><Link to="/boutique">Toutes les créations</Link><Link to="/boutique">Nouveautés</Link><Link to="/boutique">Pièces uniques</Link><Link to="/#journal">Le carnet</Link></div><div><h4>À votre écoute</h4><a href="#contact">Livraison & retours</a><a href="#contact">Prendre soin de vos bijoux</a><a href="#contact">Guide des tailles</a><a href="#contact">Me contacter</a></div></div>
          <div className="newsletter"><h4>Les nouvelles de l’atelier</h4><p>Recevez les nouveautés, les coulisses<br />et les histoires derrière chaque pièce.</p>{subscribed ? <div className="subscribed"><Check size={16} /> Vous êtes bien inscrite.</div> : <form onSubmit={submitNewsletter}><label className="sr-only" htmlFor="email">Votre adresse e-mail</label><input id="email" type="email" placeholder="Votre adresse e-mail" value={email} onChange={(event) => setEmail(event.target.value)} required /><button aria-label="S’inscrire"><Check size={17} /></button></form>}<div className="footer-address"><MapPin size={14} /> Créations depuis mon atelier, en France</div></div>
        </div>
        <div className="footer-bottom"><span>© 2026 Emerelys — Bijoux faits main</span><span>Imaginés avec soin, portés avec émotion.</span><span>Confidentialité &nbsp; Conditions</span></div>
      </footer>
    </div>
  );
}
