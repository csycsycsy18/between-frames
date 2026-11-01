import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  ARTWORK_CATEGORIES,
  type ArtworkItem,
} from '../../types/gallery';
import styles from './ArtworkFrame.module.css';

export interface ArtworkFrameProps {
  artwork: ArtworkItem;
  /** Elevate loading priority for the Hero LCP artwork */
  priority?: boolean;
  /** Respect user/system reduced motion state */
  isReducedMotion?: boolean;
  /** Optional toggle to test missing/broken image fallback rendering */
  simulateImageError?: boolean;
  /** Optional click handler for inspection */
  onSelect?: (artwork: ArtworkItem) => void;
}

export function ArtworkFrame({
  artwork,
  priority = false,
  isReducedMotion = false,
  simulateImageError = false,
  onSelect,
}: ArtworkFrameProps) {
  const rootRef = useRef<HTMLElement>(null);
  const frameBodyRef = useRef<HTMLDivElement>(null);
  const imageWrapRef = useRef<HTMLDivElement>(null);
  const glazeRef = useRef<HTMLDivElement>(null);

  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [prevDisplayUrl, setPrevDisplayUrl] = useState(artwork.image.display);

  if (artwork.image.display !== prevDisplayUrl) {
    setPrevDisplayUrl(artwork.image.display);
    setImgFailed(false);
    setImgLoaded(false);
  }

  const showFallbackPlate = simulateImageError || imgFailed;

  useGSAP(
    (_context, contextSafe) => {
      const frameEl = frameBodyRef.current;
      const imageEl = imageWrapRef.current;
      const glazeEl = glazeRef.current;

      if (!frameEl || !imageEl) {
        return undefined;
      }

      if (isReducedMotion) {
        gsap.set(frameEl, {
          rotationX: 0,
          rotationY: 0,
          y: 0,
          clearProps: 'transform',
        });
        gsap.set(imageEl, {
          scale: 1,
          x: 0,
          y: 0,
          clearProps: 'transform',
        });
        return undefined;
      }

      // Reusable quickTo setters for 60fps pointer tracking
      const rotYTo = gsap.quickTo(frameEl, 'rotationY', {
        duration: 0.45,
        ease: 'power2.out',
      });
      const rotXTo = gsap.quickTo(frameEl, 'rotationX', {
        duration: 0.45,
        ease: 'power2.out',
      });
      const frameYTo = gsap.quickTo(frameEl, 'y', {
        duration: 0.45,
        ease: 'power2.out',
      });
      const imgXTo = gsap.quickTo(imageEl, 'x', {
        duration: 0.55,
        ease: 'power2.out',
      });
      const imgYTo = gsap.quickTo(imageEl, 'y', {
        duration: 0.55,
        ease: 'power2.out',
      });

      if (!contextSafe) {
        return undefined;
      }

      const onPointerMove = contextSafe((event: PointerEvent) => {
        if (event.pointerType === 'touch') {
          return;
        }
        const rect = frameEl.getBoundingClientRect();
        const relX = (event.clientX - rect.left) / rect.width - 0.5;
        const relY = (event.clientY - rect.top) / rect.height - 0.5;

        // Subtle, controlled 3D tilt (clamped within ±3.6 deg to avoid dizziness)
        rotYTo(relX * 7.2);
        rotXTo(-relY * 7.2);
        frameYTo(-6);

        imgXTo(-relX * 6);
        imgYTo(-relY * 6);
        gsap.to(imageEl, {
          scale: 1.032,
          duration: 0.5,
          ease: 'power2.out',
          overwrite: 'auto',
        });

        if (glazeEl) {
          gsap.to(glazeEl, {
            xPercent: relX * 18,
            yPercent: relY * 18,
            opacity: 0.92,
            duration: 0.45,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        }
      });

      const onPointerLeave = contextSafe(() => {
        rotYTo(0);
        rotXTo(0);
        frameYTo(0);
        imgXTo(0);
        imgYTo(0);

        gsap.to(imageEl, {
          scale: 1,
          duration: 0.6,
          ease: 'power3.out',
          overwrite: 'auto',
        });

        if (glazeEl) {
          gsap.to(glazeEl, {
            xPercent: 0,
            yPercent: 0,
            opacity: 0.45,
            duration: 0.6,
            ease: 'power3.out',
            overwrite: 'auto',
          });
        }
      });

      frameEl.addEventListener('pointermove', onPointerMove);
      frameEl.addEventListener('pointerleave', onPointerLeave);

      return () => {
        frameEl.removeEventListener('pointermove', onPointerMove);
        frameEl.removeEventListener('pointerleave', onPointerLeave);
      };
    },
    { scope: rootRef, dependencies: [isReducedMotion] }
  );

  const isAiArt = artwork.category === ARTWORK_CATEGORIES.AI_ART;

  return (
    <article
      ref={rootRef}
      className={styles.frameArticle}
      data-variant={artwork.frameVariant}
      data-category={artwork.category}
      style={
        {
          '--artwork-tint': artwork.image.dominantTint,
          '--artwork-aspect': `${artwork.image.width} / ${artwork.image.height}`,
        } as React.CSSProperties
      }
    >
      <div className={styles.perspectiveStage}>
        <div
          ref={frameBodyRef}
          role={onSelect ? 'button' : undefined}
          tabIndex={onSelect ? 0 : undefined}
          aria-label={`${artwork.title} (${artwork.categoryBadge})`}
          className={styles.outerBevelFrame}
          onClick={() => onSelect?.(artwork)}
          onKeyDown={(e) => {
            if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              onSelect(artwork);
            }
          }}
        >
          {/* Ambient back-glow matching artwork dominant tint */}
          <div className={styles.ambientAura} aria-hidden="true" />

          {/* Layer 2: Matboard Passepartout (Ivory / Pearl Inner Mat) */}
          <div className={styles.matboardPassepartout}>
            {/* Layer 3: Canvas Viewport locked to intrinsic aspect-ratio */}
            <div className={styles.canvasViewport}>
              <div ref={imageWrapRef} className={styles.imageMotionWrap}>
                {!showFallbackPlate ? (
                  <img
                    src={artwork.image.display}
                    alt={`${artwork.title} — ${artwork.subtitle}`}
                    width={artwork.image.width}
                    height={artwork.image.height}
                    decoding="async"
                    {...(priority
                      ? { fetchPriority: 'high' as const }
                      : { loading: 'lazy' as const })}
                    className={`${styles.artworkImage} ${
                      imgLoaded ? styles.artworkImageLoaded : ''
                    }`}
                    onLoad={() => setImgLoaded(true)}
                    onError={() => setImgFailed(true)}
                  />
                ) : (
                  <div
                    className={styles.fallbackArchivePlate}
                    role="img"
                    aria-label={`${artwork.title} archive placeholder plate`}
                  >
                    <div className={styles.fallbackArchGraphic} aria-hidden="true" />
                    <span className={styles.fallbackCode}>
                      {artwork.catalogNumber} · ARCHIVE PLATE
                    </span>
                    <strong className={styles.fallbackTitle}>
                      {artwork.title}
                    </strong>
                    <span className={styles.fallbackHint}>
                      Image resource offline or awaiting file in public/artworks/
                    </span>
                  </div>
                )}
              </div>

              {/* Subtle Glass Refraction Glaze */}
              <div
                ref={glazeRef}
                className={styles.refractionGlaze}
                aria-hidden="true"
              />

              {/* Top-left Explicit Placeholder Status Pill */}
              {artwork.isPlaceholder && (
                <span className={styles.placeholderBadge}>
                  Placeholder · {artwork.aspectRatio}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Museum Tombstone Caption */}
      <footer className={styles.tombstoneCaption}>
        <div className={styles.captionHeaderRow}>
          <span className={styles.catalogIndex}>{artwork.catalogNumber}</span>
          <span
            className={`${styles.categoryPill} ${
              isAiArt ? styles.categoryPillAi : styles.categoryPillPhoto
            }`}
          >
            {artwork.categoryBadge}
          </span>
        </div>

        <div className={styles.captionTitleRow}>
          <h3 className={styles.artworkTitle}>{artwork.title}</h3>
          <span className={styles.artworkDate}>{artwork.createdAt}</span>
        </div>

        <p className={styles.artworkSubtitle}>{artwork.subtitle}</p>

        <div className={styles.captionMetaRow}>
          {artwork.aiMeta && (
            <span>
              {artwork.aiMeta.themeTag} · {artwork.aiMeta.aspectSpec}
            </span>
          )}
          {artwork.photoMeta && (
            <span>
              {artwork.photoMeta.location} · {artwork.photoMeta.lensOrFocal}
            </span>
          )}
        </div>
      </footer>
    </article>
  );
}
