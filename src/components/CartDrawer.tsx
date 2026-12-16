import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Minus, Plus, Trash2, X } from 'lucide-react';
import { formatMoney } from '@/lib/shopify';
import { useCart } from '@/context/CartContext';

// Colonne de gauche qui s'ouvre quand on ajoute une création au panier (ou qu'on clique sur le sac).
export default function CartDrawer() {
  const { cart, pending, error, drawerOpen, closeDrawer, updateLine, removeLine } = useCart();
  const { pathname } = useLocation();

  // La colonne se referme quand on change de page.
  useEffect(() => {
    closeDrawer();
  }, [pathname, closeDrawer]);

  // Touche Échap pour fermer, et page figée derrière la colonne.
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [drawerOpen, closeDrawer]);

  const lines = cart?.lines ?? [];
  const count = cart?.totalQuantity ?? 0;

  return (
    <>
      <div className={drawerOpen ? 'cart-drawer-overlay is-open' : 'cart-drawer-overlay'} onClick={closeDrawer} aria-hidden="true" />
      <aside className={drawerOpen ? 'cart-drawer is-open' : 'cart-drawer'} aria-label="Votre panier" aria-hidden={!drawerOpen}>
        <header className="cart-drawer-header">
          <h2>Votre <em>panier</em>{count > 0 && <span> ({count})</span>}</h2>
          <button className="cart-drawer-close" onClick={closeDrawer} aria-label="Fermer le panier"><X size={19} /></button>
        </header>

        {lines.length === 0 ? (
          <div className="cart-drawer-empty">
            <p>Votre panier est vide pour l’instant.</p>
            <Link to="/boutique" className="button push-cta" onClick={closeDrawer}>Découvrir les créations <ArrowRight size={15} /></Link>
          </div>
        ) : (
          <>
            <div className="cart-drawer-body">
              {error && <p className="shop-error">{error}</p>}
              {lines.map((line) => (
                <div className="cart-drawer-line" key={line.id}>
                  <div className="cart-drawer-image">
                    {line.image ? <img src={line.image.url} alt={line.image.altText ?? line.productTitle} /> : <span className="product-image-placeholder" />}
                  </div>
                  <div className="cart-drawer-info">
                    <Link to={`/produits/${line.productHandle}`} onClick={closeDrawer}><strong>{line.productTitle}</strong></Link>
                    {line.variantTitle && <span className="cart-drawer-variant">{line.variantTitle}</span>}
                    <div className="cart-drawer-row">
                      <div className="cart-drawer-qty">
                        <button aria-label="Réduire la quantité" disabled={pending} onClick={() => updateLine(line.id, line.quantity - 1)}><Minus size={13} /></button>
                        <span>{line.quantity}</span>
                        <button aria-label="Augmenter la quantité" disabled={pending} onClick={() => updateLine(line.id, line.quantity + 1)}><Plus size={13} /></button>
                      </div>
                      <strong>{formatMoney(line.lineTotal)}</strong>
                    </div>
                  </div>
                  <button className="cart-drawer-remove" aria-label={`Retirer ${line.productTitle} du panier`} disabled={pending} onClick={() => removeLine(line.id)}><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
            <footer className="cart-drawer-footer">
              <div className="cart-drawer-subtotal"><span>Sous-total</span><strong>{cart ? formatMoney(cart.subtotal) : ''}</strong></div>
              <p>Frais de livraison affichés à l’étape suivante, offerts dès 150 €. Emballage cadeau offert.</p>
              <a className="button push-cta" href={cart?.checkoutUrl}>Passer au paiement <ArrowRight size={15} /></a>
              <p className="cart-terms">En passant commande, vous acceptez les <Link to="/cgv" onClick={closeDrawer}>conditions générales de vente</Link>.</p>
              <Link to="/panier" className="cart-drawer-link" onClick={closeDrawer}>Voir le panier</Link>
            </footer>
          </>
        )}
      </aside>
    </>
  );
}