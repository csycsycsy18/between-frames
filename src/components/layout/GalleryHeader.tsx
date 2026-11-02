import styles from './GalleryHeader.module.css';

export interface GalleryHeaderProps {
  isReducedMotion: boolean;
  onToggleReducedMotion: () => void;
  activeZone: string;
  onSelectZone: (zoneId: string) => void;
  isAtelierOpen?: boolean;
  onToggleAtelier?: () => void;
}

const GALLERY_ZONES = [
  { id: 'entrance', label: 'Entrance' },
  { id: 'atrium', label: 'Atrium Hall' },
  { id: 'ai-art', label: 'Wing I · AI Art' },
  { id: 'photography', label: 'Wing II · Photography' },
  { id: 'about', label: 'Curator · About' },
] as const;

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
  isAtelierOpen = false,
  onToggleAtelier,
}: GalleryHeaderProps) {
  const navItems = isAtelierOpen ? ATELIER_ZONES : GALLERY_ZONES;
  const homeZoneId = isAtelierOpen ? 'overview' : 'entrance';

  return (
    <header className={styles.headerRoot}>
      <div className={styles.headerInner}>
        <a
          href={`#${homeZoneId}`}
          className={styles.brandGroup}
          onClick={(e) => {
            e.preventDefault();
            onSelectZone(homeZoneId);
          }}
        >
          <span className={styles.brandFrameMark} aria-hidden="true" />
          <span className={styles.brandWordmark}>BETWEEN FRAMES</span>
          <span className={styles.batchTag}>
            {isAtelierOpen ? 'Design System Atelier' : 'Spatial Exhibition'}
          </span>
        </a>

        <nav
          className={styles.navLinks}
          aria-label={
            isAtelierOpen
              ? 'Visual System Sections'
              : 'Museum Spatial Navigation'
          }
        >
          {navItems.map((zone) => (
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
          {onToggleAtelier && (
            <button
              type="button"
              className={`${styles.atelierToggleBtn} ${
                isAtelierOpen ? styles.atelierToggleBtnActive : ''
              }`}
              onClick={onToggleAtelier}
              aria-pressed={isAtelierOpen}
              title="在空间展厅与视觉系统样板间之间切换 (Switch between Gallery & Design System Atelier)"
            >
              <span>
                {isAtelierOpen ? '← Return to Gallery' : 'Design Atelier'}
              </span>
            </button>
          )}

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
