import styles from './GalleryHeader.module.css';

export interface GalleryHeaderProps {
  isReducedMotion: boolean;
  onToggleReducedMotion: () => void;
  activeZone: string;
  onSelectZone: (zoneId: string) => void;
}

const ATELIER_ZONES = [
  { id: 'overview', label: '00 · Overview' },
  { id: 'space-light', label: '01 · Space & Mist' },
  { id: 'palette', label: '02 · Palette' },
  { id: 'typography', label: '03 · Typography' },
  { id: 'frame-atelier', label: '04 · Pearl Frames' },
] as const;

export function GalleryHeader({
  isReducedMotion,
  onToggleReducedMotion,
  activeZone,
  onSelectZone,
}: GalleryHeaderProps) {
  return (
    <header className={styles.headerRoot}>
      <div className={styles.headerInner}>
        <a
          href="#overview"
          className={styles.brandGroup}
          onClick={(e) => {
            e.preventDefault();
            onSelectZone('overview');
          }}
        >
          <span className={styles.brandFrameMark} aria-hidden="true" />
          <span className={styles.brandWordmark}>BETWEEN FRAMES</span>
          <span className={styles.batchTag}>Batch A · Visual System</span>
        </a>

        <nav className={styles.navLinks} aria-label="Visual System Sections">
          {ATELIER_ZONES.map((zone) => (
            <a
              key={zone.id}
              href={`#${zone.id}`}
              className={`${styles.navLink} ${
                activeZone === zone.id ? styles.navLinkActive : ''
              }`}
              onClick={(e) => {
                e.preventDefault();
                onSelectZone(zone.id);
              }}
            >
              {zone.label}
            </a>
          ))}
        </nav>

        <div className={styles.controlsGroup}>
          <button
            type="button"
            className={styles.motionToggleBtn}
            onClick={onToggleReducedMotion}
            aria-pressed={isReducedMotion}
            title="切换完整动态交互或安静减少动画模式 (Supports prefers-reduced-motion)"
          >
            <span
              className={`${styles.motionDot} ${
                isReducedMotion ? styles.motionDotReduced : styles.motionDotFull
              }`}
              aria-hidden="true"
            />
            <span>Motion: {isReducedMotion ? 'Reduced' : 'Active'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
