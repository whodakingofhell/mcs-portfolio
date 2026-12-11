import type { SymptomId } from "./data";

const PATHS: Record<SymptomId, React.ReactNode> = {
  warm: (
    <>
      <path d="M12 3v9" />
      <circle cx="12" cy="16" r="4" />
      <path d="M17 4c1 1 1 2 0 3s-1 2 0 3M20.5 4c1 1 1 2 0 3s-1 2 0 3" />
    </>
  ),
  off: (
    <>
      <path d="M12 3v8" />
      <path d="M6.3 7.3a8 8 0 1 0 11.4 0" />
    </>
  ),
  cycle: (
    <>
      <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
      <path d="M3 21v-5h5" />
    </>
  ),
  noise: (
    <>
      <path d="M4 10v4h4l5 4V6L8 10z" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13" />
    </>
  ),
  leak: (
    <>
      <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />
      <path d="M9 14a3 3 0 0 0 3 3" />
    </>
  ),
  bill: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </>
  ),
};

export function SymptomIcon({ id }: { id: SymptomId }) {
  return (
    <svg className="sl-icon" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[id]}
    </svg>
  );
}

export function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
    </svg>
  );
}

export function Check() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="sl-logo">
      <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
        <rect width="36" height="36" rx="9" fill="var(--sl-a800)" />
        <circle cx="18" cy="17" r="8" fill="var(--sl-s500)" />
        <rect x="6" y="17" width="24" height="13" fill="var(--sl-a800)" />
        <rect x="6" y="18.5" width="24" height="2" rx="1" fill="var(--sl-n50)" />
        <rect x="9" y="23" width="18" height="2" rx="1" fill="var(--sl-a200)" />
      </svg>
      <span>
        <b>Shadeline</b>
        <small>Air Co. · Phoenix</small>
      </span>
    </span>
  );
}
