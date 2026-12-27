import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { HeroVideo } from '@/components/HeroVideo';
import { ouvrirAvecCode } from '@/lib/ouverture';

/** Page « Coming soon », affichée à la place du site avant l'ouverture. */
export default function AttentePage({ onOuverture }: { onOuverture: () => void }) {
  const [codeVisible, setCodeVisible] = useState(false);
  const [code, setCode] = useState('');
  const [erreur, setErreur] = useState(false);

  // Entrée discrète pour l'atelier : cinq touches rapides sur le logo.
  const touches = useRef<number[]>([]);
  const toucherLogo = (): void => {
    const maintenant = Date.now();
    touches.current = [...touches.current.filter((moment) => maintenant - moment < 3000), maintenant];
    if (touches.current.length >= 5) setCodeVisible(true);
  };

  useEffect(() => {
    document.body.classList.add('en-attente');
    // Lien privé : emerelys.fr/?acces=code
    const adresse = new URL(window.location.href);
    const acces = adresse.searchParams.get('acces');
    if (acces) {
      adresse.searchParams.delete('acces');
      window.history.replaceState(null, '', adresse);
      void ouvrirAvecCode(acces).then((valide) => { if (valide) onOuverture(); });
    }
    return () => document.body.classList.remove('en-attente');
  }, [onOuverture]);

  const valider = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (await ouvrirAvecCode(code)) onOuverture();
    else setErreur(true);
  };

  return (
    <main className="attente">
      <section className="attente-texte">
        <img className="attente-logo" src="/logo-emerelys-lotus.svg" alt="Emerelys" onClick={toucherLogo} />
        <div className="attente-message">
          <span className="eyebrow">Bijoux faits main</span>
          <h1 lang="en">Coming <em>soon</em></h1>
          <p>La boutique ouvre très bientôt. En attendant, je termine les dernières créations, une perle après l’autre.</p>
          <button className="button button-light" type="button" onClick={() => window.dispatchEvent(new Event('emerelys:avertir'))}>
            Être avertie de l’ouverture <Bell size={15} />
          </button>
        </div>
        <footer>
          <Link to="/mentions-legales">Mentions légales</Link>
          <Link to="/confidentialite">Confidentialité</Link>
          {codeVisible && (
            <form onSubmit={valider}>
              <input aria-label="Code d’accès" placeholder="Code" autoFocus autoCapitalize="none" autoCorrect="off" value={code} onChange={(event) => { setCode(event.target.value); setErreur(false); }} />
              <button type="submit">Entrer</button>
              {erreur && <span role="alert">Ce code n’est pas le bon.</span>}
            </form>
          )}
        </footer>
      </section>
      <div className="attente-image"><HeroVideo label="Créoles dorées à longues chaînettes et perles, façonnées à la main" /></div>
    </main>
  );
}
