import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { formatMoney, ShopProduct, getProducts } from '@/lib/shopify';
import { useCart } from '@/context/CartContext';
import { ProductCard } from '@/components/ProductCard';

export default function ShopPage() {
  const [products, setProducts] = useState<ShopProduct[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getProducts()
      .then((loaded) => { if (!cancelled) setProducts(loaded); })
      .catch((cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'Erreur'); });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="shop-page">
      <section className="shop-hero">
        <span className="eyebrow">La boutique</span>
        <h1>Toutes les <em>créations</em></h1>
        <p>Chaque pièce est façonnée à la main, en série limitée ou en exemplaire unique.</p>
      </section>
      {error && <p className="shop-error">{error}</p>}
      {!products && !error && <p className="shop-loading">Chargement des créations…</p>}
      {products && products.length === 0 && <p className="shop-loading">Les premières créations arrivent très bientôt.</p>}
      {products && products.length > 0 && (
        <div className="shop-grid">
          {products.map((product, index) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
      <section className="shop-collection-links">
        <Link to="/collections" className="button button-light">Voir les collections <ArrowRight size={15} /></Link>
      </section>
    </div>
  );
}
