import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { scheduleFavoriteAlertsSync, syncFavoriteAlerts } from '@/lib/favoriteAlerts';

const FAVORITES_STORAGE_KEY = 'emerelys_favorites';
// Ancien nom (faute de frappe) : relu une fois pour ne pas perdre les favoris déjà enregistrés.
const LEGACY_FAVORITES_STORAGE_KEY = 'emeryls_favorites';

type FavoritesContextValue = {
  favorites: string[];
  isFavorite: (handle: string) => boolean;
  toggleFavorite: (handle: string) => void;
};

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem(FAVORITES_STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_FAVORITES_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    window.localStorage.removeItem(LEGACY_FAVORITES_STORAGE_KEY);
    // Alertes « sortie du bijou » : le serveur connaît les favoris des appareils abonnés.
    scheduleFavoriteAlertsSync(favorites);
  }, [favorites]);

  // Au démarrage, OneSignal met quelques secondes à se charger : on resynchronise une fois prêt.
  useEffect(() => {
    const timer = window.setTimeout(() => { syncFavoriteAlerts().catch(() => undefined); }, 6000);
    return () => window.clearTimeout(timer);
  }, []);

  const isFavorite = useCallback((handle: string) => favorites.includes(handle), [favorites]);

  const toggleFavorite = useCallback((handle: string) => {
    setFavorites((current) => current.includes(handle)
      ? current.filter((candidate) => candidate !== handle)
      : [...current, handle]);
  }, []);

  const value = useMemo(
    () => ({ favorites, isFavorite, toggleFavorite }),
    [favorites, isFavorite, toggleFavorite],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites doit être utilisé dans FavoritesProvider');
  }
  return context;
}
