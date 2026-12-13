// Logo « lotus perlé » : lotus en un seul trait fin, avec une perle de culture au cœur.
export default function LogoMark({ width = 60, className = '' }: { width?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={width}
      height={(width * 80) / 120}
      viewBox="0 0 120 80"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M60 8C70 20 74 32 74 42C74 52 68 62 60 70C52 62 46 52 46 42C46 32 50 20 60 8Z" />
      <path d="M18 34C32 36 44 44 52 56C56 62 58 66 59 70C46 68 34 62 26 54C21 48 19 41 18 34Z" />
      <path d="M102 34C88 36 76 44 68 56C64 62 62 66 61 70C74 68 86 62 94 54C99 48 101 41 102 34Z" />
      <path d="M22 76C40 79 80 79 98 76" />
      <circle cx="60" cy="46" r="3.6" fill="#f4ead6" />
    </svg>
  );
}
