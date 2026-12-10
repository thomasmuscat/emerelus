import { useEffect, useState } from 'react';
import { getCollections, getProducts, CollectionSummary, ShopProduct } from '@/lib/shopify';

export function useShopifyData(limit = 6) {
  const [products, setProducts] = useState<ShopProduct[] | null>(null);
  const [collections, setCollections] = useState<CollectionSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getProducts(limit), getCollections()])
      .then(([loadedProducts, loadedCollections]) => {
        if (cancelled) return;
        setProducts(loadedProducts);
        setCollections(loadedCollections);
      })
      .catch((cause) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Erreur de connexion à la boutique.');
      });
    return () => {
      cancelled = true;
    };
  }, [limit]);

  return { products, collections, error };
}
