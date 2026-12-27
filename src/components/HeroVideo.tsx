import { useEffect, useRef } from 'react';

const POSTER = '/hero-creoles-chainettes.webp';

/** Vidéo du haut de page : muette, en boucle. Reste sur l'image fixe si l'appareil demande moins d'animations. */
export function HeroVideo({ label }: { label: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // React ne pose pas l'attribut « muted » : sans lui, iOS peut refuser la lecture automatique.
    video.muted = true;
    video.defaultMuted = true;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      if (reduced.matches) {
        video.pause();
        return;
      }
      if (!video.getAttribute('src')) {
        const small = window.matchMedia('(max-width: 820px)').matches;
        video.src = small ? '/hero-creoles-chainettes-mobile.mp4' : '/hero-creoles-chainettes.mp4';
      }
      // En mode économie d'énergie, la lecture peut être refusée : l'image fixe reste affichée.
      video.play().catch(() => {});
    };
    update();
    reduced.addEventListener('change', update);
    return () => reduced.removeEventListener('change', update);
  }, []);

  return (
    <video ref={ref} className="hero-video" poster={POSTER} role="img" aria-label={label} muted loop playsInline preload="auto" disablePictureInPicture />
  );
}
