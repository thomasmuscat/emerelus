import { Link } from 'react-router-dom';
import { ArrowRight, Check, Leaf, Mail, Sparkles } from 'lucide-react';
import { CONTACT_EMAIL } from '@/lib/links';

const timeline = [
  {
    year: 'Le premier geste',
    title: 'Une passion née des mains',
    text: 'Tout a commencé par une curiosité : assembler, tordre, essayer. Très vite, la création de bijoux est devenue un besoin — celui de donner forme à des idées que l’on porte ensuite contre soi.',
  },
  {
    year: 'Le choix de la matière',
    title: 'La rencontre avec les perles de culture',
    text: 'J’ai choisi de travailler uniquement avec de véritables perles de culture. Chacune est choisie une à une pour sa lumière, sa forme et sa personnalité : aucune ne ressemble à une autre, et c’est exactement ce que j’aime.',
  },
  {
    year: "L'atelier",
    title: 'Des pièces uniques, à petit rythme',
    text: 'Aujourd’hui, chaque création naît dans mon atelier, en série très limitée ou en exemplaire unique. Je prends le temps nécessaire : celui de choisir les matières, d’assembler avec soin et de laisser chaque pièce trouver son histoire.',
  },
  {
    year: "Aujourd'hui",
    title: 'Des bijoux pensés pour être gardés',
    text: 'Mes créations sont imaginées pour accompagner les jours précieux comme les moments simples — et, un jour, être transmises. C’est cette idée d’héritage qui guide chacun de mes gestes.',
  },
];

const steps = [
  { icon: Sparkles, title: 'Le choix des perles', text: 'Je sélectionne chaque perle de culture pour son éclat et sa forme singulière.' },
  { icon: Leaf, title: 'La création', text: 'Chaque pièce est assemblée à la main, sans presse ni machine, dans mon atelier.' },
  { icon: Check, title: 'Les finitions', text: 'Fermoirs, doublures, emballage : tout est vérifié avant que la pièce ne vous soit envoyée.' },
];

export default function AboutPage() {
  return (
    <div className="about-page">
      <section className="about-hero">
        <div className="about-hero-copy">
          <span className="eyebrow">L’atelier</span>
          <h1>Des bijoux nés<br /><em>de mes mains</em></h1>
          <p>Bienvenue dans mon univers : un atelier à taille humaine, où chaque création prend le temps qu’il lui faut.</p>
        </div>
        <div className="about-hero-art">
          <img src="https://imgur.com/lMilmcF.jpeg" alt="L’atelier de création de bijoux" />
        </div>
      </section>

      <section className="about-intro section-pad">
        <span className="eyebrow">Mon parcours</span>
        <h2>De la première perle<br /><em>aux pièces d’aujourd’hui</em></h2>
        <div className="about-timeline">
          {timeline.map((chapter, index) => (
            <div className="about-chapter" key={chapter.year}>
              <div className="about-chapter-marker"><span>{String(index + 1).padStart(2, '0')}</span></div>
              <div className="about-chapter-body">
                <span className="about-chapter-year">{chapter.year}</span>
                <h3>{chapter.title}</h3>
                <p>{chapter.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="about-evolution">
        <div className="about-evolution-copy">
          <span className="eyebrow light-eyebrow">L’évolution de mes créations</span>
          <h2>Des premières esquisses<br /><em>au style d’aujourd’hui</em></h2>
          <p>Mes premières créations étaient simples, presque minimalistes : quelques perles, un fil, beaucoup d’apprentissage. Petit à petit, mes gestes se sont affinés et mes pièces ont gagné en caractère.</p>
          <p>Aujourd’hui, mon style se reconnaît à l’assemblage de perles de culture avec des montures délicates, des textures naturelles et des détails dorés. Chaque collection prolonge la précédente, comme un carnet qui s’écrit page après page.</p>
          <Link className="button button-light" to="/boutique">Découvrir les créations <ArrowRight size={15} /></Link>
        </div>
        <div className="about-evolution-gallery">
          <img src="/IMG_5653.webp" loading="lazy" decoding="async" alt="Collier en perles de culture fait main" />
          <img src="/IMG_5670.webp" loading="lazy" decoding="async" alt="Bague faite main de l’atelier" />
          <img src="/IMG_5668.webp" loading="lazy" decoding="async" alt="Créoles artisanales de l’atelier" />
          <img src="/IMG_5693.webp" loading="lazy" decoding="async" alt="Détail d’une création en perles" />
        </div>
      </section>

      <section className="about-steps">
        <div className="section-heading centered-heading">
          <span className="eyebrow">Derrière chaque pièce</span>
          <h2>Trois gestes,<br /><em>une même exigence</em></h2>
        </div>
        <div className="about-steps-grid">
          {steps.map((step) => (
            <div className="about-step" key={step.title}>
              <step.icon size={20} strokeWidth={1.5} />
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="about-atelier">
        <div className="about-atelier-photos">
          <img src="/IMG_6115.webp" loading="lazy" decoding="async" alt="Création en perles de culture de l’atelier" />
          <img src="/atelier-mains-bijoux.webp" loading="lazy" decoding="async" alt="Mains parées de créoles Emerelys : chaînettes dorées et argentées, perles baroques et pierres fines" />
        </div>
        <div className="about-atelier-copy">
          <span className="eyebrow light-eyebrow">Le quotidien</span>
          <h2>Petit atelier,<br /><em>grandes attentions</em></h2>
          <p>Mon atelier, c’est une table près de la fenêtre, des boîtes de perles que j’ouvre avec plaisir, et de la lumière dès que le soleil le permet. C’est là que je réponds aussi à vos messages, prépare vos commandes et noue chaque emballage cadeau.</p>
          <p>Vous pouvez m’écrire à tout moment pour une question, un conseil ou une demande particulière : je réponds personnellement à chaque message.</p>
          <a className="button button-light" href={`mailto:${CONTACT_EMAIL}`}><Mail size={15} /> M’écrire</a>
        </div>
      </section>
    </div>
  );
}