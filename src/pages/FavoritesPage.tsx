import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getProducts, ShopProduct } from '@/lib/shopify';
import { useFavorites } from '@/context/FavoritesContext';
import { ProductCard } from '@/components/ProductCard';

export default function FavoritesPage() {
  const { favorites } = useFavorites();
  const [products, setProducts] = useState<ShopProduct[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getProducts(100)
      .then((loaded) => { if (!cancelled) setProducts(loaded); })
      .catch((cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'Erreur'); });
    return () => { cancelled = true; };
  }, []);

  const favoriteProducts = (products ?? []).filter((product) => favorites.includes(product.handle));

  return (
    <div className="shop-page">
      <section className="shop-hero">
        <span className="eyebrow">Mes favoris</span>
        <h1>Les créations <em>coup de cœur</em></h1>
        <p>Retrouvez ici les pièces que vous avez aimées, le temps d’y penser.</p>
      </section>
      {error && <p className="shop-error">{error}</p>}
      {!products && !error && <p className="shop-loading">Chargement de vos favoris…</p>}
      {products && favoriteProducts.length === 0 && (
        <div className="favorites-empty">
          <p>Aucun favori pour l’instant.<br />Touchez la fleur de lotus sur une création pour l’ajouter ici.</p>
          <Link to="/boutique" className="button button-light">Découvrir les créations <ArrowRight size={15} /></Link>
        </div>
      )}
      {favoriteProducts.length > 0 && (
        <div className="product-grid">
          {favoriteProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
