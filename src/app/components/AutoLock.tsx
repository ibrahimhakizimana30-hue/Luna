import { useEffect, useRef } from 'react';
import { useCalls } from '../calls/CallProvider';
import { inactivityLimit } from '../security/autoLock';

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll'] as const;

// Classe posée sur <html> quand Luna passe en arrière-plan : le contenu est masqué
// pour qu'il n'apparaisse pas dans la liste des applications récentes.
const PRIVACY_CLASS = 'luna-privacy';

// Surveille l'absence et l'inactivité, et appelle onLock quand le délai est dépassé.
// Doit être placé dans <CallProvider> : pendant un appel, l'inactivité ne verrouille pas.
export function AutoLock({ locked, delayMs, onLock }: { locked: boolean; delayMs: number; onLock: () => void }) {
  const inCall = useCalls()?.inCall ?? false;
  const lastActivity = useRef(Date.now());
  const onLockRef = useRef(onLock);
  onLockRef.current = onLock;

  // Absence : autre application, écran éteint, retour en arrière du navigateur
  useEffect(() => {
    let hiddenAt = 0;

    const onVisibility = () => {
      if (document.hidden) {
        document.documentElement.classList.add(PRIVACY_CLASS);
        hiddenAt = Date.now();
        if (delayMs === 0) onLockRef.current();
        return;
      }
      document.documentElement.classList.remove(PRIVACY_CLASS);
      if (hiddenAt && Date.now() - hiddenAt >= delayMs) onLockRef.current();
      hiddenAt = 0;
      lastActivity.current = Date.now();
    };

    // Page restaurée depuis le cache du navigateur (bouton retour) : on verrouille
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) onLockRef.current();
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pageshow', onPageShow);
      document.documentElement.classList.remove(PRIVACY_CLASS);
    };
  }, [delayMs]);

  // Inactivité : Luna ouvert mais personne ne touche l'écran
  useEffect(() => {
    if (locked || inCall) return;
    lastActivity.current = Date.now();

    const markActive = () => {
      lastActivity.current = Date.now();
    };
    const options = { capture: true, passive: true };
    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, markActive, options));

    const limit = inactivityLimit(delayMs);
    const timer = setInterval(() => {
      if (!document.hidden && Date.now() - lastActivity.current >= limit) onLockRef.current();
    }, 5_000);

    return () => {
      ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, markActive, options));
      clearInterval(timer);
    };
  }, [locked, inCall, delayMs]);

  return null;
}
