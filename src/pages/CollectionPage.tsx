import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CollectionSummary, getCollection, ShopProduct } from '@/lib/shopify';
import { ProductCard } from '@/components/ProductCard';
import { shortDescription, usePageMeta } from '@/lib/seo';

export default function CollectionPage() {
  const { handle } = useParams<{ handle: string }>();
  const [result, setResult] = useState<{ collection: CollectionSummary; products: ShopProduct[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  usePageMeta(result ? { title: `${result.collection.title} — collection | Emerelys`, description: shortDescription(result.collection.description) } : null);

  useEffect(() => {
    let cancelled = false;
    setResult(null);
    setError(null);
    getCollection(handle ?? '')
      .then((loaded) => {
        if (cancelled) return;
        if (loaded) setResult(loaded);
        else setError('Cette collection n’existe pas ou plus.');
      })
      .catch((cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'Erreur'); });
    return () => { cancelled = true; };
  }, [handle]);

  return (
    <div className="shop-page">
      {error && <p className="shop-error">{error}</p>}
      {!result && !error && <p className="shop-loading">Chargement de la collection…</p>}
      {result && (
        <>
          <section className="shop-hero">
            <span className="eyebrow">La collection</span>
            <h1>{result.collection.title}</h1>
            {result.collection.description && <p>{result.collection.description}</p>}
          </section>
          {result.products.length === 0 ? (
            <p className="shop-loading">Cette collection est vide pour l’instant.</p>
          ) : (
            <div className="shop-grid">
              {result.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
          <section className="shop-collection-links">
            <Link to="/collections" className="button button-light">Toutes les collections <ArrowRight size={15} /></Link>
          </section>
        </>
      )}
    </div>
  );
}
