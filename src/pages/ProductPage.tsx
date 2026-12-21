import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Bell, Check, Leaf, Loader2, Package, ShieldCheck } from 'lucide-react';
import { formatMoney, getProduct, ProductDetail } from '@/lib/shopify';
import { useCart } from '@/context/CartContext';
import { useFavorites } from '@/context/FavoritesContext';
import { isDropPending, unavailableLabel } from '@/lib/favoriteAlerts';
import { isPushSubscribed } from '@/lib/onesignal';
import { DropCountdown, useDrop } from '@/components/DropCountdown';
import { shortDescription, usePageMeta } from '@/lib/seo';

export default function ProductPage() {
  const { handle } = useParams<{ handle: string }>();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [added, setAdded] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const { addToCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [pushOn, setPushOn] = useState(false);
  const drop = useDrop(product);

  // Relit la fiche dans Shopify et l'affiche dès que le bijou est achetable.
  const refreshProduct = useCallback(async (): Promise<boolean> => {
    if (!handle) return false;
    const loaded = await getProduct(handle).catch(() => null);
    if (!loaded?.availableForSale) return false;
    setProduct(loaded);
    const firstAvailable = loaded.variants.find((variant) => variant.availableForSale);
    if (firstAvailable) setSelectedVariantId(firstAvailable.id);
    return true;
  }, [handle]);

  // À la fin du compte à rebours (ou en arrivant depuis la notification de sortie, quand Shopify
  // n'affiche pas encore le bijou en vente), on relit la fiche toutes les 3 secondes pendant
  // 3 minutes : « Ajouter au panier » apparaît tout seul, sans rien recharger.
  useEffect(() => {
    if (!drop || !handle || product?.availableForSale) return undefined;
    const justReleased = drop.releasedAt && Date.now() - drop.releasedAt.getTime() < 15 * 60 * 1000;
    if (drop.releasedAt && !justReleased) return undefined;
    let cancelled = false;
    let poll: number | undefined;
    const start = window.setTimeout(() => {
      let tries = 0;
      poll = window.setInterval(() => {
        tries += 1;
        if (tries > 60) { window.clearInterval(poll); return; }
        refreshProduct().then((ok) => { if (ok || cancelled) window.clearInterval(poll); });
      }, 3000);
    }, justReleased ? 0 : Math.max(0, drop.releaseAt.getTime() - Date.now()));
    return () => { cancelled = true; window.clearTimeout(start); if (poll) window.clearInterval(poll); };
  }, [drop, handle, product?.availableForSale, refreshProduct]);

  // L'appli installée sur l'écran d'accueil n'a pas de bouton « actualiser » : quand on y revient
  // (par exemple en touchant la notification), on relit la fiche si le bijou n'était pas en vente.
  useEffect(() => {
    if (product?.availableForSale) return undefined;
    const onVisible = () => { if (document.visibilityState === 'visible') refreshProduct(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', onVisible);
    return () => { document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('pageshow', onVisible); };
  }, [product?.availableForSale, refreshProduct]);

  useEffect(() => {
    let cancelled = false;
    const check = () => isPushSubscribed().then((on) => { if (!cancelled) setPushOn(on); }).catch(() => undefined);
    check();
    const timer = window.setTimeout(check, 4000);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, []);
  usePageMeta(product ? { title: `${product.title} | Emerelys`, description: shortDescription(product.description) } : null);

  useEffect(() => {
    let cancelled = false;
    setProduct(null);
    setError(null);
    setQuantity(1);
    setAdded(false);
    getProduct(handle ?? '')
      .then((loaded) => {
        if (cancelled) return;
        if (loaded) {
          setProduct(loaded);
          const firstAvailable = loaded.variants.find((variant) => variant.availableForSale);
          setSelectedVariantId(firstAvailable?.id ?? loaded.variants[0]?.id ?? null);
        } else {
          setError('Cette création n’existe pas ou plus.');
        }
      })
      .catch((cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'Erreur'); });
    return () => { cancelled = true; };
  }, [handle]);

  if (error) return <div className="shop-page"><p className="shop-error">{error}</p><Link to="/boutique" className="button button-light">Retour à la boutique <ArrowRight size={15} /></Link></div>;
  if (!product) return <div className="shop-page"><p className="shop-loading">Chargement de la création…</p></div>;

  const selectedVariant = product.variants.find((variant) => variant.id === selectedVariantId) ?? product.variants[0] ?? null;
  const images = product.images.length > 0 ? product.images : product.featuredImage ? [product.featuredImage] : [];
  const canAdd = Boolean(selectedVariant?.availableForSale);
  const liked = isFavorite(product.handle);

  const handleAdd = async (): Promise<void> => {
    if (!selectedVariant) return;
    const ok = await addToCart(selectedVariant.id, quantity);
    if (ok) {
      setAdded(true);
      window.setTimeout(() => setAdded(false), 2400);
    }
  };

  return (
    <div className="product-page section-pad">
      <nav className="breadcrumbs" aria-label="Fil d’ariane">
        <Link to="/">Accueil</Link><span>/</span><Link to="/boutique">La boutique</Link><span>/</span><em>{product.title}</em>
      </nav>

      <div className="product-detail">
        <div className="product-gallery">
          <div className="product-gallery-main">
            {images.length > 0
              ? <img src={images[activeImage]?.url} alt={images[activeImage]?.altText ?? product.title} />
              : <span className="product-image-placeholder" />}
            {!product.availableForSale && <span className="sold-out-badge">{unavailableLabel(product, drop)}</span>}
          </div>
          {images.length > 1 && (
            <div className="product-gallery-thumbs">
              {images.map((image, index) => (
                <button
                  key={image.url}
                  className={index === activeImage ? 'is-active' : ''}
                  onClick={() => setActiveImage(index)}
                  aria-label={`Voir l’image ${index + 1}`}
                >
                  <img src={image.url} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="product-detail-info">
          <span className="eyebrow">{product.productType || 'Création de l’atelier'}</span>
          <h1>{product.title}</h1>
          <strong className="product-detail-price">{formatMoney(selectedVariant?.price ?? product.price)}</strong>
          <span className="product-detail-tax">Prix TTC, TVA non applicable · <Link to="/livraison-retours">Frais de livraison</Link> en sus, offerts dès 150 €</span>

          {product.options.filter((option) => option.name !== 'Title' && option.values.length > 1).map((option) => {
            const variantsForOption = product.variants;
            return (
              <div className="option-block" key={option.name}>
                <span className="option-name">{option.name}</span>
                <div className="option-values">
                  {option.values.map((value) => {
                    const variant = variantsForOption.find((candidate) => candidate.title.includes(value));
                    if (!variant) return null;
                    return (
                      <button
                        key={value}
                        className={variant.id === selectedVariantId ? 'option-value is-selected' : 'option-value'}
                        onClick={() => setSelectedVariantId(variant.id)}
                      >
                        {value}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {canAdd && <div className="quantity-block">
            <span className="option-name">Quantité</span>
            <div className="quantity-selector">
              <button onClick={() => setQuantity((current) => Math.max(1, current - 1))} aria-label="Réduire la quantité">−</button>
              <span>{quantity}</span>
              <button onClick={() => setQuantity((current) => Math.min(10, current + 1))} aria-label="Augmenter la quantité">+</button>
            </div>
          </div>}

          {canAdd ? (
            <button className="button button-light add-to-cart" onClick={handleAdd}>
              {added ? <>Ajouté au panier <Check size={15} /></> : <>Ajouter au panier <ArrowRight size={15} /></>}
            </button>
          ) : (
            drop?.releasedAt && Date.now() - drop.releasedAt.getTime() < 15 * 60 * 1000 ? (
            <div className="notify-block">
              <button className="button button-light add-to-cart notify-me" disabled>
                <Loader2 size={15} className="spinner" /> Mise en vente en cours…
              </button>
              <p className="notify-note">Le bijou vient de sortir : le bouton « Ajouter au panier » apparaît dans quelques secondes.</p>
            </div>
          ) : (
            <div className="notify-block">
              {drop && !drop.releasedAt && (
                <div className="drop-countdown">
                  <span className="drop-countdown-label">Sortie dans</span>
                  <DropCountdown releaseAt={drop.releaseAt} className="drop-countdown-time" prefix="" />
                  <small>le {drop.releaseAt.toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</small>
                </div>
              )}
              <button className={`button button-light add-to-cart notify-me ${liked ? 'is-on' : ''}`} onClick={() => toggleFavorite(product.handle)} aria-pressed={liked}>
                {liked ? <>Alerte activée <Check size={15} /></> : <><Bell size={15} /> Me prévenir à sa sortie</>}
              </button>
              <p className="notify-note">
                {liked
                  ? (pushOn
                    ? 'C’est noté : vous recevrez une notification dès que ce bijou sera disponible.'
                    : <>Ce bijou est dans vos favoris. Pour être prévenue dès sa sortie, <Link className="text-link" to="/notifications">activez les notifications</Link>.</>)
                  : (isDropPending(product, drop)
                    ? 'Ce bijou sortira bientôt. Ajoutez-le à vos favoris pour recevoir une notification le jour de sa sortie.'
                    : 'Ce bijou est épuisé. Ajoutez-le à vos favoris pour être prévenue s’il revient.')}
              </p>
            </div>
          ))}

          {product.description && <p className="product-detail-description">{product.description}</p>}

          <div className="product-reassurance">
            <div><Leaf size={15} /><span>Façonné à la main<br /><small>Pièce unique ou petite série</small></span></div>
            <div><Package size={15} /><span>Emballage cadeau<br /><small>Offert pour chaque commande</small></span></div>
            <div><ShieldCheck size={15} /><span>Paiement sécurisé<br /><small>via la boutique Shopify</small></span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
