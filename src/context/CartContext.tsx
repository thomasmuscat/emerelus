import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { addCartLines, CartData, createCart, fetchCart, removeCartLine, updateCartLine } from '@/lib/shopify';

const CART_STORAGE_KEY = 'emerelys_shopify_cart_id';
// Ancien nom (faute de frappe) : relu une fois pour ne pas perdre les paniers en cours.
const LEGACY_CART_STORAGE_KEY = 'emeryls_shopify_cart_id';

type CartContextValue = {
  cart: CartData | null;
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  pending: boolean;
  addToCart: (merchandiseId: string, quantity?: number) => Promise<boolean>;
  updateLine: (lineId: string, quantity: number) => Promise<void>;
  removeLine: (lineId: string) => Promise<void>;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartData | null>(null);
  const [status, setStatus] = useState<CartContextValue['status']>('loading');
  const [error, setError] = useState<string | null>(null);
  const [pendingOperations, setPendingOperations] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  useEffect(() => {
    let cancelled = false;
    const savedCartId = window.localStorage.getItem(CART_STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_CART_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_CART_STORAGE_KEY);
    if (savedCartId) window.localStorage.setItem(CART_STORAGE_KEY, savedCartId);
    if (!savedCartId) {
      setStatus('ready');
      return;
    }
    fetchCart(savedCartId)
      .then((loaded) => {
        if (cancelled) return;
        if (loaded) {
          setCart(loaded);
        } else {
          window.localStorage.removeItem(CART_STORAGE_KEY);
        }
        setStatus('ready');
      })
      .catch(() => {
        if (cancelled) return;
        window.localStorage.removeItem(CART_STORAGE_KEY);
        setStatus('ready');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const runOperation = useCallback(async (operation: () => Promise<CartData>) => {
    setPendingOperations((current) => current + 1);
    setError(null);
    try {
      const updated = await operation();
      setCart(updated);
      window.localStorage.setItem(CART_STORAGE_KEY, updated.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Une erreur est survenue.');
      throw cause;
    } finally {
      setPendingOperations((current) => current - 1);
    }
  }, []);

  const addToCart = useCallback(
    async (merchandiseId: string, quantity = 1) => {
      try {
        await runOperation(() =>
          cart
            ? addCartLines(cart.id, [{ merchandiseId, quantity }])
            : createCart(merchandiseId, quantity),
        );
        setDrawerOpen(true);
        return true;
      } catch {
        return false;
      }
    },
    [cart, runOperation],
  );

  const updateLine = useCallback(
    (lineId: string, quantity: number) => {
      if (!cart) return Promise.resolve();
      return runOperation(() => updateCartLine(cart.id, lineId, quantity)).then(() => undefined);
    },
    [cart, runOperation],
  );

  const removeLine = useCallback(
    (lineId: string) => {
      if (!cart) return Promise.resolve();
      return runOperation(() => removeCartLine(cart.id, lineId)).then(() => undefined);
    },
    [cart, runOperation],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      status,
      error,
      pending: pendingOperations > 0,
      addToCart,
      updateLine,
      removeLine,
      drawerOpen,
      openDrawer,
      closeDrawer,
    }),
    [cart, status, error, pendingOperations, addToCart, updateLine, removeLine, drawerOpen, openDrawer, closeDrawer],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart doit être utilisé dans CartProvider');
  }
  return context;
}