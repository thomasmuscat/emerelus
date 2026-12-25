import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/supabaseConfig';

export type FormatPhoto = 'haute' | 'carre' | 'arche' | 'coin';
export type PhotoGalerie = { src: string; alt: string; format: FormatPhoto; cadrage?: string };

/**
 * Photos de départ de la page « Galerie », affichées après celles ajoutées depuis /admin/galerie.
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

export type PhotoAjoutee = { id: string; chemin: string; description: string; format: FormatPhoto; created_at: string };

export const urlPhoto = (chemin: string): string => `${SUPABASE_URL}/storage/v1/object/public/galerie/${chemin}`;

/** Photos ajoutées depuis l'espace réservé, la plus récente d'abord. Liste vide si le serveur ne répond pas. */
export async function chargerPhotosAjoutees(): Promise<PhotoGalerie[]> {
  const arret = new AbortController();
  const minuteur = window.setTimeout(() => arret.abort(), 4000);
  try {
    const reponse = await fetch(`${SUPABASE_URL}/rest/v1/galerie_photos?select=chemin,description,format&order=created_at.desc`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      signal: arret.signal,
    });
    if (!reponse.ok) return [];
    const lignes = (await reponse.json()) as PhotoAjoutee[];
    return lignes.map((ligne) => ({ src: urlPhoto(ligne.chemin), alt: ligne.description || 'Bijou Emerelys', format: ligne.format }));
  } catch {
    return [];
  } finally {
    window.clearTimeout(minuteur);
  }
}
