import { useCallback, useEffect, useState } from 'react';

const MOTION_STORAGE_KEY = 'bf-motion';

function readStoredMotionOverride(): 'full' | 'reduced' | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(MOTION_STORAGE_KEY);
    if (raw === 'full' || raw === 'reduced') {
      return raw;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return null;
}

export interface MotionPreferenceState {
  /**
   * Effective motion reduction flag for interactive 3D tilt / parallax.
   * Rule: When OS prefers-reduced-motion is 'reduce', interactive tilt remains
   * disabled even if the user manually selects 'Active' ('full').
   */
  isReducedMotion: boolean;
  /** Whether ambient background drift is currently paused/reduced */
  isAmbientReduced: boolean;
  /** Raw OS prefers-reduced-motion: reduce state */
  osPrefersReduced: boolean;
  /** User manual override persisted in localStorage ('bf-motion') */
  manualOverride: 'full' | 'reduced' | null;
  /** Toggle between Active ('full') and Reduced ('reduced') motion mode */
  toggleReducedMotion: () => void;
}

export function useReducedMotion(): MotionPreferenceState {
  const [osPrefersReduced, setOsPrefersReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [manualOverride, setManualOverride] = useState<'full' | 'reduced' | null>(
    () => readStoredMotionOverride()
  );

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

  // Manual 'full' unpauses ambient drift even when OS is 'reduce'
  const isAmbientReduced =
    manualOverride !== null ? manualOverride === 'reduced' : osPrefersReduced;

  // Interactive 3D frame tilt is ALWAYS disabled when OS is 'reduce'
  const isReducedMotion = osPrefersReduced || isAmbientReduced;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.motion = isAmbientReduced
        ? 'reduced'
        : 'full';
    }
  }, [isAmbientReduced]);

  const toggleReducedMotion = useCallback(() => {
    setManualOverride((prev) => {
      const currentlyReduced =
        prev !== null ? prev === 'reduced' : osPrefersReduced;
      const nextValue: 'full' | 'reduced' = currentlyReduced ? 'full' : 'reduced';
      try {
        window.localStorage.setItem(MOTION_STORAGE_KEY, nextValue);
      } catch {
        // Ignore storage write errors
      }
      return nextValue;
    });
  }, [osPrefersReduced]);

  return {
    isReducedMotion,
    isAmbientReduced,
    osPrefersReduced,
    manualOverride,
    toggleReducedMotion,
  };
}
