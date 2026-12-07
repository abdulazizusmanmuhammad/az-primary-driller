/**
 * Child-friendly vector illustration for the AZ Primary Drill hero section.
 * Uses the hybrid brand palette (#2563EB, #10B981, #FACC15, #FFFFFF) with zero external image dependencies.
 */
export default function HeroIllustration() {
  return (
    <svg
      viewBox="0 0 540 440"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Illustration of cheerful primary school learning tablet, books, stars, and progress chart"
    >
      {/* Soft backdrop blobs */}
      <circle cx="278" cy="220" r="186" fill="#EFF6FF" />
      <circle cx="430" cy="110" r="54" fill="#FEFCE8" />
      <circle cx="95" cy="315" r="46" fill="#ECFDF5" />

      {/* Decorative floating stars */}
      <path
        d="M96 86L102.5 99.5L117 101.5L106.5 111.5L109 126L96 119L83 126L85.5 111.5L75 101.5L89.5 99.5L96 86Z"
        fill="#FACC15"
      />
      <path
        d="M452 292L457 302L468 303.5L460 311L462 322L452 316.5L442 322L444 311L436 303.5L447 302L452 292Z"
        fill="#FACC15"
      />
      <circle cx="426" cy="70" r="7" fill="#10B981" />
      <circle cx="72" cy="200" r="6" fill="#2563EB" opacity="0.35" />

      {/* Main interactive learning board / tablet */}
      <rect x="112" y="72" width="316" height="264" rx="28" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="4" />
      <rect x="132" y="96" width="276" height="44" rx="14" fill="#2563EB" />
      <circle cx="158" cy="118" r="10" fill="#FACC15" />
      <rect x="180" y="110" width="128" height="16" rx="8" fill="#FFFFFF" opacity="0.92" />
      <rect x="330" y="108" width="60" height="20" rx="10" fill="#10B981" />

      {/* Question card inside tablet */}
      <rect x="132" y="156" width="276" height="62" rx="16" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="2" />
      <rect x="150" y="172" width="190" height="12" rx="6" fill="#172033" opacity="0.85" />
      <rect x="150" y="192" width="132" height="10" rx="5" fill="#64748B" opacity="0.55" />

      {/* 4 Multiple Choice Option Pills */}
      <rect x="132" y="232" width="130" height="38" rx="12" fill="#ECFDF5" stroke="#10B981" strokeWidth="2.5" />
      <circle cx="152" cy="251" r="9" fill="#10B981" />
      <path d="M148 251L151 254L157 248" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="170" y="246" width="72" height="10" rx="5" fill="#047857" />

      <rect x="278" y="232" width="130" height="38" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
      <circle cx="298" cy="251" r="9" fill="#E2E8F0" />
      <rect x="316" y="246" width="72" height="10" rx="5" fill="#94A3B8" />

      <rect x="132" y="280" width="130" height="38" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
      <circle cx="152" cy="299" r="9" fill="#E2E8F0" />
      <rect x="170" y="294" width="66" height="10" rx="5" fill="#94A3B8" />

      <rect x="278" y="280" width="130" height="38" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
      <circle cx="298" cy="299" r="9" fill="#E2E8F0" />
      <rect x="316" y="294" width="64" height="10" rx="5" fill="#94A3B8" />

      {/* Floating Achievement Card (bottom-left) */}
      <g>
        <rect x="48" y="268" width="152" height="92" rx="20" fill="#FFFFFF" stroke="#FDE68A" strokeWidth="3" />
        <circle cx="84" cy="314" r="22" fill="#FEFCE8" />
        <path
          d="M84 299L88.5 308.5L99 310L91.5 317.2L93.3 327.5L84 322.6L74.7 327.5L76.5 317.2L69 310L79.5 308.5L84 299Z"
          fill="#FACC15"
        />
        <rect x="116" y="296" width="64" height="12" rx="6" fill="#172033" />
        <rect x="116" y="316" width="52" height="10" rx="5" fill="#10B981" />
      </g>

      {/* Floating Progress Badge (top-right) */}
      <g>
        <rect x="364" y="38" width="144" height="82" rx="20" fill="#FFFFFF" stroke="#A7F3D0" strokeWidth="3" />
        <rect x="382" y="56" width="68" height="10" rx="5" fill="#64748B" opacity="0.65" />
        <rect x="382" y="76" width="108" height="12" rx="6" fill="#E2E8F0" />
        <rect x="382" y="76" width="84" height="12" rx="6" fill="#10B981" />
        <circle cx="482" cy="60" r="10" fill="#2563EB" />
      </g>

      {/* Stack of books at bottom right */}
      <rect x="336" y="356" width="118" height="22" rx="8" fill="#2563EB" />
      <rect x="348" y="336" width="96" height="20" rx="8" fill="#10B981" />
      <rect x="358" y="352" width="76" height="4" rx="2" fill="#FFFFFF" opacity="0.7" />
    </svg>
  );
}
