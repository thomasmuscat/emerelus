import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell } from 'lucide-react';
import { firstAvailableVariantId, formatMoney, ShopProduct } from '@/lib/shopify';
import { useCart } from '@/context/CartContext';
import { useFavorites } from '@/context/FavoritesContext';
import LotusIcon from '@/components/LotusIcon';
import { isDropPending, unavailableLabel } from '@/lib/favoriteAlerts';
import { DropCountdown, useDrop } from '@/components/DropCountdown';

const TONES = ['warm', 'ivory', 'pale', 'sage', 'sand', 'cream'];

export function ProductCard({ product, tone }: { product: ShopProduct; tone?: string }) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const [added, setAdded] = useState(false);
  const { addToCart } = useCart();
  const variantId = firstAvailableVariantId(product);
  const image = product.featuredImage;
  const liked = isFavorite(product.handle);
  const drop = useDrop(product);

  const handleAdd = async (): Promise<void> => {
    if (!variantId) return;
    const ok = await addToCart(variantId);
    if (ok) {
      setAdded(true);
      window.setTimeout(() => setAdded(false), 2000);
    }
  };

  return (
    <article className="product-card">
      <div className={`product-image ${tone ?? TONES[product.title.length % TONES.length]}`}>
        <Link to={`/produits/${product.handle}`} className="product-image-link" aria-label={product.title}>
          {image
            ? <img src={image.url} alt={image.altText ?? product.title} loading="lazy" decoding="async" />
            : <span className="product-image-placeholder" />}
        </Link>
        <button
          className={`favorite-button ${liked ? 'liked' : ''}`}
          aria-label={liked ? `Retirer ${product.title} des favoris` : `Ajouter ${product.title} aux favoris`}
          onClick={() => toggleFavorite(product.handle)}
        >
          <LotusIcon size={17} filled={liked} />
        </button>
        {drop && !drop.releasedAt && (
          <div className="card-drop-badge">
            <span>Sortie dans</span>
            <DropCountdown releaseAt={drop.releaseAt} className="card-drop-time" prefix="" />
          </div>
        )}
        {product.availableForSale && variantId ? (
          <button className="quick-add is-visible" onClick={handleAdd}>
            {added ? 'Ajouté au panier' : 'Ajouter au panier'} {added ? <LotusIcon size={14} filled /> : <ArrowRight size={14} />}
          </button>
        ) : (
          <button
            className={`quick-add sold-out notify-me ${liked ? 'is-on' : ''}`}
            onClick={() => toggleFavorite(product.handle)}
            aria-pressed={liked}
          >
            {liked
              ? <>Alerte activée <LotusIcon size={13} filled /></>
              : isDropPending(product, drop) ? <><Bell size={13} /> Me prévenir</> : unavailableLabel(product, drop)}
          </button>
        )}
      </div>
      <div className="product-info">
        <div>
          <h3><Link to={`/produits/${product.handle}`}>{product.title}</Link></h3>
          <span>{product.productType || 'Création'}</span>
        </div>
        <strong>{formatMoney(product.price)}</strong>
      </div>
    </article>
  );
}
