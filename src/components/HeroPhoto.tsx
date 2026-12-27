/** Photo fixe du haut de page. Pour remettre la vidéo : utiliser HeroVideo à la place. */
export function HeroPhoto({ label }: { label: string }) {
  return <img className="hero-video" src="/hero-creoles-chainettes.webp" alt={label} width={1080} height={1200} />;
}
