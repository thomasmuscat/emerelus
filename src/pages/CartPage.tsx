import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, Trash2 } from 'lucide-react';
import { formatMoney } from '@/lib/shopify';
import { useCart } from '@/context/CartContext';

export default function CartPage() {
  const { cart, status, error, pending, updateLine, removeLine } = useCart();

  if (status === 'loading') return <div className="shop-page"><p className="shop-loading">Chargement du panier…</p></div>;

  if (!cart || cart.lines.length === 0) {
    return (
      <div className="shop-page cart-empty">
        <h1>Votre <em>panier</em></h1>
        <p>Votre panier est vide pour l’instant.<br />Les créations de l’atelier n’attendent que vous.</p>
        <Link to="/boutique" className="button button-light">Découvrir les créations <ArrowRight size={15} /></Link>
      </div>
    );
  }

  return (
    <div className="shop-page cart-page">
      <h1>Votre <em>panier</em></h1>
      {error && <p className="shop-error">{error}</p>}
      <div className="cart-lines">
        {cart.lines.map((line) => (
          <div className="cart-line" key={line.id}>
            <div className="cart-line-image">
              {line.image
                ? <img src={line.image.url} alt={line.image.altText ?? line.productTitle} />
                : <span className="product-image-placeholder" />}
            </div>
            <div className="cart-line-details">
              <Link to={`/produits/${line.productHandle}`}><strong>{line.productTitle}</strong></Link>
              {line.variantTitle && <span>{line.variantTitle}</span>}
              <span className="cart-line-unit">{formatMoney(line.unitPrice)} l’unité</span>
            </div>
            <div className="cart-line-quantity">
              <button
                aria-label="Réduire la quantité"
                disabled={pending}
                onClick={() => updateLine(line.id, line.quantity - 1)}
              ><Minus size={14} /></button>
              <span>{line.quantity}</span>
              <button
                aria-label="Augmenter la quantité"
                disabled={pending}
                onClick={() => updateLine(line.id, line.quantity + 1)}
              ><Plus size={14} /></button>
            </div>
            <strong className="cart-line-total">{formatMoney(line.lineTotal)}</strong>
            <button
              className="cart-line-remove"
              aria-label={`Retirer ${line.productTitle} du panier`}
              disabled={pending}
              onClick={() => removeLine(line.id)}
            ><Trash2 size={16} /></button>
          </div>
        ))}
      </div>

      <div className="cart-summary">
        <div className="cart-summary-row"><span>Sous-total</span><strong>{formatMoney(cart.subtotal)}</strong></div>
        <p className="cart-summary-note">Frais de livraison affichés à l’étape suivante, offerts dès 150 €. Emballage cadeau offert.</p>
        <a className="button button-light checkout-button" href={cart.checkoutUrl}>
          Passer au paiement <ArrowRight size={15} />
        </a>
        <p className="cart-terms">En passant commande, vous acceptez les <Link to="/cgv">conditions générales de vente</Link>.</p>
        <Link to="/boutique" className="text-link">Continuer mes achats</Link>
      </div>
    </div>
  );
}
