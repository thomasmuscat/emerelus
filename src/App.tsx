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

const editorialImages = {
  hero: 'https://imgur.com/gq7gc1C.jpeg',
  necklace: 'https://images.pexels.com/photos/20186659/pexels-photo-20186659.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  earrings: 'https://images.pexels.com/photos/35837476/pexels-photo-35837476.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  greenPortrait: 'https://images.pexels.com/photos/35907399/pexels-photo-35907399.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  pinkFlowers: 'https://images.pexels.com/photos/32103537/pexels-photo-32103537.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
};

const stories = [
  { eyebrow: 'Carnet de création', title: 'Quand un bijou devient un héritage', image: editorialImages.pinkFlowers },
  { eyebrow: 'Geste & matière', title: 'La lumière douce entre les pétales', image: editorialImages.pinkFlowers },
  { eyebrow: 'Inspirée par le vivant', title: 'Une promenade au jardin doré', image: editorialImages.greenPortrait },
];

function BotanicalMark({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 220 300" aria-hidden="true">
      
    </svg>
  );
}

// Remonte en haut à chaque changement de page, et descend jusqu'à l'ancre (#...) quand il y en a une.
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
              src="https://i.imgur.com/gq7gc1Ch.jpeg"
              srcSet="https://i.imgur.com/gq7gc1Cl.jpeg 640w, https://i.imgur.com/gq7gc1Ch.jpeg 1024w"
              sizes="(max-width: 820px) 100vw, 50vw"
              alt="Création de bijoux et perles de culture dans un univers végétal"
              decoding="async"
              {...({ fetchpriority: 'high' } as Record<string, string>)}
            />
            <div className="hero-art-wash" />
            <BotanicalMark className="hero-botanical" />
            <div className="hero-stamp"><Leaf size={16} /><span>Faite pour<br />être gardée</span></div>
          </div>
        </section>

        <section className="category-section section-pad" id="shop">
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
                <div className="category-meta"><strong>{category.title}</strong><span>{category.productCount > 0 ? `${category.productCount} créations` : 'Découvrir'}</span></div>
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
            <img src={editorialImages.necklace} alt="Bijoux faits main dans une lumière douce" />
            <div className="feature-overlay" />
            <div className="feature-content"><span className="eyebrow light-eyebrow">Pour les jours précieux</span><h2>Colliers<br /><em>de cérémonie</em></h2><span className="feature-link">Découvrir la sélection <ArrowRight size={15} /></span></div>
          </Link>
          <Link className="feature-card feature-earrings" to="/boutique">
            <img src={editorialImages.earrings} alt="Boucles d’oreilles artisanales portées par une femme" />
            <div className="feature-overlay" />
            <div className="feature-content"><span className="eyebrow light-eyebrow">Des détails qui parlent</span><h2>Boucles<br /><em>singulières</em></h2><span className="feature-link">Voir les boucles <ArrowRight size={15} /></span></div>
          </Link>
        </section>

        <section className="service-strip">
          <div><Sparkles size={17} /><span><strong>Façonné à la main</strong><small>Chaque pièce est réalisée avec soin.</small></span></div>
          <div><Leaf size={17} /><span><strong>Des pièces uniques</strong><small>Aucune création ne ressemble à une autre.</small></span></div>
          <div><Check size={17} /><span><strong>Perles de culture</strong><small>Choisies une à une pour leur éclat.</small></span></div>
          <div><Mail size={17} /><span><strong>Une question ?</strong><small>Écrivez-moi, je serai ravie de vous répondre.</small></span></div>
        </section>

        <section className="story-section" id="story">
  <img className="story-deco story-deco-branche" src="/story-branche-haut.webp" alt="" aria-hidden="true" />
  <img className="story-deco story-deco-nenuphars" src="/story-nenuphars.webp" alt="" aria-hidden="true" />
  <div className="story-art">
    <div className="story-frame-wrap">
      <div className="story-photo-frame">
        <img
          className="story-photo"
          src="https://imgur.com/lMilmcF.jpeg"
          alt="L'atelier de création de bijoux"
        />
        <img className="story-cadre" src="/story-cadre.webp" alt="" aria-hidden="true" />
      </div>
      <img className="story-deco-fleurs" src="/story-fleurs-gauche.webp" alt="" aria-hidden="true" />
    </div>
  </div>
  <div className="story-copy"><span className="eyebrow light-eyebrow">L’histoire de l’atelier</span><h2>Des bijoux nés de mes mains</h2><p>Je crée chaque pièce en petite série ou en exemplaire unique, avec le temps nécessaire pour choisir les matières et révéler leur personnalité.</p><p>Les véritables perles de culture sont au cœur de mon travail : chacune possède sa forme, sa lumière et son histoire.</p><Link className="button button-light" to="/atelier">Découvrir mon univers <ArrowRight size={15} /></Link></div>
</section>

        <section className="quote-section">
          <div className="quote-flower flower-left" aria-hidden="true" /><div className="quote-flower flower-right" aria-hidden="true" />
          <span className="eyebrow">Le mot de l’atelier</span><blockquote>“Mon collier est encore plus beau que je l’imaginais !<br />On sent la délicatesse du fait main,<br />et chaque perle semble avoir sa propre âme.”</blockquote>
          <div className="quote-author"><span className="quote-line" /> <span>Camille, cliente de l’atelier</span> <span className="quote-line" /></div>
        </section>

        <section className="journal-section section-pad" id="journal">
          <div className="section-heading product-heading"><div><span className="eyebrow">Le carnet de l’atelier</span><h2>Mes <em>inspirations</em></h2></div><Link className="text-link" to="/atelier">Tout découvrir <ArrowUpRight size={16} /></Link></div>
          <div className="story-grid">
            {stories.map((story) => <Link className="journal-card" to="/atelier" key={story.title}><div className="journal-image"><img src={story.image} alt={story.title} /></div><span className="journal-eyebrow">{story.eyebrow}</span><h3>{story.title}</h3><p>Lire dans le carnet <ArrowRight size={13} /></p></Link>)}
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
      <ScrollManager />
      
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