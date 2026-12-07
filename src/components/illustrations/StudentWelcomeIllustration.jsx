/**
 * Playful student dashboard illustration featuring books, trophy, and stars.
 */
export default function StudentWelcomeIllustration() {
  return (
    <svg
      viewBox="0 0 260 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Trophy, stars, and primary school study books"
    >
      <circle cx="130" cy="96" r="82" fill="#EFF6FF" />
      <circle cx="198" cy="48" r="24" fill="#FEFCE8" />
      <circle cx="56" cy="134" r="22" fill="#ECFDF5" />

      {/* Trophy */}
      <path
        d="M100 54H160V88C160 105.673 146.569 120 130 120C113.431 120 100 105.673 100 88V54Z"
        fill="#FACC15"
      />
      <path
        d="M100 64H84C84 82 91 92 100 94"
        stroke="#EAB308"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M160 64H176C176 82 169 92 160 94"
        stroke="#EAB308"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <rect x="122" y="118" width="16" height="22" fill="#EAB308" />
      <rect x="104" y="138" width="52" height="14" rx="7" fill="#2563EB" />

      {/* Star on trophy */}
      <path
        d="M130 70L133.8 77.8L142.4 79L136.2 85L137.7 93.6L130 89.5L122.3 93.6L123.8 85L117.6 79L126.2 77.8L130 70Z"
        fill="#FFFFFF"
      />

      {/* Floating stars */}
      <path
        d="M54 54L57.5 61.2L65.4 62.3L59.7 67.8L61 75.6L54 71.9L47 75.6L48.3 67.8L42.6 62.3L50.5 61.2L54 54Z"
        fill="#FACC15"
      />
      <path
        d="M204 114L207 120L213.6 121L208.8 125.6L209.9 132.2L204 129.1L198.1 132.2L199.2 125.6L194.4 121L201 120L204 114Z"
        fill="#10B981"
      />

      {/* Cheerful book base */}
      <rect x="66" y="152" width="128" height="16" rx="8" fill="#10B981" />
    </svg>
  );
}
