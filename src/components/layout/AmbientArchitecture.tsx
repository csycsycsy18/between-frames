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
  return (
    <div
      className={styles.ambientRoot}
      data-intensity={atmosphereIntensity}
      aria-hidden="true"
    >
      {/* Layer 1: Cream White & Warm Ivory Architectural Base */}
      <div className={styles.baseCanvas} />

      {/* Layer 2: Morning Mist Blue Skylight & Floating Diffusion Plumes */}
      {showMistLight && (
        <div className={styles.skylightLayer}>
          <div className={styles.mistPlumePrimary} />
          <div className={styles.mistPlumeSecondary} />
          <div className={styles.skylightBeam} />
        </div>
      )}

      {/* Layer 3: Minimalist Architectural Arches & Perspective Grid */}
      {showArchLines && (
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
              <stop offset="0%" stopColor="#2F3440" stopOpacity="0.14" />
              <stop offset="55%" stopColor="#9DB8D3" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#2F3440" stopOpacity="0.04" />
            </linearGradient>
            <linearGradient
              id="pearlArchFill"
              x1="800"
              y1="80"
              x2="800"
              y2="920"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.52" />
              <stop offset="60%" stopColor="#EAF2F8" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#F7F3EC" stopOpacity="0" />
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
            stroke="#D8C7A6"
            strokeOpacity="0.45"
            strokeWidth="1"
          />

          {/* Subtle Gallery Datum Horizon & Perspective Rays */}
          <line
            x1="80"
            y1="780"
            x2="1520"
            y2="780"
            stroke="#2F3440"
            strokeOpacity="0.06"
            strokeWidth="1"
          />
          <line
            x1="800"
            y1="40"
            x2="800"
            y2="980"
            stroke="#2F3440"
            strokeOpacity="0.05"
            strokeDasharray="4 10"
          />
        </svg>
      )}

      {/* Layer 4: Subtle Pearl Vignette & Floor Horizon Softener */}
      <div className={styles.pearlVignette} />
    </div>
  );
}
