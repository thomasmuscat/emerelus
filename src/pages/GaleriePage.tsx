import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { GALERIE } from '@/lib/galerie';

export default function GaleriePage() {
  const [ouverte, setOuverte] = useState<number | null>(null);
  const fenetre = useRef<HTMLDialogElement>(null);
  const total = GALERIE.length;
  const decaler = (pas: number): void => setOuverte((index) => (index === null ? null : (index + pas + total) % total));

  useEffect(() => {
    const dialogue = fenetre.current;
    if (!dialogue) return;
    if (ouverte !== null && !dialogue.open) dialogue.showModal();
    if (ouverte === null && dialogue.open) dialogue.close();
    document.body.style.overflow = ouverte !== null ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [ouverte]);

  return (
    <div className="shop-page galerie-page">
      <section className="shop-hero">
        <span className="eyebrow">La galerie</span>
        <h1>Mes créations <em>en images</em></h1>
        <p>Portés ou posés dans la lumière de l’atelier : les bijoux Emerelys tels que je les aime.</p>
      </section>

      <div className="galerie-grille">
        {GALERIE.map((photo, index) => (
          <button className={`galerie-photo est-${photo.format}`} type="button" key={photo.src} onClick={() => setOuverte(index)} aria-label={`Agrandir : ${photo.alt}`}>
            <img src={photo.src} alt={photo.alt} style={{ objectPosition: photo.cadrage }} loading={index < 3 ? 'eager' : 'lazy'} decoding="async" />
          </button>
        ))}
      </div>

      <section className="shop-collection-links">
        <Link to="/boutique" className="button button-light">Découvrir la boutique <ArrowRight size={15} /></Link>
      </section>

      <dialog
        className="galerie-fenetre"
        ref={fenetre}
        aria-label="Photo agrandie"
        onClose={() => setOuverte(null)}
        onClick={(event) => { if (event.target === event.currentTarget) setOuverte(null); }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') decaler(1);
          if (event.key === 'ArrowLeft') decaler(-1);
        }}
      >
        {ouverte !== null && (
          <>
            <img src={GALERIE[ouverte].src} alt={GALERIE[ouverte].alt} />
            <button className="galerie-bouton est-fermer" type="button" aria-label="Fermer" onClick={() => setOuverte(null)}><X size={20} /></button>
            <button className="galerie-bouton est-avant" type="button" aria-label="Photo précédente" onClick={() => decaler(-1)}><ArrowLeft size={19} /></button>
            <button className="galerie-bouton est-apres" type="button" aria-label="Photo suivante" onClick={() => decaler(1)}><ArrowRight size={19} /></button>
          </>
        )}
      </dialog>
    </div>
  );
}
