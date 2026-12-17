// Photo de l'atelier annotée façon esquisse : des flèches tracées à la main
// sortent de la photo et nomment chaque matière.
// Repère : 1300 × 920 (la photo occupe x 370 → 930, y 180 → 740).
// Pour changer un mot, modifie seulement « text » ci-dessous.

const PHOTO = 'https://imgur.com/lMilmcF.jpeg';

const NOTES = [
  { text: 'Crochets en acier inoxydable doré', x: 36, y: 196, w: 280, size: 46, rotate: -3 },
  { text: 'Perles de culture d’eau douce', x: 40, y: 430, w: 260, size: 46, rotate: 2 },
  { text: 'Chaîne en acier inoxydable doré', x: 992, y: 266, w: 280, size: 46, rotate: -2 },
  { text: 'Pierre de jade', x: 992, y: 556, w: 280, size: 50, rotate: -1 },
  { text: 'chaque perle a sa forme, pièce unique', x: 992, y: 730, w: 280, size: 40, rotate: 2 },
];

const pct = (value: number, total: number) => `${(value / total) * 100}%`;

export default function StoryAnnotated() {
  return (
    <figure className="story-annotated">
      <div className="story-annotated-stage">
        <img className="story-annotated-photo" src={PHOTO} alt="Boucles d’oreilles en perles de culture et chaîne dorée, suspendues à une feuille" loading="lazy" decoding="async" />
        <svg className="story-annotated-arrows" viewBox="0 0 1300 920" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M318 262 C455 225 526 241 594 281" /><path d="M321 264 C457 229 529 243 593 283" strokeWidth="1.2" opacity=".7" /><path d="M583 262 L594 281 L572 280" />
          <path d="M300 470 C444 412 522 398 597 405" /><path d="M303 472 C446 416 525 400 596 407" strokeWidth="1.2" opacity=".7" /><path d="M579 392 L597 405 L576 413" />
          <path d="M300 500 C435 559 515 547 594 541" /><path d="M303 502 C437 563 518 549 593 543" strokeWidth="1.2" opacity=".7" /><path d="M574 532 L594 541 L574 553" />
          <path d="M978 330 C818 326 749 363 686 424" /><path d="M981 332 C820 330 752 365 685 426" strokeWidth="1.2" opacity=".7" /><path d="M707 419 L686 424 L695 406" />
          <path d="M978 575 C854 620 768 603 680 591" /><path d="M981 577 C856 624 771 605 679 593" strokeWidth="1.2" opacity=".7" /><path d="M697 604 L680 591 L701 588" />
          <path d="M978 758 C854 774 770 721 684 670" /><path d="M981 760 C856 778 773 723 683 672" strokeWidth="1.2" opacity=".7" /><path d="M695 689 L684 670 L706 675" />
          <path d="M992 618 C1040 612 1100 620 1150 613" strokeWidth="1.6" opacity=".8" />
        </svg>
        {NOTES.map((note) => (
          <span
            key={note.text}
            className="story-note"
            style={{ left: pct(note.x, 1300), top: pct(note.y, 920), width: pct(note.w, 1300), fontSize: `${(note.size / 1300) * 100}cqw`, transform: `rotate(${note.rotate}deg)` }}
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
