import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import { CartProvider } from '@/context/CartContext.tsx';
import { FavoritesProvider } from '@/context/FavoritesContext.tsx';
// Polices hébergées avec le site (aucune connexion à Google Fonts)
import '@fontsource/cormorant-garamond/latin-400.css';
import '@fontsource/cormorant-garamond/latin-400-italic.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/playfair-display/latin-400.css';
import '@fontsource/playfair-display/latin-500.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-600.css';
import './index.css';
import './atelier-collage.css'; // section « Des bijoux nés de mes mains »
import './cadres-collections.css'; // arches des collections (accueil et page collections)
import './cartes-articles.css'; // couleur des cadres et étiquettes des articles
import './parcours-perle.css'; // chemin illustré « De la perle à l'écrin »
import './galerie.css'; // page galerie et son bloc sur l'accueil
import './attente.css'; // page « Coming soon » avant l'ouverture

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