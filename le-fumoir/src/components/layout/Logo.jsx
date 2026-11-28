// Logo « La cabane du fumoir » : silhouette du fumoir, cheminée qui fume, nom à côté.
// `compact` = version réduite pour la barre du haut sur téléphone.
function Logo({ compact = false }) {
  if (compact) {
    return (
      <svg viewBox="0 0 132 32" height="28" role="img" aria-label="PC Le Fumoir">
        <path d="M21 8 c-2 -2 2 -4 0 -7" fill="none" stroke="var(--f-amber)" strokeWidth="1.6" strokeLinecap="round" />
        <rect x="19" y="9" width="4" height="7" fill="var(--f-accent)" />
        <path d="M2 31 V17 L13 9 L24 17 V31 Z" fill="var(--f-accent)" />
        <rect x="9.5" y="21" width="7" height="10" rx="1" fill="var(--f-sidebar)" />
        <text x="32" y="25" fontFamily="'Oswald', sans-serif" fontWeight="700" fontSize="17" letterSpacing="1" fill="var(--f-accent)">PC</text>
        <text x="57" y="25" fontFamily="'Oswald', sans-serif" fontWeight="600" fontSize="17" letterSpacing=".4" fill="var(--f-heading)">Le Fumoir</text>
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 168 56" width="160" role="img" aria-label="PC Le Fumoir">
      {/* fumée */}
      <path d="M33 13 c-3 -3 3 -6 0 -11" fill="none" stroke="var(--f-amber)" strokeWidth="2" strokeLinecap="round" />
      <path d="M38 12 c-2 -2 2 -4 0 -7" fill="none" stroke="var(--f-amber)" strokeWidth="1.6" strokeLinecap="round" opacity=".6" />
      {/* cheminée + cabane */}
      <rect x="30" y="16" width="6" height="12" fill="var(--f-accent)" />
      <path d="M4 52 V30 L22 16 L40 30 V52 Z" fill="var(--f-accent)" />
      {/* porte avec fumée à l'intérieur */}
      <rect x="16" y="36" width="12" height="16" rx="1.5" fill="var(--f-sidebar)" />
      <path d="M18 46 c-1.5 -2 1.5 -3 0 -5 M22 46 c-1.5 -2 1.5 -3 0 -5 M26 46 c-1.5 -2 1.5 -3 0 -5" fill="none" stroke="var(--f-amber)" strokeWidth="1.2" strokeLinecap="round" />
      {/* nom */}
      <text x="50" y="30" fontFamily="'Oswald', sans-serif" fontWeight="700" fontSize="13" letterSpacing="2" fill="var(--f-accent)">PC</text>
      <text x="50" y="50" fontFamily="'Oswald', sans-serif" fontWeight="600" fontSize="21" letterSpacing=".6" fill="var(--f-heading)">Le Fumoir</text>
    </svg>
  )
}

export default Logo
