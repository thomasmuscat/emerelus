import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Check, Leaf, Package, ShieldCheck } from 'lucide-react';
import { formatMoney, getProduct, ProductDetail } from '@/lib/shopify';
import { useCart } from '@/context/CartContext';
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
            {!product.availableForSale && <span className="sold-out-badge">Épuisé</span>}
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

          <div className="quantity-block">
            <span className="option-name">Quantité</span>
            <div className="quantity-selector">
              <button onClick={() => setQuantity((current) => Math.max(1, current - 1))} aria-label="Réduire la quantité">−</button>
              <span>{quantity}</span>
              <button onClick={() => setQuantity((current) => Math.min(10, current + 1))} aria-label="Augmenter la quantité">+</button>
            </div>
          </div>

          <button className="button button-light add-to-cart" disabled={!canAdd} onClick={handleAdd}>
            {canAdd ? (added ? <>Ajouté au panier <Check size={15} /></> : <>Ajouter au panier <ArrowRight size={15} /></>) : 'Pièce épuisée'}
          </button>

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
