import styles from './GalleryFooter.module.css';

export interface GalleryFooterProps {
  siteTitle: string;
  tagline: string;
  totalPublishedCount: number;
  isReducedMotion: boolean;
  onSelectZone: (zoneId: string) => void;
}

const FOOTER_ROOMS = [
  { id: 'entrance', label: '01 · Entrance' },
  { id: 'atrium', label: '02 · Atrium Hall' },
  { id: 'ai-art', label: '03 · Wing I (AI Art)' },
  { id: 'photography', label: '04 · Wing II (Photography)' },
  { id: 'about', label: '05 · Curator Pavilion' },
] as const;

export function GalleryFooter({
  siteTitle,
  tagline,
  totalPublishedCount,
  isReducedMotion,
  onSelectZone,
}: GalleryFooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className={styles.footerRoot} aria-label="Museum Exhibition Footer">
      <div className={styles.footerInner}>
        <div className={styles.topRow}>
          <div className={styles.brandCol}>
            <div className={styles.brandLine}>
              <span className={styles.brandMark} aria-hidden="true" />
              <span className={styles.brandTitle}>{siteTitle}</span>
            </div>
            <p className={styles.brandTagline}>{tagline}</p>
          </div>

          <nav
            className={styles.navGroup}
            aria-label="Footer Spatial Room Index"
          >
            {FOOTER_ROOMS.map((room) => (
              <button
                key={room.id}
                type="button"
                className={styles.footerNavBtn}
                onClick={() => onSelectZone(room.id)}
              >
                {room.label}
              </button>
            ))}

            <button
              type="button"
              className={styles.returnTopBtn}
              onClick={() => onSelectZone('entrance')}
            >
              ↑ Return to Entrance
            </button>
          </nav>
        </div>

        <div className={styles.bottomLedgerRow}>
          <div className={styles.ledgerMeta}>
            <span>
              © {currentYear} {siteTitle} · Personal Digital Art Museum
            </span>
            <span className={styles.ledgerDot} aria-hidden="true">
              ·
            </span>
            <span>
              Active Collection: {String(totalPublishedCount).padStart(2, '0')}{' '}
              Published Plates
            </span>
            <span className={styles.ledgerDot} aria-hidden="true">
              ·
            </span>
            <span>Motion Profile: {isReducedMotion ? 'Reduced' : 'Active'}</span>
          </div>

          <span>
            Warm Cream Limestone · Mist Blue Glass · Tactile Pearl Frames
          </span>
        </div>
      </div>
    </footer>
  );
}
