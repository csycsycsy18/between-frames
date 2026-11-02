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
  const perspectiveStageRef = useRef<HTMLDivElement>(null);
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
    () => {
      const stageEl = perspectiveStageRef.current;
      const frameEl = frameBodyRef.current;
      const imageEl = imageWrapRef.current;
      const glazeEl = glazeRef.current;

      if (!stageEl || !frameEl || !imageEl) {
        return undefined;
      }

      const resetTransforms = () => {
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
        if (glazeEl) {
          gsap.set(glazeEl, {
            xPercent: 0,
            yPercent: 0,
            opacity: 0.45,
          });
        }
      };

      if (isReducedMotion) {
        resetTransforms();
        return undefined;
      }

      const mm = gsap.matchMedia();

      mm.add(
        '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
        () => {
          if (isReducedMotion) {
            resetTransforms();
            return undefined;
          }

          let cachedStageRect: DOMRect | null = null;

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
          const imgScaleTo = gsap.quickTo(imageEl, 'scale', {
            duration: 0.5,
            ease: 'power2.out',
          });

          const glazeXPercentTo = glazeEl
            ? gsap.quickTo(glazeEl, 'xPercent', {
                duration: 0.45,
                ease: 'power2.out',
              })
            : null;
          const glazeYPercentTo = glazeEl
            ? gsap.quickTo(glazeEl, 'yPercent', {
                duration: 0.45,
                ease: 'power2.out',
              })
            : null;
          const glazeOpacityTo = glazeEl
            ? gsap.quickTo(glazeEl, 'opacity', {
                duration: 0.45,
                ease: 'power2.out',
              })
            : null;

          const onPointerEnter = (event: PointerEvent) => {
            if (event.pointerType === 'touch') {
              return;
            }
            // Cache stationary perspectiveStage dimensions on enter
            cachedStageRect = stageEl.getBoundingClientRect();
          };

          const onPointerMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch') {
              return;
            }
            const rect =
              cachedStageRect ??
              (cachedStageRect = stageEl.getBoundingClientRect());
            if (rect.width === 0 || rect.height === 0) {
              return;
            }

            const relX = gsap.utils.clamp(
              -0.5,
              0.5,
              (event.clientX - rect.left) / rect.width - 0.5
            );
            const relY = gsap.utils.clamp(
              -0.5,
              0.5,
              (event.clientY - rect.top) / rect.height - 0.5
            );

            // Subtle, controlled 3D tilt (clamped within ±4.8 deg to avoid dizziness)
            rotYTo(relX * 9.6);
            rotXTo(-relY * 9.6);
            frameYTo(-7);

            imgXTo(-relX * 8);
            imgYTo(-relY * 8);
            imgScaleTo(1.032);

            glazeXPercentTo?.(relX * 18);
            glazeYPercentTo?.(relY * 18);
            glazeOpacityTo?.(0.92);
          };

          const onPointerLeave = () => {
            cachedStageRect = null;
            rotYTo(0);
            rotXTo(0);
            frameYTo(0);
            imgXTo(0);
            imgYTo(0);
            imgScaleTo(1);

            glazeXPercentTo?.(0);
            glazeYPercentTo?.(0);
            glazeOpacityTo?.(0.45);
          };

          frameEl.addEventListener('pointerenter', onPointerEnter);
          frameEl.addEventListener('pointermove', onPointerMove);
          frameEl.addEventListener('pointerleave', onPointerLeave);

          return () => {
            frameEl.removeEventListener('pointerenter', onPointerEnter);
            frameEl.removeEventListener('pointermove', onPointerMove);
            frameEl.removeEventListener('pointerleave', onPointerLeave);
          };
        }
      );

      return () => {
        mm.revert();
      };
    },
    { scope: rootRef, dependencies: [isReducedMotion] }
  );

  const isAiArt = artwork.category === ARTWORK_CATEGORIES.AI_ART;
  const aiMetaSummary = artwork.aiMeta
    ? [artwork.aiMeta.themeTag, artwork.aiMeta.aspectSpec]
        .filter(Boolean)
        .join(' · ')
    : '';
  const photoFocalSummary = artwork.photoMeta
    ? (artwork.photoMeta.lensOrFocal ??
      [
        artwork.photoMeta.focalLength,
        artwork.photoMeta.aperture,
        artwork.photoMeta.shutterSpeed,
      ]
        .filter(Boolean)
        .join(' · '))
    : '';
  const photoMetaSummary = artwork.photoMeta
    ? [
        artwork.photoMeta.location,
        photoFocalSummary || artwork.photoMeta.camera,
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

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
      <div ref={perspectiveStageRef} className={styles.perspectiveStage}>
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
                      ? {
                          loading: 'eager' as const,
                          fetchPriority: 'high' as const,
                        }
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
                      Archive Plate Preparing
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

        {(aiMetaSummary || photoMetaSummary) && (
          <div className={styles.captionMetaRow}>
            {aiMetaSummary && <span>{aiMetaSummary}</span>}
            {photoMetaSummary && <span>{photoMetaSummary}</span>}
          </div>
        )}
      </footer>
    </article>
  );
}
