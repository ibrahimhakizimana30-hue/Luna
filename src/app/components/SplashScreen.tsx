import { useCallback, useEffect, useState } from 'react';
import '../../styles/splash.css';

// Durée totale de l'écran d'ouverture (le bouton « Passer » permet de l'écourter)
export const SPLASH_DURATION_MS = 3300;
const FADE_OUT_MS = 500;

// Lune dorée et petite étoile du logo de Luna
function Moon() {
  return (
    <svg className="luna-moon" viewBox="80 80 352 352" aria-hidden="true">
      <defs>
        <linearGradient id="luna-splash-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fef3c7" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
        <mask id="luna-splash-crescent">
          <rect width="512" height="512" fill="#000" />
          <circle cx="246" cy="266" r="160" fill="#fff" />
          <circle cx="322" cy="206" r="140" fill="#000" />
        </mask>
      </defs>
      <rect width="512" height="512" fill="url(#luna-splash-gold)" mask="url(#luna-splash-crescent)" />
      <path d="M372 150 l10 22 24 3 -18 16 5 24 -21 -12 -21 12 5 -24 -18 -16 24 -3z" fill="#fbde4a" />
    </svg>
  );
}

// Écran d'ouverture « Lever de lune » : la lune monte, le nom apparaît,
// une barre aux couleurs du drapeau se remplit
export function SplashScreen({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);

  const finish = useCallback(() => {
    setLeaving(true);
    setTimeout(onDone, FADE_OUT_MS);
  }, [onDone]);

  useEffect(() => {
    const timer = setTimeout(finish, SPLASH_DURATION_MS - FADE_OUT_MS);
    return () => clearTimeout(timer);
  }, [finish]);

  return (
    <div
      className={`luna-splash${leaving ? ' is-leaving' : ''}`}
      role="status"
      aria-label="Chargement de Luna"
    >
      <button type="button" className="luna-skip" onClick={finish} disabled={leaving}>
        Passer
      </button>

      <div className="luna-moon-wrap">
        <div className="luna-halo" />
        <Moon />
      </div>

      <h1 className="luna-title">Luna</h1>
      <p className="luna-tagline">Votre argent, en toute sécurité</p>

      <div className="luna-progress" aria-hidden="true">
        <div className="luna-progress-bar" />
      </div>
    </div>
  );
}
