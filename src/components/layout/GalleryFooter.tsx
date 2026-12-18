import { siteCopy, siteNavigation } from '../../content/visitor-site.ts';
import styles from './GalleryFooter.module.css';

export interface GalleryFooterProps {
  siteTitle: string;
  tagline: string;
  totalPublishedCount: number;
  isReducedMotion: boolean;
  onSelectZone: (zoneId: string) => void;
}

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
            {siteNavigation.map((room) => (
              <button
                key={room.id}
                type="button"
                className={styles.footerNavBtn}
                onClick={() => onSelectZone(room.id)}
              >
                {room.footerLabel}
              </button>
            ))}

            <button
              type="button"
              className={styles.returnTopBtn}
              onClick={() => onSelectZone('entrance')}
            >
              {siteCopy.footer.returnTop}
            </button>
          </nav>
        </div>

        <div className={styles.bottomLedgerRow}>
          <div className={styles.ledgerMeta}>
            <span>
              © {currentYear} {siteTitle} · {siteCopy.footer.subtitle}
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
            {siteCopy.footer.materials}
          </span>
        </div>
      </div>
    </footer>
  );
}
