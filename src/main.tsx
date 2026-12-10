import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import { CartProvider } from '@/context/CartContext.tsx';
import { FavoritesProvider } from '@/context/FavoritesContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <CartProvider>
        <FavoritesProvider>
          <App />
        </FavoritesProvider>
      </CartProvider>
    </BrowserRouter>
  </StrictMode>
);


// L'enregistrement du service worker est fait par OneSignal (voir index.html).
// Ne pas l'enregistrer une deuxième fois ici.