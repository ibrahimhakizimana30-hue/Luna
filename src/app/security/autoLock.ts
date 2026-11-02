// Réglage du verrouillage automatique de Luna.
//
// Luna se verrouille (retour à l'écran du code PIN) :
// - quand on quitte Luna (autre application, écran éteint) plus longtemps que le délai choisi ;
// - quand Luna reste ouvert sans être touché pendant ce même délai.

export const AUTO_LOCK_OPTIONS: { ms: number; label: string }[] = [
  { ms: 0, label: 'Dès que je quitte Luna' },
  { ms: 30_000, label: 'Après 30 secondes' },
  { ms: 60_000, label: 'Après 1 minute' },
  { ms: 5 * 60_000, label: 'Après 5 minutes' },
  { ms: 15 * 60_000, label: 'Après 15 minutes' },
];

const AUTO_LOCK_KEY = 'luna_autolock_ms';
const DEFAULT_DELAY_MS = 60_000;

// Avec « Dès que je quitte Luna », Luna ouvert mais inutilisé se verrouille après 1 minute.
const MIN_INACTIVITY_MS = 60_000;

export function getAutoLockDelay(): number {
  try {
    const value = localStorage.getItem(AUTO_LOCK_KEY);
    if (value === null) return DEFAULT_DELAY_MS;
    const ms = Number(value);
    return AUTO_LOCK_OPTIONS.some((o) => o.ms === ms) ? ms : DEFAULT_DELAY_MS;
  } catch {
    return DEFAULT_DELAY_MS;
  }
}

export function setAutoLockDelay(ms: number): void {
  try {
    localStorage.setItem(AUTO_LOCK_KEY, String(ms));
  } catch {
    // stockage indisponible : le réglage vaut jusqu'à la fermeture de Luna
  }
}

// Durée sans toucher l'écran, Luna ouvert, avant le verrouillage
export function inactivityLimit(delayMs: number): number {
  return delayMs === 0 ? MIN_INACTIVITY_MS : delayMs;
}
