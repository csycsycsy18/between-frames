import {
  GYROSCOPE_STATUS,
  type GyroscopeStatus,
} from '../../hooks/useGyroscopeParallax';
import styles from './GalleryHeader.module.css';

export interface GalleryHeaderProps {
  isReducedMotion: boolean;
  onToggleReducedMotion: () => void;
  activeZone: string;
  onSelectZone: (zoneId: string) => void;
  isAtelierOpen?: boolean;
  onToggleAtelier?: () => void;
  gyroStatus?: GyroscopeStatus;
  onToggleGyroscope?: () => void;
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
  gyroStatus = GYROSCOPE_STATUS.OFF,
  onToggleGyroscope,
}: GalleryHeaderProps) {
  const navItems = isAtelierOpen ? ATELIER_ZONES : GALLERY_ZONES;
  const homeZoneId = isAtelierOpen ? 'overview' : 'entrance';
  const isGyroActive =
    gyroStatus === GYROSCOPE_STATUS.ACTIVE && !isReducedMotion;

  const gyroButtonLabel = isReducedMotion
    ? 'Tilt: Off'
    : gyroStatus === GYROSCOPE_STATUS.ACTIVE
      ? 'Tilt: Active'
      : gyroStatus === GYROSCOPE_STATUS.DENIED
        ? 'Tilt: Blocked'
        : gyroStatus === GYROSCOPE_STATUS.UNSUPPORTED
          ? 'Tilt: N/A'
          : 'Tilt: Off';

  const gyroMobileShortLabel = isReducedMotion
    ? 'Tilt'
    : gyroStatus === GYROSCOPE_STATUS.ACTIVE
      ? 'Tilt: On'
      : gyroStatus === GYROSCOPE_STATUS.DENIED
        ? 'Blocked'
        : gyroStatus === GYROSCOPE_STATUS.UNSUPPORTED
          ? 'No Gyro'
          : 'Tilt';

  const gyroTooltip = isReducedMotion
    ? '开启 Motion: Active 后可使用手机陀螺仪空间视差 (Enable Motion: Active first)'
    : gyroStatus === GYROSCOPE_STATUS.DENIED
      ? '浏览器已拒绝方向传感器权限，请在站点设置中允许后重试 (Sensor permission denied)'
      : gyroStatus === GYROSCOPE_STATUS.UNSUPPORTED
        ? '当前设备未检测到物理陀螺仪传感器，点击可重新检测 (No gyroscope sensor detected)'
        : '切换手机端陀螺仪画框微倾角空间视差 (Toggle mobile gyroscope frame parallax)';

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
              <span className={styles.atelierLabelDesktop}>
                {isAtelierOpen ? '← Return to Gallery' : 'Design Atelier'}
              </span>
              <span className={styles.atelierLabelMobile}>
                {isAtelierOpen ? '← Gallery' : 'Atelier'}
              </span>
            </button>
          )}

          {onToggleGyroscope && (
            <button
              type="button"
              className={`${styles.gyroToggleBtn} ${
                isGyroActive ? styles.gyroToggleBtnActive : ''
              }`}
              disabled={isReducedMotion}
              onClick={onToggleGyroscope}
              aria-pressed={isGyroActive}
              aria-label={`Mobile gyroscope spatial tilt (${gyroButtonLabel})`}
              title={gyroTooltip}
            >
              <span
                className={`${styles.motionDot} ${
                  isGyroActive
                    ? styles.gyroDotActive
                    : gyroStatus === GYROSCOPE_STATUS.DENIED ||
                        gyroStatus === GYROSCOPE_STATUS.UNSUPPORTED
                      ? styles.gyroDotMuted
                      : styles.gyroDotOff
                }`}
                aria-hidden="true"
              />
              <span className={styles.controlLabelDesktop}>
                {gyroButtonLabel}
              </span>
              <span className={styles.controlLabelMobile}>
                {gyroMobileShortLabel}
              </span>
            </button>
          )}

          <button
            type="button"
            className={styles.motionToggleBtn}
            onClick={onToggleReducedMotion}
            aria-pressed={isReducedMotion}
            aria-label={`Motion preference (${isReducedMotion ? 'Motion: Reduced' : 'Motion: Active'})`}
            title="切换完整动态交互或安静减少动画模式 (Supports prefers-reduced-motion)"
          >
            <span
              className={`${styles.motionDot} ${
                isReducedMotion ? styles.motionDotReduced : styles.motionDotFull
              }`}
              aria-hidden="true"
            />
            <span className={styles.controlLabelDesktop}>
              Motion: {isReducedMotion ? 'Reduced' : 'Active'}
            </span>
            <span className={styles.controlLabelMobile}>
              {isReducedMotion ? 'Reduced' : 'Motion'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
