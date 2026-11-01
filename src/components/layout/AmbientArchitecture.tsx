import { useEffect, useState } from 'react';
import styles from './AmbientArchitecture.module.css';

export interface AmbientArchitectureProps {
  showArchLines?: boolean;
  showMistLight?: boolean;
  atmosphereIntensity?: 'subtle' | 'balanced' | 'luminous';
}

export function AmbientArchitecture({
  showArchLines = true,
  showMistLight = true,
  atmosphereIntensity = 'balanced',
}: AmbientArchitectureProps) {
  const [isPageHidden, setIsPageHidden] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.visibilityState === 'hidden'
      : false
  );

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsPageHidden(document.visibilityState === 'hidden');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return (
    <div
      className={styles.ambientRoot}
      data-intensity={atmosphereIntensity}
      data-page-hidden={isPageHidden ? 'true' : 'false'}
      aria-hidden="true"
    >
      {/* Layer 1: Cream White & Warm Ivory Architectural Base */}
      <div className={styles.baseCanvas} />

      {/* Layer 2: Morning Mist Blue Skylight & Floating Diffusion Plumes (Distant Parallax ±8px) */}
      {showMistLight && (
        <div
          className={styles.skylightLayer}
          data-parallax-layer="distant"
          data-morning-mist="true"
        >
          <div className={styles.mistPlumePrimary} />
          <div className={styles.mistPlumeSecondary} />
          <div className={styles.skylightBeam} />
        </div>
      )}

      {/* Layer 3: Minimalist Architectural Arches & Perspective Grid (Scroll Scrub + Mid Parallax ±16px) */}
      {showArchLines && (
        <div
          className={styles.archScrollVault}
          data-ambient-scroll-vault="true"
        >
          <div
            className={styles.archParallaxStage}
            data-parallax-layer="mid-arch"
          >
            <svg
              className={styles.architectureSvg}
              viewBox="0 0 1600 1000"
              preserveAspectRatio="xMidYMid slice"
              fill="none"
            >
          <defs>
            <linearGradient
              id="archStrokeGrad"
              x1="800"
              y1="40"
              x2="800"
              y2="960"
              gradientUnits="userSpaceOnUse"
            >
              <stop
                offset="0%"
                style={{ stopColor: 'var(--text-charcoal)' }}
                stopOpacity="0.14"
              />
              <stop
                offset="55%"
                style={{ stopColor: 'var(--accent-silver-blue)' }}
                stopOpacity="0.22"
              />
              <stop
                offset="100%"
                style={{ stopColor: 'var(--text-charcoal)' }}
                stopOpacity="0.04"
              />
            </linearGradient>
            <linearGradient
              id="pearlArchFill"
              x1="800"
              y1="80"
              x2="800"
              y2="920"
              gradientUnits="userSpaceOnUse"
            >
              <stop
                offset="0%"
                style={{ stopColor: 'var(--bg-pearl-surface)' }}
                stopOpacity="0.52"
              />
              <stop
                offset="60%"
                style={{ stopColor: 'var(--space-pale-sky)' }}
                stopOpacity="0.24"
              />
              <stop
                offset="100%"
                style={{ stopColor: 'var(--bg-cream-canvas)' }}
                stopOpacity="0"
              />
            </linearGradient>
          </defs>

          {/* Outer Grand Gallery Vault Arch */}
          <path
            d="M140 980V440C140 219.086 435.492 40 800 40C1164.51 40 1460 219.086 1460 440V980"
            stroke="url(#archStrokeGrad)"
            strokeWidth="1.2"
          />

          {/* Mid-Depth Pearl Glass Archway */}
          <path
            d="M310 980V460C310 272.223 529.38 120 800 120C1070.62 120 1290 272.223 1290 460V980"
            fill="url(#pearlArchFill)"
            stroke="url(#archStrokeGrad)"
            strokeWidth="1"
          />

          {/* Inner Sanctuary Arch & Skylight Oculus */}
          <path
            d="M490 980V490C490 335.36 628.792 210 800 210C971.208 210 1110 335.36 1110 490V980"
            stroke="url(#archStrokeGrad)"
            strokeWidth="1"
            strokeDasharray="3 6"
          />
          <circle
            cx="800"
            cy="210"
            r="44"
            style={{ stroke: 'var(--accent-pale-gold)' }}
            strokeOpacity="0.45"
            strokeWidth="1"
          />

          {/* Subtle Gallery Datum Horizon & Perspective Rays */}
          <line
            x1="80"
            y1="780"
            x2="1520"
            y2="780"
            style={{ stroke: 'var(--text-charcoal)' }}
            strokeOpacity="0.06"
            strokeWidth="1"
          />
              <line
                x1="800"
                y1="40"
                x2="800"
                y2="980"
                style={{ stroke: 'var(--text-charcoal)' }}
                strokeOpacity="0.05"
                strokeDasharray="4 10"
              />
            </svg>
          </div>
        </div>
      )}

      {/* Layer 4: Subtle Pearl Vignette & Floor Horizon Softener */}
      <div className={styles.pearlVignette} />
    </div>
  );
}
