export function GatewayIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Gateway arch */}
      <path
        d="M2 20 C6 14, 14 7, 20 5 L22 5 L22 22 L2 22 Z"
        fill="currentColor"
        fillOpacity="0.1"
      />
      {/* Bold signal line */}
      <path
        d="M2 20 C6 14, 14 7, 20 5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Endpoint dot */}
      <circle cx="20" cy="5" r="2" fill="currentColor" />
      {/* Baseline */}
      <line
        x1="2"
        y1="22"
        x2="22"
        y2="22"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.2"
      />
    </svg>
  );
}
