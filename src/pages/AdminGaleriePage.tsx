import { FormEvent, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ImagePlus, Loader2, Lock, Trash2 } from 'lucide-react';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/supabaseConfig';
import { FormatPhoto, PhotoAjoutee, urlPhoto } from '@/lib/galerie';

const FORMATS: { valeur: FormatPhoto; nom: string }[] = [
  { valeur: 'haute', nom: 'Haute' },
  { valeur: 'carre', nom: 'Carrée' },
  { valeur: 'arche', nom: 'Arche' },
  { valeur: 'coin', nom: 'Coin arrondi' },
];
const COTE_MAX = 1600;

/** Le mot de passe est vérifié par la fonction serveur, jamais dans le site. */
async function appeler<T>(action: string, motDePasse: string, corps: FormData | object = {}): Promise<T> {
  const formulaire = corps instanceof FormData;
  const reponse = await fetch(`${SUPABASE_URL}/functions/v1/galerie-admin?action=${action}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'X-Admin-Password': motDePasse,
      ...(formulaire ? {} : { 'Content-Type': 'application/json' }),
    },
    body: formulaire ? corps : JSON.stringify(corps),
  });
  const donnees = await reponse.json().catch(() => ({}));
  if (!reponse.ok) throw new Error(donnees.error || `Erreur ${reponse.status}`);
  return donnees as T;
}

/** Réduit la photo et la convertit en JPEG. Les infos cachées (lieu, date…) ne sont pas conservées. */
async function alleger(fichier: File): Promise<Blob> {
  const adresse = URL.createObjectURL(fichier);
  try {
    const image = new Image();
    image.src = adresse;
    await image.decode();
    const echelle = Math.min(1, COTE_MAX / Math.max(image.naturalWidth, image.naturalHeight));
    const toile = document.createElement('canvas');
    toile.width = Math.round(image.naturalWidth * echelle);
    toile.height = Math.round(image.naturalHeight * echelle);
    toile.getContext('2d')?.drawImage(image, 0, 0, toile.width, toile.height);
    const resultat = await new Promise<Blob | null>((fini) => toile.toBlob(fini, 'image/jpeg', 0.84));
    if (!resultat) throw new Error('conversion');
    return resultat;
  } catch {
    throw new Error(`« ${fichier.name} » n’a pas pu être lue. Essaie depuis ton iPhone, ou avec une photo JPG.`);
  } finally {
    URL.revokeObjectURL(adresse);
  }
}

const messageErreur = (cause: unknown): string => (cause instanceof Error ? cause.message : 'Une erreur est survenue.');

export default function AdminGaleriePage() {
  const [motDePasse, setMotDePasse] = useState('');
  const [photos, setPhotos] = useState<PhotoAjoutee[] | null>(null);
  const [occupe, setOccupe] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const selecteur = useRef<HTMLInputElement>(null);

  const ouvrir = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (!motDePasse || occupe) return;
    setOccupe('ouverture');
    setErreur(null);
    try {
      setPhotos((await appeler<{ photos: PhotoAjoutee[] }>('liste', motDePasse)).photos);
    } catch (cause) {
      setErreur(messageErreur(cause));
    } finally {
      setOccupe(null);
    }
  };

  const ajouter = async (fichiers: File[]): Promise<void> => {
    setErreur(null);
    setMessage(null);
    let reussies = 0;
    const problemes: string[] = [];
    for (const [index, fichier] of fichiers.entries()) {
      setOccupe(`Envoi de la photo ${index + 1} sur ${fichiers.length}…`);
      try {
        const formulaire = new FormData();
        formulaire.append('photo', await alleger(fichier), 'photo.jpg');
        formulaire.append('format', 'haute');
        const { photo } = await appeler<{ photo: PhotoAjoutee }>('ajouter', motDePasse, formulaire);
        setPhotos((actuelles) => [photo, ...(actuelles ?? [])]);
        reussies += 1;
      } catch (cause) {
        problemes.push(messageErreur(cause));
      }
    }
    setOccupe(null);
    if (reussies) setMessage(reussies > 1 ? `${reussies} photos sont en ligne dans la galerie.` : 'La photo est en ligne dans la galerie.');
    if (problemes.length) setErreur(problemes.join(' '));
  };

  const modifier = async (photo: PhotoAjoutee, changement: Partial<PhotoAjoutee>): Promise<void> => {
    const nouvelle = { ...photo, ...changement };
    setErreur(null);
    setPhotos((actuelles) => actuelles?.map((autre) => (autre.id === photo.id ? nouvelle : autre)) ?? null);
    try {
      await appeler('modifier', motDePasse, { id: photo.id, format: nouvelle.format, description: nouvelle.description });
    } catch (cause) {
      setPhotos((actuelles) => actuelles?.map((autre) => (autre.id === photo.id ? photo : autre)) ?? null);
      setErreur(messageErreur(cause));
    }
  };

  const supprimer = async (photo: PhotoAjoutee): Promise<void> => {
    if (!window.confirm('Supprimer cette photo de la galerie ? Elle sera effacée définitivement du site.')) return;
    setErreur(null);
    try {
      await appeler('supprimer', motDePasse, { id: photo.id });
      setPhotos((actuelles) => actuelles?.filter((autre) => autre.id !== photo.id) ?? null);
    } catch (cause) {
      setErreur(messageErreur(cause));
    }
  };

  if (!photos) {
    return (
      <div className="shop-page admin-notifications-page">
        <section className="shop-hero">
          <span className="eyebrow">Administration</span>
          <h1>Ma <em>galerie</em></h1>
          <p>Saisis le mot de passe de l’atelier pour ajouter ou retirer des photos.</p>
        </section>
        <form className="admin-login" onSubmit={ouvrir}>
          <Lock size={17} strokeWidth={1.5} />
          <input type="password" placeholder="Mot de passe" autoComplete="current-password" value={motDePasse} onChange={(event) => setMotDePasse(event.target.value)} />
          <button className="button button-light" type="submit" disabled={Boolean(occupe)}>{occupe && <Loader2 size={15} className="spinner" />} Ouvrir</button>
          {erreur && <p className="shop-error">{erreur}</p>}
        </form>
      </div>
    );
  }

  return (
    <div className="shop-page admin-notifications-page">
      <section className="shop-hero">
        <span className="eyebrow">Administration</span>
        <h1>Ma <em>galerie</em></h1>
        <p>Les photos ajoutées ici apparaissent tout de suite sur le site, en haut de la galerie.</p>
      </section>

      <button className="galerie-ajout" type="button" disabled={Boolean(occupe)} onClick={() => selecteur.current?.click()}>
        {occupe ? <Loader2 size={24} className="spinner" /> : <ImagePlus size={26} strokeWidth={1.3} />}
        <strong>{occupe ?? 'Ajouter des photos'}</strong>
        <span>Tu peux en choisir plusieurs d’un coup</span>
      </button>
      <input
        ref={selecteur}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(event) => {
          const fichiers = Array.from(event.target.files ?? []);
          event.target.value = '';
          if (fichiers.length) void ajouter(fichiers);
        }}
      />
      {message && <p className="admin-test-result" role="status">{message}</p>}
      {erreur && <p className="shop-error" role="alert">{erreur}</p>}

      {photos.length === 0 && <p className="shop-loading">Aucune photo ajoutée pour l’instant.</p>}
      <div className="galerie-gestion">
        {photos.map((photo) => (
          <article key={photo.id}>
            <div className={`galerie-photo est-${photo.format}`}><img src={urlPhoto(photo.chemin)} alt={photo.description || 'Photo de la galerie'} loading="lazy" /></div>
            <label>Forme
              <select value={photo.format} onChange={(event) => void modifier(photo, { format: event.target.value as FormatPhoto })}>
                {FORMATS.map((format) => <option key={format.valeur} value={format.valeur}>{format.nom}</option>)}
              </select>
            </label>
            <label>Description
              <input
                type="text"
                maxLength={200}
                placeholder="Ex. : créoles en nacre portées"
                defaultValue={photo.description}
                onBlur={(event) => { if (event.target.value.trim() !== photo.description) void modifier(photo, { description: event.target.value.trim() }); }}
              />
            </label>
            <button type="button" className="galerie-supprimer" onClick={() => void supprimer(photo)}><Trash2 size={14} /> Supprimer</button>
          </article>
        ))}
      </div>

      <section className="shop-collection-links">
        <Link to="/galerie" className="button button-light">Voir la galerie <ArrowRight size={15} /></Link>
      </section>
    </div>
  );
}
