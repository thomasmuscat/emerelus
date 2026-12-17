import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Mail, MessageCircle } from 'lucide-react';
import { Fill, sellerEmail } from '@/components/LegalParts';
import { WHATSAPP_NUMBER } from '@/lib/links';
import { SUR_MESURE } from '@/lib/surMesure';

const JEWELS = ['Collier', 'Boucles d’oreilles', 'Bracelet', 'Parure complète', 'Autre'];
const OCCASIONS = ['Mariage', 'Fiançailles', 'Témoins / demoiselles d’honneur', 'Baptême, communion', 'Anniversaire', 'Cadeau', 'Autre'];

const STEPS = [
  { title: 'Vous me racontez', text: 'Avec le formulaire ci-dessous : l’occasion, la date, le bijou imaginé. Vos photos d’inspiration (tenue, couleurs, thème) sont les bienvenues.' },
  { title: 'On en parle', text: 'Je vous réponds par WhatsApp ou par e-mail pour affiner l’idée : perles, longueur, finitions. Je vous montre une esquisse.' },
  { title: 'Votre devis', text: 'Vous recevez un devis détaillé : prix, matières et délai de réalisation. Rien n’est engagé tant que vous ne l’avez pas accepté.' },
  { title: 'Je crée votre bijou', text: 'Je le façonne à la main dans mon atelier, puis il vous est envoyé dans son écrin, prêt à être porté le jour J.' },
];

const OCCASION_CARDS = [
  { title: 'Mariage & fiançailles', text: 'Parure de la mariée, bijoux assortis à la robe ou au thème.' },
  { title: 'Témoins & demoiselles d’honneur', text: 'Une série de bijoux coordonnés, à offrir.' },
  { title: 'Cérémonies', text: 'Baptême, communion, anniversaire ou fête de famille.' },
  { title: 'Un cadeau unique', text: 'Une pierre de naissance, une couleur préférée, une initiale.' },
];

type Channel = 'whatsapp' | 'email';

export default function SurMesurePage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [jewels, setJewels] = useState<string[]>([]);
  const [occasion, setOccasion] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [budget, setBudget] = useState('');
  const [description, setDescription] = useState('');
  const [sent, setSent] = useState<Channel | null>(null);
  const [error, setError] = useState('');
  const mail = sellerEmail();
  const hasWhatsApp = WHATSAPP_NUMBER.replace(/\D/g, '').length >= 8;

  const toggleJewel = (jewel: string) =>
    setJewels((current) => (current.includes(jewel) ? current.filter((item) => item !== jewel) : [...current, jewel]));

  const summary = () => {
    const date = eventDate ? new Date(`${eventDate}T12:00:00`).toLocaleDateString('fr-FR') : '';
    const lines = [
      'Bonjour, voici mon projet de bijou sur mesure :',
      '',
      `• Nom : ${name.trim()}`,
      email.trim() ? `• E-mail : ${email.trim()}` : null,
      phone.trim() ? `• Téléphone : ${phone.trim()}` : null,
      jewels.length > 0 ? `• Bijou souhaité : ${jewels.join(', ')}` : null,
      occasion || date ? `• Occasion : ${[occasion, date ? `le ${date}` : ''].filter(Boolean).join(' ')}` : null,
      budget ? `• Budget indicatif : ${budget}` : null,
      '',
      'Mon projet :',
      description.trim(),
      '',
      'J’ajoute mes photos d’inspiration à ce message.',
    ];
    return lines.filter((line): line is string => line !== null).join('\n');
  };

  const send = (channel: Channel) => (event?: FormEvent) => {
    event?.preventDefault();
    if (!name.trim() || !description.trim() || (!email.trim() && !phone.trim())) {
      setError('Indiquez votre nom, un moyen de vous répondre (e-mail ou téléphone) et quelques mots sur votre projet.');
      return;
    }
    setError('');
    const text = summary();
    if (channel === 'whatsapp') {
      window.open(`https://wa.me/${WHATSAPP_NUMBER.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    } else {
      const subject = `Demande de devis sur mesure${occasion ? ` – ${occasion}` : ''}`;
      window.location.href = `mailto:${mail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    }
    setSent(channel);
  };

  return (
    <div className="custom-page">
      <section className="custom-hero">
        <div className="custom-hero-copy">
          <span className="eyebrow">Créations sur mesure · sur devis</span>
          <h1>Un bijou qui raconte <em>votre histoire</em></h1>
          <p>Vous rêvez d’une parure pour votre mariage, d’un collier assorti à une tenue de cérémonie ou d’un cadeau qui ne ressemble à aucun autre ? Racontez-moi votre projet : je dessine votre bijou, je vous envoie un devis, puis je le façonne à la main dans mon atelier.</p>
          <div className="custom-hero-actions">
            <a className="custom-cta" href="#formulaire">Raconter mon projet</a>
            <a className="custom-hero-link" href="#etapes">Comment ça se passe</a>
          </div>
          <ul className="custom-promises">
            <li>Devis gratuit et sans engagement</li>
            <li>Réponse sous <Fill value={SUR_MESURE.responseDelay} label="délai de réponse" /></li>
            <li>Façonné à la main en France</li>
          </ul>
        </div>
        <div className="custom-hero-art">
          <img className="custom-hero-main" src="/IMG_5693.webp" alt="Boucles d’oreilles dorées à chaînettes et perles d’eau douce, dans la lumière" />
          <img className="custom-hero-detail" src="/sur-mesure-nacre.webp" alt="Détail d’une créole en nacre façonnée à la main" loading="lazy" />
        </div>
      </section>

      <section className="custom-steps-wrap" id="etapes">
        <div className="custom-heading">
          <span className="eyebrow">De l’idée à l’écrin</span>
          <h2>Comment ça <em>se passe</em></h2>
        </div>
        <ol className="custom-steps">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <strong>{step.title}</strong>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="custom-occasions-wrap">
        <h2>Pour quelles <em>occasions</em> ?</h2>
        <div className="custom-occasions">
          {OCCASION_CARDS.map((card) => (
            <div key={card.title}><strong>{card.title}</strong><span>{card.text}</span></div>
          ))}
        </div>
      </section>

      <section className="custom-form-wrap" id="formulaire">
        <div className="custom-form-intro">
          <span className="eyebrow">Votre demande de devis</span>
          <h2>Parlez-moi de <em>votre projet</em></h2>
          <p>Plus vous m’en dites, plus mon devis sera juste. N’hésitez pas à préciser :</p>
          <ul>
            <li>l’occasion et la date de l’événement ;</li>
            <li>la couleur de la tenue, le thème, les fleurs ;</li>
            <li>les perles ou finitions qui vous plaisent ;</li>
            <li>pour qui est le bijou, s’il s’agit d’un cadeau.</li>
          </ul>
          <p className="custom-small">Pour un mariage, contactez-moi idéalement <Fill value={SUR_MESURE.weddingAdvance} label="délai" /> avant la date.</p>
        </div>

        {sent ? (
          <div className="custom-form custom-sent" role="status">
            <Check size={30} strokeWidth={1.4} />
            <h3>Votre message est prêt{name.trim() ? `, ${name.trim().split(' ')[0]}` : ''}</h3>
            <p>
              {sent === 'whatsapp'
                ? 'WhatsApp s’est ouvert avec le résumé de votre projet. Ajoutez-y vos photos d’inspiration avec le trombone, puis envoyez le message.'
                : 'Votre messagerie s’est ouverte avec le résumé de votre projet. Joignez-y vos photos d’inspiration, puis envoyez l’e-mail.'}
            </p>
            <p className="custom-small">Rien ne s’est ouvert ? Écrivez-moi directement à <a href={`mailto:${mail}`}>{mail}</a>.</p>
            <div className="custom-form-actions">
              <button type="button" className="custom-secondary" onClick={() => setSent(null)}>Modifier ma demande</button>
              <Link className="custom-hero-link" to="/boutique">Voir les créations</Link>
            </div>
          </div>
        ) : (
          <form className="custom-form" onSubmit={send(hasWhatsApp ? 'whatsapp' : 'email')} noValidate>
            <div className="custom-row">
              <label>Prénom et nom<input type="text" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required /></label>
              <label>E-mail<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
            </div>
            <label><span>Téléphone <small>(facultatif)</small></span><input type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} /></label>

            <fieldset>
              <legend>Le bijou souhaité</legend>
              <div className="custom-chips">
                {JEWELS.map((jewel) => (
                  <button type="button" key={jewel} aria-pressed={jewels.includes(jewel)} className={jewels.includes(jewel) ? 'is-on' : ''} onClick={() => toggleJewel(jewel)}>{jewel}</button>
                ))}
              </div>
            </fieldset>

            <div className={`custom-row ${SUR_MESURE.budgets.length ? 'custom-row-3' : ''}`}>
              <label>Occasion
                <select value={occasion} onChange={(event) => setOccasion(event.target.value)}>
                  <option value="">Choisir</option>
                  {OCCASIONS.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label>Date de l’événement<input type="date" value={eventDate} onChange={(event) => setEventDate(event.target.value)} /></label>
              {SUR_MESURE.budgets.length > 0 && (
                <label>Budget indicatif
                  <select value={budget} onChange={(event) => setBudget(event.target.value)}>
                    <option value="">Choisir</option>
                    {SUR_MESURE.budgets.map((item) => <option key={item}>{item}</option>)}
                    <option>Je ne sais pas encore</option>
                  </select>
                </label>
              )}
            </div>

            <label>Décrivez le bijou dont vous rêvez
              <textarea rows={6} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Par exemple : je me marie en septembre, robe ivoire, thème champêtre. J’aimerais un ras-de-cou en perles d’eau douce avec une petite goutte, et des boucles assorties." required />
            </label>

            <p className="custom-photos-note">
              <strong>Vos photos d’inspiration</strong> (tenue, thème, couleurs, modèle aimé) : vous pourrez les ajouter directement dans le message WhatsApp ou l’e-mail qui va s’ouvrir.
            </p>

            {error && <p className="custom-error" role="alert">{error}</p>}

            <div className="custom-send">
              {hasWhatsApp && (
                <button type="submit" className="custom-cta custom-primary"><MessageCircle size={17} strokeWidth={1.6} /> Envoyer sur WhatsApp</button>
              )}
              <button type={hasWhatsApp ? 'button' : 'submit'} className={hasWhatsApp ? 'custom-secondary' : 'custom-cta custom-primary'} onClick={hasWhatsApp ? send('email') : undefined}>
                <Mail size={16} strokeWidth={1.6} /> Envoyer par e-mail
              </button>
            </div>
            <p className="custom-small custom-center">
              Gratuit et sans engagement. Vos informations servent uniquement à préparer votre devis (<Link to="/confidentialite">confidentialité</Link>).
            </p>
          </form>
        )}
      </section>

      <section className="custom-faq-wrap">
        <div className="custom-faq">
          <h2>Vos <em>questions</em></h2>
          <details open>
            <summary>Combien coûte un bijou sur mesure ?</summary>
            <p>Le prix dépend des perles, des finitions et du temps de création. Chaque projet reçoit un devis détaillé, gratuit et sans engagement.</p>
          </details>
          <details>
            <summary>Combien de temps faut-il ?</summary>
            <p>Comptez <Fill value={SUR_MESURE.makingDelay} label="délai de réalisation" /> après la validation du devis. Le délai exact est indiqué sur votre devis.</p>
          </details>
          <details>
            <summary>Comment se passe le paiement ?</summary>
            <p><Fill value={SUR_MESURE.payment} label="conditions de paiement (acompte, solde)" /></p>
          </details>
          <details>
            <summary>Puis-je retourner un bijou sur mesure ?</summary>
            <p>Un bijou réalisé selon vos indications ne peut pas faire l’objet d’une rétractation (<Link to="/cgv#article-7">conditions générales de vente</Link>). C’est pourquoi nous validons ensemble l’esquisse et le devis avant que je commence. Il reste bien sûr couvert par les garanties légales.</p>
          </details>
        </div>
        <Link className="custom-hero-link custom-back" to="/boutique">Découvrir les créations <ArrowRight size={14} /></Link>
      </section>
    </div>
  );
}
