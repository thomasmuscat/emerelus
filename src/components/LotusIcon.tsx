export default function LotusIcon({
  size = 17,
  filled = false,
  strokeWidth = 1.3,
  className = '',
}: {
  size?: number;
  filled?: boolean;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d="M16 5c2.4 2.6 3.7 5.7 3.7 8.7 0 2.9-1.3 5.9-3.7 8.3-2.4-2.4-3.7-5.4-3.7-8.3 0-3 1.3-6.1 3.7-8.7Z"
        fill={filled ? 'currentColor' : 'none'}
      />
      <path
        d="M4.5 12.5c3.3.4 6.2 1.9 8.1 4.2 1.4 1.7 2.4 3.8 2.7 6-3.3-.4-6.3-1.9-8.2-4.2-1.4-1.7-2.3-3.9-2.6-6Z"
        fill={filled ? 'currentColor' : 'none'}
        fillOpacity={filled ? 0.55 : 0}
      />
      <path
        d="M27.5 12.5c-3.3.4-6.2 1.9-8.1 4.2-1.4 1.7-2.4 3.8-2.7 6 3.3-.4 6.3-1.9 8.2-4.2 1.4-1.7 2.3-3.9 2.6-6Z"
        fill={filled ? 'currentColor' : 'none'}
        fillOpacity={filled ? 0.55 : 0}
      />
      <path
        d="M4 21.5c4 3.4 8.7 5 12 5s8-1.6 12-5"
        fill="none"
        strokeDasharray="0.4 2.6"
      />
    </svg>
  );
}
