import { useEffect } from 'react';

export const SITE_NAME = 'Emerelys';
export const DEFAULT_TITLE = 'Emerelys — Bijoux faits main en perles et nacre';
export const DEFAULT_DESCRIPTION =
  'Des bijoux faits main, uniques et sensibles, façonnés avec de véritables perles de culture et de la nacre.';

type PageMeta = { title: string; description?: string; noindex?: boolean };

/** Titres et descriptions des pages fixes. Les pages produit et collection fixent les leurs. */
export const ROUTE_META: Record<string, PageMeta> = {
  '/': { title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION },
  '/boutique': { title: 'La boutique — bijoux faits main | Emerelys', description: 'Colliers, boucles d’oreilles et créations uniques en perles et nacre, faits main par Emerelys.' },
  '/collections': { title: 'Les collections | Emerelys', description: 'Découvrez les collections de bijoux faits main Emerelys.' },
  '/panier': { title: 'Mon panier | Emerelys', noindex: true },
  '/atelier': { title: 'L’atelier — mon univers | Emerelys', description: 'L’histoire de l’atelier Emerelys et la fabrication à la main de chaque bijou.' },
  '/compte': { title: 'Mon compte | Emerelys', noindex: true },
  '/favoris': { title: 'Mes favoris | Emerelys', noindex: true },
  '/notifications': { title: 'Notifications | Emerelys', noindex: true },
  '/admin/notifications': { title: 'Administration | Emerelys', noindex: true },
  '/admin/galerie': { title: 'Gérer la galerie | Emerelys', noindex: true },
  '/admin/diagnostic': { title: 'Diagnostic | Emerelys', noindex: true },
  '/informations': { title: 'Informations pratiques | Emerelys', description: 'Livraison, retours, entretien de vos bijoux et contact.' },
  '/sur-mesure': { title: 'Bijoux sur mesure, sur devis | Emerelys', description: 'Un bijou pensé pour vous : demandez votre création sur mesure en perles et nacre, sur devis.' },
  '/galerie': { title: 'La galerie de mes créations | Emerelys', description: 'Les bijoux Emerelys en photos : créoles, colliers et perles, portés et dans la lumière de l’atelier.' },
  '/mentions-legales': { title: 'Mentions légales | Emerelys' },
  '/cgv': { title: 'Conditions générales de vente | Emerelys' },
  '/confidentialite': { title: 'Politique de confidentialité | Emerelys' },
  '/livraison-retours': { title: 'Livraison et retours | Emerelys' },
  '/retractation': { title: 'Droit de rétractation | Emerelys' },
};

export const NOT_FOUND_META: PageMeta = { title: 'Page introuvable | Emerelys', noindex: true };

function setMetaTag(selector: string, attr: 'name' | 'property', key: string, content: string): void {
  let tag = document.head.querySelector<HTMLMetaElement>(selector);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export function applyPageMeta({ title, description, noindex }: PageMeta): void {
  const desc = description ?? DEFAULT_DESCRIPTION;
  document.title = title;
  setMetaTag('meta[name="description"]', 'name', 'description', desc);
  setMetaTag('meta[property="og:title"]', 'property', 'og:title', title);
  setMetaTag('meta[property="og:description"]', 'property', 'og:description', desc);
  setMetaTag('meta[name="robots"]', 'name', 'robots', noindex ? 'noindex' : 'index, follow');
}

/** Pour les pages dont le titre dépend des données (produit, collection). */
export function usePageMeta(meta: PageMeta | null): void {
  const title = meta?.title;
  const description = meta?.description;
  useEffect(() => {
    if (title) applyPageMeta({ title, description });
  }, [title, description]);
}

/** Coupe un texte pour une meta description (environ 155 caractères). */
export function shortDescription(text: string | null | undefined, max = 155): string | undefined {
  if (!text) return undefined;
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}
