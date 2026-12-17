// Photo portée annotée façon esquisse : de petites flèches tracées à la main
// pointent chaque matière, et les mots débordent de la photo.
// Repère : 1300 × 920 (la photo occupe x 395 → 905, y 120 → 800).
// Pour changer un mot, modifie seulement « text » ci-dessous.

const PHOTO = '/story-portee.webp';

type Note = { text: string; x: number; y: number; w: number; size: number; rotate: number; align?: 'right' };

const NOTES: Note[] = [
  { text: 'Créole en acier inoxydable doré', x: 236, y: 334, w: 304, size: 44, rotate: -3, align: 'right' },
  { text: 'Pierre facettée, fil doré enroulé à la main', x: 216, y: 498, w: 322, size: 42, rotate: 2, align: 'right' },
  { text: 'Chaînes en acier inoxydable doré', x: 236, y: 690, w: 306, size: 44, rotate: -2, align: 'right' },
  { text: 'Nacre', x: 724, y: 398, w: 300, size: 52, rotate: -2 },
  { text: 'Perles de culture', x: 716, y: 532, w: 300, size: 44, rotate: 1 },
  { text: 'pièce unique, façonnée à la main', x: 714, y: 642, w: 260, size: 38, rotate: 2 },
];

const pct = (value: number, total: number) => `${(value / total) * 100}%`;

export default function StoryAnnotated() {
  return (
    <figure className="story-annotated">
      <div className="story-annotated-stage">
        <img className="story-annotated-photo" src={PHOTO} alt="Boucle d’oreille portée : créole dorée, disque de nacre, pierre facettée, perles de culture et chaînes dorées" loading="lazy" decoding="async" />
        <svg className="story-annotated-arrows" viewBox="0 0 1300 920" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M546 374 Q580 360 608 388" /><path d="M548 376 Q582 363 607 390" strokeWidth="1.1" opacity=".7" /><path d="M604 374 L608 388 L594 384" />
          <path d="M544 540 Q578 552 602 533" /><path d="M546 542 Q580 555 601 535" strokeWidth="1.1" opacity=".7" /><path d="M587 535 L602 533 L595 547" />
          <path d="M548 716 Q584 712 611 687" /><path d="M550 718 Q586 715 610 689" strokeWidth="1.1" opacity=".7" /><path d="M596 690 L611 687 L605 702" />
          <path d="M716 424 Q690 428 664 446" /><path d="M718 426 Q692 431 663 448" strokeWidth="1.1" opacity=".7" /><path d="M679 445 L664 446 L672 434" />
          <path d="M708 556 Q680 560 653 544" /><path d="M710 558 Q682 563 652 546" strokeWidth="1.1" opacity=".7" /><path d="M660 557 L653 544 L668 547" />
          <path d="M706 666 Q672 668 643 647" /><path d="M708 668 Q674 671 642 649" strokeWidth="1.1" opacity=".7" /><path d="M649 661 L643 647 L658 651" />
        </svg>
        {NOTES.map((note) => (
          <span
            key={note.text}
            className="story-note"
            style={{ left: pct(note.x, 1300), top: pct(note.y, 920), width: pct(note.w, 1300), fontSize: `${(note.size / 1300) * 100}cqw`, textAlign: note.align ?? 'left', transform: `rotate(${note.rotate}deg)` }}
          >
            {note.text}
          </span>
        ))}
      </div>
      <figcaption className="story-notes-mobile">
        {NOTES.map((note) => <span key={note.text}>→ {note.text}</span>)}
      </figcaption>
    </figure>
  );
}
