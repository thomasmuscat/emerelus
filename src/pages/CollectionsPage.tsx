import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CollectionSummary, getCollections } from '@/lib/shopify';

export default function CollectionsPage() {
  const [collections, setCollections] = useState<CollectionSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCollections()
      .then((loaded) => { if (!cancelled) setCollections(loaded); })
      .catch((cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'Erreur'); });
    return () => { cancelled = true; };
  }, []);

  const visibleCollections = useMemo(
    () => (collections ?? []).filter((collection) => collection.handle !== 'frontpage'),
    [collections],
  );

  return (
    <div className="shop-page">
      <section className="shop-hero">
        <span className="eyebrow">Les collections</span>
        <h1>Des <em>univers</em> à porter</h1>
        <p>Chaque collection raconte une histoire, imaginée et façonnée dans l’atelier.</p>
      </section>
      {error && <p className="shop-error">{error}</p>}
      {!collections && !error && <p className="shop-loading">Chargement des collections…</p>}
      {collections && visibleCollections.length === 0 && <p className="shop-loading">Les collections arrivent très bientôt.</p>}
      {collections && visibleCollections.length > 0 && (
        <div className="collections-grid">
          {visibleCollections.map((collection) => (
            <Link className="collection-card" to={`/collections/${collection.handle}`} key={collection.id}>
              <div className="collection-image">
                {collection.image
                  ? <img src={collection.image.url} alt={collection.image.altText ?? collection.title} loading="lazy" />
                  : <span className="collection-placeholder" />}
              </div>
              <div className="collection-meta">
                <div>
                  <strong>{collection.title}</strong>
                  <span>{collection.productCount > 0 ? `${collection.productCount} ${collection.productCount > 1 ? 'créations' : 'création'}` : 'Découvrir'}</span>
                </div>
                <ArrowRight size={16} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
