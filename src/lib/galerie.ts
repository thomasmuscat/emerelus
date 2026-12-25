export type FormatPhoto = 'haute' | 'carre' | 'arche' | 'coin';
export type PhotoGalerie = { src: string; alt: string; format: FormatPhoto; cadrage?: string };

/**
 * Photos de la page « Galerie », dans l'ordre d'affichage.
 * Pour en ajouter une : déposer l'image (.webp ou .jpg) dans `public/`, puis ajouter une ligne ici.
 */
export const GALERIE: PhotoGalerie[] = [
  { src: '/galerie-mains-regard.webp', alt: 'Main parée de créoles à longues chaînettes dorées et argentées, avec perles baroques', format: 'haute' },
  { src: '/IMG_5670.webp', alt: 'Créoles dorées avec pastilles et perles suspendues', format: 'carre' },
  { src: '/story-portee.webp', alt: 'Boucle d’oreille portée : créole dorée, disque de nacre et perles', format: 'arche', cadrage: '40% 60%' },
  { src: '/sur-mesure-perles.webp', alt: 'Boîtes de perles de culture blanches, roses et pêche', format: 'carre', cadrage: '50% 78%' },
  { src: '/hero-creoles-perles-1280.webp', alt: 'Créoles dorées reliées par des chaînettes, avec perles et pierres vert pâle', format: 'arche' },
  { src: '/collier-ceremonie.webp', alt: 'Collier ras-de-cou en perles d’eau douce avec drapés de chaînes dorées, porté', format: 'haute' },
  { src: '/IMG_5693.webp', alt: 'Boucles d’oreilles en perles d’eau douce, dans la lumière', format: 'carre' },
  { src: '/boucles-singulieres.webp', alt: 'Créoles à chaînettes et perles portées, cheveux longs', format: 'coin' },
  { src: '/IMG_6115.webp', alt: 'Boucles d’oreilles dorées à longues chaînettes et perles', format: 'carre' },
  { src: '/atelier-mains-bijoux.webp', alt: 'Mains parées de créoles à chaînettes, perles baroques et pierres fines', format: 'haute' },
  { src: '/hero-boucles-nacre-1280.webp', alt: 'Créoles dorées avec médaillons de nacre, chaînettes et améthystes', format: 'arche' },
  { src: '/IMG_5653.webp', alt: 'Créoles dorées avec longues perles nacrées', format: 'carre' },
];
