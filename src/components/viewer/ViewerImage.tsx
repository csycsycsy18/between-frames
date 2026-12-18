import { useRef, useState } from 'react';
import type { ArtworkItem } from '../../types/gallery';
import { resolveArtworkAlt } from '../../utils/imageAssets';
import styles from './ArtworkViewer.module.css';

/** Mount one instance per artwork and URL pair so late decodes can't affect the next plate. */
export function ViewerImage({ artwork }: { artwork: ArtworkItem }) {
  const { display, full, width, height } = artwork.image;
  const base = display || full;
  const separate = Boolean(full && full !== base);
  const detailRef = useRef<HTMLImageElement>(null);
  const [baseFailed, setBaseFailed] = useState(false);
  const [detailFailed, setDetailFailed] = useState(false);
  const [ready, setReady] = useState(false);

  async function reveal(image: HTMLImageElement) {
    try {
      await image.decode();
      if (detailRef.current === image) setReady(true);
    } catch {
      if (detailRef.current === image) setDetailFailed(true);
    }
  }

  if ((!base || baseFailed) && (!separate || detailFailed)) {
    return (
      <div className={styles.viewerFallbackPlate} role="img" aria-label={artwork.title + ' archive placeholder plate'}>
        <span>{artwork.catalogNumber} · ARCHIVE PLATE</span>
        <strong>{artwork.title}</strong>
        <span>Archive Plate Preparing</span>
      </div>
    );
  }
  return (
    <div className={styles.imageLayers} role="img" aria-label={resolveArtworkAlt(artwork)}>
      {base && !baseFailed && (
        <img src={base} alt="" width={width} height={height} decoding="async" draggable={false}
          className={styles.viewerFullImage} onError={() => setBaseFailed(true)} />
      )}
      {separate && !detailFailed && (
        <img ref={detailRef} src={full} alt="" width={width} height={height} decoding="async" draggable={false}
          className={styles.detailImage} data-ready={ready}
          onLoad={event => { void reveal(event.currentTarget); }} onError={() => setDetailFailed(true)} />
      )}
    </div>
  );
}
