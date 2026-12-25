type Etape = { titre: string; texte: string; image?: string; cadrage?: string; alt?: string; dessin?: 'commande' | 'ecrin' };

const ETAPES: Etape[] = [
  { titre: 'La recherche', texte: 'Je choisis chaque perle une à une, pour sa forme et sa lumière.', image: '/parcours-perles.webp', cadrage: '50% 50%', alt: 'Rangs de perles de culture roses et blanches, de formes variées' },
  { titre: 'L’assemblage', texte: 'Fil enroulé, chaînes ajustées : tout se fait à la main.', image: '/savoir-faire-faconnage.webp', cadrage: '78% 50%', alt: 'Améthyste enroulée de fil doré et médaillon de nacre' },
  { titre: 'Le drop', texte: 'Les nouvelles pièces sortent en petite série, à une date annoncée.', image: '/collage-chainettes.webp', cadrage: '50% 50%', alt: 'Boucles d’oreilles dorées à longues chaînettes et perles' },
  { titre: 'Votre commande', texte: 'Vous trouvez votre coup de cœur, et son voyage vers vous commence.', dessin: 'commande' },
  { titre: 'L’écrin', texte: 'Je l’emballe avec soin, prêt à offrir : l’emballage cadeau est offert.', dessin: 'ecrin' },
  { titre: 'Entre vos mains', texte: 'Vous ouvrez l’écrin, et son histoire devient la vôtre.', image: '/story-portee.webp', cadrage: '40% 62%', alt: 'Boucle d’oreille portée : créole dorée, disque de nacre et perles' },
];

/* Lotus du logo, dessiné au trait. */
const Lotus = ({ x, y, k }: { x: number; y: number; k: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M0 0C-6-7-6-16 0-23C6-16 6-7 0 0Z" />
    <path d="M0 0C-10-3-15-10-14-19C-9-18-6-15-4.5-12M0 0C10-3 15-10 14-19C9-18 6-15 4.5-12" />
    <path d="M0 0C-11 1-20-4-24-12C-20-13-17-12.5-14-11M0 0C11 1 20-4 24-12C20-13 17-12.5 14-11" />
  </g>
);

function Dessin({ type }: { type: 'commande' | 'ecrin' }) {
  return (
    <svg className={`parcours-dessin est-${type}`} viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {type === 'commande' ? (
        <>
          <path d="M37 46H83L87 90H33Z" />
          <path d="M48 54V40C48 24 72 24 72 40V54" />
          <Lotus x={60} y={78} k={0.72} />
        </>
      ) : (
        <>
          <path d="M34 58H86V90H34ZM30 47H90V58H30Z" />
          <path d="M60 47C52 47 43 43 45 36C47 30 57 34 60 47C63 34 73 30 75 36C77 43 68 47 60 47Z" />
          <path d="M60 47V58" />
          <Lotus x={60} y={82} k={0.68} />
        </>
      )}
    </svg>
  );
}

/* Chemin illustré « De la perle à l'écrin » : horizontal sur ordinateur, vertical sur téléphone. */
export default function ParcoursPerle() {
  return (
    <div className="parcours">
      <svg className="parcours-fil est-large" viewBox="0 0 600 240" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 150C15 150 20 74 50 74C100 74 100 166 150 166S200 74 250 74S300 166 350 166S400 74 450 74S500 166 550 166C580 166 585 96 600 84" />
      </svg>
      <svg className="parcours-fil est-haut" viewBox="0 0 100 600" preserveAspectRatio="none" aria-hidden="true">
        <path d="M50 0C50 22 19 16 19 50C19 100 81 100 81 150S19 200 19 250S81 300 81 350S19 400 19 450S81 500 81 550C81 580 56 580 50 600" />
      </svg>
      <ol className="parcours-etapes">
        {ETAPES.map((etape, index) => (
          <li className="parcours-etape" key={etape.titre}>
            <div className="parcours-rond">
              {etape.image
                ? <img src={etape.image} alt={etape.alt} style={{ objectPosition: etape.cadrage }} loading="lazy" decoding="async" />
                : etape.dessin && <Dessin type={etape.dessin} />}
            </div>
            <div className="parcours-texte">
              <span className="parcours-numero">{String(index + 1).padStart(2, '0')}</span>
              <h3>{etape.titre}</h3>
              <p>{etape.texte}</p>
            </div>
          </li>
        ))}
      </ol>
      <img className="parcours-lotus" src="/lotus-aquarelle.webp" alt="" aria-hidden="true" loading="lazy" />
    </div>
  );
}
