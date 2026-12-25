import { useEffect, useMemo, useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Leaf,
  Mail,
  Sparkles,
} from 'lucide-react';
import Layout from '@/components/Layout';
import { ProductCard } from '@/components/ProductCard';
import { NotificationOnboarding } from '@/components/NotificationOnboarding';
import { useShopifyData } from '@/hooks/useShopifyData';
import ShopPage from '@/pages/ShopPage';
import CollectionsPage from '@/pages/CollectionsPage';
import CollectionPage from '@/pages/CollectionPage';
import ProductPage from '@/pages/ProductPage';
import CartPage from '@/pages/CartPage';
import AboutPage from '@/pages/AboutPage';
import AccountPage from '@/pages/AccountPage';
import FavoritesPage from '@/pages/FavoritesPage';
import NotificationSettingsPage from '@/pages/NotificationSettingsPage';
import AdminNotificationsPage from '@/pages/AdminNotificationsPage';
import PushDiagnosticsPage from '@/pages/PushDiagnosticsPage';
import InformationsPage from '@/pages/InformationsPage';
import MentionsLegalesPage from '@/pages/legal/MentionsLegalesPage';
import CgvPage from '@/pages/legal/CgvPage';
import ConfidentialitePage from '@/pages/legal/ConfidentialitePage';
import LivraisonRetoursPage from '@/pages/legal/LivraisonRetoursPage';
import RetractationPage from '@/pages/legal/RetractationPage';
import SurMesurePage from '@/pages/SurMesurePage';
import { DropBanner } from '@/components/DropBanner';
import { applyPageMeta, NOT_FOUND_META, ROUTE_META } from '@/lib/seo';

const editorialImages = {
  hero: 'https://imgur.com/YsyAZJO.jpeg',
  necklace: '/collier-ceremonie.webp',
  greenPortrait: 'https://images.pexels.com/photos/35907399/pexels-photo-35907399.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  pinkFlowers: 'https://images.pexels.com/photos/32103537/pexels-photo-32103537.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
};

const savoirFaire = [
  { number: '01', title: 'Je choisis chaque perle', text: 'Une à une, pour leur forme, leur lumière et leur histoire.', image: '/savoir-faire-perles.webp', alt: 'Perles d’eau douce d’un collier ras-de-cou' },
  { number: '02', title: 'Je façonne à la main', text: 'Fil enroulé, chaînes ajustées : chaque bijou prend le temps qu’il lui faut.', image: '/savoir-faire-faconnage.webp', alt: 'Améthyste enroulée de fil doré et médaillon de nacre' },
  { number: '03', title: 'Je l’emballe pour vous', text: 'Un écrin soigné, prêt à offrir : l’emballage cadeau est offert.', image: '/savoir-faire-piece.webp', alt: 'Créoles dorées portées avec perles d’eau douce' },
];

function BotanicalMark({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 220 300" aria-hidden="true">
      
    </svg>
  );
}

// Remonte en haut à chaque changement de page, et descend jusqu'à l'ancre (#...) quand il y en a une.
function RouteMeta() {
  const { pathname } = useLocation();
  useEffect(() => {
    const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
    if (path.startsWith('/produits/') || path.startsWith('/collections/')) return;
    applyPageMeta(ROUTE_META[path] ?? NOT_FOUND_META);
  }, [pathname]);
  return null;
}

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      let tries = 0;
      const timers: number[] = [];
      const tick = () => {
        const element = document.getElementById(id);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (tries++ < 20) {
          timers.push(window.setTimeout(tick, 100));
        }
      };
      tick();
      return () => timers.forEach((timer) => window.clearTimeout(timer));
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, hash]);
  return null;
}

function HomePage() {
  const [activeCollectionHandle, setActiveCollectionHandle] = useState<string | null>(null);
  const { products, collections, error } = useShopifyData();

  const visibleCollections = useMemo(
    () => (collections ?? []).filter((collection) => collection.handle !== 'frontpage'),
    [collections],
  );

  const homeProducts = useMemo(() => {
    if (!products) return [];
    if (!activeCollectionHandle) return products;
    const collection = collections?.find((candidate) => candidate.handle === activeCollectionHandle);
    if (!collection) return products;
    return products.filter((product) => collection.productHandles.includes(product.handle));
  }, [products, collections, activeCollectionHandle]);

  return (
    <Layout>
      <main id="top">
        <section className="hero-section">
          <div className="hero-copy">
            <span className="eyebrow light-eyebrow">Bijoux faits main</span>
            <h1>Des bijoux<br /><em>uniques et sensibles</em></h1>
            <p>Chaque pièce est imaginée et façonnée à la main, avec de véritables perles de culture et une attention particulière portée aux détails.</p>
            <a className="button button-light" href="#shop">Découvrir les créations <ArrowRight size={15} /></a>
            <div className="hero-signature">Emerelys <span>créations faites main</span></div>
          </div>
          <div className="hero-art">
            <img
              src="/hero-creoles-perles-1280.webp"
              srcSet="/hero-creoles-perles-640.webp 640w, /hero-creoles-perles-1280.webp 1280w"
              sizes="(max-width: 820px) 100vw, 50vw"
              alt="Boucles d’oreilles créoles dorées reliées par des chaînettes, avec perles, pierres vert pâle et perles à facettes roses et violettes"
              decoding="async"
              {...({ fetchpriority: 'high' } as Record<string, string>)}
            />
            <div className="hero-art-wash" />
            <BotanicalMark className="hero-botanical" />
            <div className="hero-stamp"><Leaf size={16} /><span>Faite pour<br />être gardée</span></div>
          </div>
        </section>

        <section className="category-section section-pad" id="shop">
          <img className="collection-deco-nenuphars" src="/story-nenuphars.webp" alt="" aria-hidden="true" />
          <div className="section-heading centered-heading">
            <span className="eyebrow">La collection</span>
            <h2>Des histoires à porter.<br /><em>Des pièces uniques, façonnées avec le cœur.</em></h2>
          </div>
          {error && <p className="shop-error" style={{ textAlign: 'center' }}>{error}</p>}
          {visibleCollections.length === 0 && !error && <p className="shop-loading">Les collections arrivent très bientôt.</p>}
          <div className="category-grid">
            {visibleCollections.slice(0, 4).map((category) => (
              <Link className="category-card" to={`/collections/${category.handle}`} key={category.id}>
                <div className="category-image">{category.image && <img src={category.image.url} alt={category.title} />}</div>
                <div className="category-meta"><strong>{category.title}</strong><span>{category.productCount > 0 ? `${category.productCount} ${category.productCount > 1 ? 'créations' : 'création'}` : 'Découvrir'}</span></div>
              </Link>
            ))}
          </div>
        </section>

        <div id="push-strip-slot" />

        <section className="product-section section-pad" id="products">
          <div className="section-heading product-heading">
            <div><span className="eyebrow">Les créations de l’atelier</span><h2>Mes pièces <em>coup de cœur</em></h2></div>
            <Link className="text-link" to="/boutique">Voir toutes les pièces <ArrowUpRight size={16} /></Link>
          </div>
          <div className="filter-row" aria-label="Catégories de produits">
            <button className={activeCollectionHandle === null ? 'filter-button active' : 'filter-button'} onClick={() => setActiveCollectionHandle(null)}>Tous</button>
            {visibleCollections.map((collection) => (
              <button
                className={activeCollectionHandle === collection.handle ? 'filter-button active' : 'filter-button'}
                key={collection.id}
                onClick={() => setActiveCollectionHandle(collection.handle)}
              >
                {collection.title}
              </button>
            ))}
          </div>
          {products && homeProducts.length === 0 && <p className="shop-loading" style={{ paddingBottom: 40 }}>Aucune création dans cette collection pour l’instant.</p>}
          <div className="product-grid">
            {homeProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        <section className="feature-pair">
          <Link className="feature-card feature-necklace" to="/boutique">
            <img src={editorialImages.necklace} alt="Collier ras-de-cou en perles d’eau douce avec drapés de chaînes dorées et pendentif en goutte" />
            <div className="feature-overlay" />
            <div className="feature-content"><span className="eyebrow light-eyebrow">Pour les jours précieux</span><h2>Colliers<br /><em>de cérémonie</em></h2><span className="feature-link">Découvrir la sélection <ArrowRight size={15} /></span></div>
          </Link>
          <Link className="feature-card feature-custom" to="/sur-mesure">
            <img src="/sur-mesure-nacre.webp" alt="Gros plan d’une créole en nacre façonnée à la main, fil doré enroulé autour d’une améthyste" loading="lazy" decoding="async" />
            <div className="feature-overlay" />
            <div className="feature-content"><span className="eyebrow light-eyebrow">Imaginé rien que pour vous</span><h2>Vos bijoux<br /><em>sur mesure</em></h2><p className="feature-text">Un mariage, une cérémonie, un cadeau qui a du sens : racontez-moi votre projet, je vous réponds avec un devis.</p><span className="feature-link">Raconter mon projet <ArrowRight size={15} /></span></div>
          </Link>
        </section>

        <section className="service-strip">
          <div><Sparkles size={17} /><span><strong>Façonné à la main</strong><small>Chaque pièce est réalisée avec soin.</small></span></div>
          <div><Leaf size={17} /><span><strong>Des pièces uniques</strong><small>Aucune création ne ressemble à une autre.</small></span></div>
          <div><Check size={17} /><span><strong>Perles de culture</strong><small>Choisies une à une pour leur éclat.</small></span></div>
          <div><Mail size={17} /><span><strong>Une question ?</strong><small>Écrivez-moi, je serai ravie de vous répondre.</small></span></div>
        </section>

        <section className="atelier-collage" id="story">
          <div className="collage-panneau">
            <div className="collage-texte">
              <span className="eyebrow">L’histoire de l’atelier</span>
              <h2>Des bijoux nés de <em>mes mains</em></h2>
              <p>Je crée chaque pièce en petite série ou en exemplaire unique, avec le temps nécessaire pour choisir les matières et révéler leur personnalité. Les véritables perles de culture sont au cœur de mon travail : chacune possède sa forme, sa lumière et son histoire.</p>
            </div>
            <img className="collage-lotus collage-lotus-petit" src="/lotus-aquarelle.webp" alt="" aria-hidden="true" loading="lazy" />
            <figure className="collage-perles">
              <img src="/collage-perles.webp" alt="Boucles d’oreilles dorées en perles d’eau douce" loading="lazy" decoding="async" />
              <figcaption>Perles d’eau douce</figcaption>
              <img className="collage-lotus collage-lotus-grand" src="/lotus-aquarelle.webp" alt="" aria-hidden="true" loading="lazy" />
            </figure>
            <figure className="collage-principale">
              <img src="/story-portee.webp" alt="Boucle d’oreille portée : créole dorée, disque de nacre, perles de culture et chaînes" loading="lazy" decoding="async" />
              <figcaption>Nacre et perles de culture</figcaption>
              <img className="collage-lotus collage-lotus-mobile" src="/lotus-aquarelle.webp" alt="" aria-hidden="true" loading="lazy" />
            </figure>
            <figure className="collage-arche-droite">
              <img src="/collage-portees.webp" alt="Boucles d’oreilles créoles portées, avec chaînettes et perles" loading="lazy" decoding="async" />
              <figcaption>Créoles à chaînettes</figcaption>
            </figure>
            <figure className="collage-arche-gauche">
              <img src="/collage-nacre-doree.webp" alt="Créoles dorées avec pastilles et perles suspendues" loading="lazy" decoding="async" />
              <figcaption>Créoles et perles suspendues</figcaption>
            </figure>
            <figure className="collage-detail">
              <img src="/sur-mesure-nacre.webp" alt="Gros plan d’une créole en nacre façonnée à la main" loading="lazy" decoding="async" />
              <figcaption>Fil enroulé à la main</figcaption>
            </figure>
            <Link className="collage-lien" to="/atelier">Découvrir mon univers <ArrowRight size={15} /></Link>
            <figure className="collage-large">
              <img src="/collage-chainettes.webp" alt="Boucles d’oreilles dorées à longues chaînettes et perles" loading="lazy" decoding="async" />
              <figcaption>Chaînettes et perles</figcaption>
            </figure>
          </div>
        </section>

        <section className="quote-section">
          <div className="quote-flower flower-left" aria-hidden="true" /><div className="quote-flower flower-right" aria-hidden="true" />
          <span className="eyebrow">Le mot de l’atelier</span><blockquote>“Mon collier est encore plus beau que je l’imaginais !<br />On sent la délicatesse du fait main,<br />et chaque perle semble avoir sa propre âme.”</blockquote>
          <div className="quote-author"><span className="quote-line" /> <span>Camille, cliente de l’atelier</span> <span className="quote-line" /></div>
        </section>

        <section className="journal-section section-pad" id="journal">
          <div className="section-heading savoir-heading"><span className="eyebrow">Mon savoir-faire</span><h2>De la perle à l’écrin, <em>tout passe par mes mains</em></h2></div>
          <div className="story-grid">
            {savoirFaire.map((step) => (
              <div className="journal-card savoir-card" key={step.number}>
                <div className="journal-image"><img src={step.image} alt={step.alt} loading="lazy" /></div>
                <span className="savoir-number">{step.number}</span>
                <h3>{step.title}</h3>
                <p className="savoir-text">{step.text}</p>
              </div>
            ))}
          </div>
        </section>

    </main>
    </Layout>
  );
}

function App() {
  return (
    <>
      <NotificationOnboarding />
      <DropBanner />
      <ScrollManager />
      <RouteMeta />
      
      <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/boutique" element={<Layout><ShopPage /></Layout>} />
      <Route path="/collections" element={<Layout><CollectionsPage /></Layout>} />
      <Route path="/collections/:handle" element={<Layout><CollectionPage /></Layout>} />
      <Route path="/produits/:handle" element={<Layout><ProductPage /></Layout>} />
      <Route path="/panier" element={<Layout><CartPage /></Layout>} />
      <Route path="/atelier" element={<Layout><AboutPage /></Layout>} />
      <Route path="/compte" element={<Layout><AccountPage /></Layout>} />
      <Route path="/notifications" element={<Layout><NotificationSettingsPage /></Layout>} />
      <Route path="/admin/notifications" element={<Layout><AdminNotificationsPage /></Layout>} />
      <Route path="/admin/diagnostic" element={<Layout><PushDiagnosticsPage /></Layout>} />
      <Route path="/favoris" element={<Layout><FavoritesPage /></Layout>} />
      <Route path="/informations" element={<Layout><InformationsPage /></Layout>} />
      <Route path="/mentions-legales" element={<Layout><MentionsLegalesPage /></Layout>} />
      <Route path="/cgv" element={<Layout><CgvPage /></Layout>} />
      <Route path="/confidentialite" element={<Layout><ConfidentialitePage /></Layout>} />
      <Route path="/livraison-retours" element={<Layout><LivraisonRetoursPage /></Layout>} />
      <Route path="/retractation" element={<Layout><RetractationPage /></Layout>} />
      <Route path="/sur-mesure" element={<Layout><SurMesurePage /></Layout>} />
      <Route path="*" element={<Layout>
        <div className="shop-page cart-empty">
          <h1>Page <em>introuvable</em></h1>
          <p>Cette page n’existe pas ou plus.</p>
          <Link to="/" className="button button-light">Retour à l’accueil <ArrowRight size={15} /></Link>
        </div>
      </Layout>} />
    </Routes>
    </>
  );
}

export default App;