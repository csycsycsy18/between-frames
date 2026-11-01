import { useCallback, useEffect, useState } from 'react';

export interface MotionPreferenceState {
  /** Whether animations should be reduced (either via OS setting or manual user toggle) */
  isReducedMotion: boolean;
  /** Whether the user has manually overridden the motion mode in the header */
  manualOverride: 'full' | 'reduced' | null;
  /** Toggle between full gallery motion and reduced quiet mode */
  toggleReducedMotion: () => void;
}

export function useReducedMotion(): MotionPreferenceState {
  const [osPrefersReduced, setOsPrefersReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [manualOverride, setManualOverride] = useState<'full' | 'reduced' | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return undefined;
    }
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setOsPrefersReduced(event.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const isReducedMotion =
    manualOverride !== null ? manualOverride === 'reduced' : osPrefersReduced;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.motion = isReducedMotion
        ? 'reduced'
        : 'full';
    }
  }, [isReducedMotion]);

  const toggleReducedMotion = useCallback(() => {
    setManualOverride((prev) => {
      const current = prev !== null ? prev === 'reduced' : osPrefersReduced;
      return current ? 'full' : 'reduced';
    });
  }, [osPrefersReduced]);

  return {
    isReducedMotion,
    manualOverride,
    toggleReducedMotion,
  };
}
