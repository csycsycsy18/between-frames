import { useCallback, useMemo, useRef, useState } from 'react';
import type {
  CSSProperties,
  KeyboardEvent,
  MouseEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  ARTWORK_CATEGORIES,
  type ArtworkItem,
} from '../../types/gallery';
import { useArtworkFrameGyroscope } from '../../hooks/useGyroscopeParallax';
import { resolveArtworkAlt, resolveArtworkArchive } from '../../utils/imageAssets';
import styles from './ArtworkFrame.module.css';

function FrameExpandSvgIcon() {
  return (
    <svg
      className={styles.frameExpandIcon}
      width="11"
      height="11"
      viewBox="0 0 12 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M7.25 1.75H10.25V4.75M10.25 1.75L6.5 5.5M4.75 10.25H1.75V7.25M1.75 10.25L5.5 6.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export interface ArtworkFrameProps {
  artwork: ArtworkItem;
  /** Elevate loading priority for the Hero LCP artwork */
  priority?: boolean;
  /** Respect user/system reduced motion state */
  isReducedMotion?: boolean;
  /** Optional toggle to test missing/broken image fallback rendering */
  simulateImageError?: boolean;
  /** Optional handler to open the fullscreen ArtworkViewer via GSAP Flip */
  onSelect?: (artwork: ArtworkItem, triggerEl?: HTMLElement | null) => void;
}

function getSelectedTextWithin(container: HTMLElement | null): string {
  if (!container || typeof window === 'undefined') {
    return '';
  }
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
    return '';
  }
  const anchorNode = selection.anchorNode;
  const focusNode = selection.focusNode;
  const isInside =
    (anchorNode !== null && container.contains(anchorNode)) ||
    (focusNode !== null && container.contains(focusNode));
  if (!isInside) {
    return '';
  }
  return selection.toString().trim();
}

export function ArtworkFrame({
  artwork,
  priority = false,
  isReducedMotion = false,
  simulateImageError = false,
  onSelect,
}: ArtworkFrameProps) {
  const rootRef = useRef<HTMLElement>(null);
  const outerAnchorRef = useRef<HTMLDivElement>(null);
  const perspectiveStageRef = useRef<HTMLDivElement>(null);
  const hoverTiltStageRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLSpanElement>(null);
  const flipperRef = useRef<HTMLDivElement>(null);
  const frontTriggerRef = useRef<HTMLDivElement>(null);
  const backSurfaceRef = useRef<HTMLDivElement>(null);
  const backScrollRef = useRef<HTMLDivElement>(null);
  const imageWrapRef = useRef<HTMLDivElement>(null);
  const glazeRef = useRef<HTMLDivElement>(null);

  // Guard only against synthetic duplicate click events (<45ms) while allowing rapid mid-flight flip reversals
  const lastFlipTimeRef = useRef(0);

  // Track backface pointer & scroll gesture so scrolling or long-press text selection never triggers a flip
  const backGestureRef = useRef({
    startX: 0,
    startY: 0,
    startTime: 0,
    startScrollTop: 0,
    didMove: false,
    didScroll: false,
    selectionBeforeDown: '',
  });

  const [isFlipped, setIsFlipped] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [prevArtworkId, setPrevArtworkId] = useState(artwork.id);
  const imageSources = artwork.image.display + '\0' + (artwork.image.srcSet ?? '');
  const [prevImageSources, setPrevImageSources] = useState(imageSources);
  const imageSizes = /[\t\n\f\r ][1-9]\d*w[\t\n\f\r ]*(?:,|$)/u.test(artwork.image.srcSet ?? '')
    ? (priority ? '' : 'auto, ') + '(max-width: 767px) 100vw, 50vw'
    : undefined;

  if (artwork.id !== prevArtworkId) {
    setPrevArtworkId(artwork.id);
    setIsFlipped(false);
  }

  if (imageSources !== prevImageSources) {
    setPrevImageSources(imageSources);
    setImgFailed(false);
    setImgLoaded(false);
  }

  const showFallbackPlate = simulateImageError || imgFailed;

  const archive = useMemo(() => resolveArtworkArchive(artwork), [artwork]);

  const handleFlipToBack = (viaKeyboard = false) => {
    if (isFlipped) {
      return;
    }
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastFlipTimeRef.current < 45) {
      return;
    }
    lastFlipTimeRef.current = now;

    setIsFlipped(true);
    if (viaKeyboard) {
      requestAnimationFrame(() => {
        backSurfaceRef.current?.focus({ preventScroll: true });
      });
    } else if (
      typeof document !== 'undefined' &&
      frontTriggerRef.current?.contains(document.activeElement)
    ) {
      (document.activeElement as HTMLElement | null)?.blur?.();
    }
  };

  const handleFlipToFront = (viaKeyboard = false) => {
    if (!isFlipped) {
      return;
    }
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastFlipTimeRef.current < 45) {
      return;
    }
    lastFlipTimeRef.current = now;

    // Clear any accidental double-tap word highlight inside the backface when flipping back to front
    if (getSelectedTextWithin(backSurfaceRef.current).length > 0) {
      window.getSelection()?.removeAllRanges();
    }

    setIsFlipped(false);
    if (viaKeyboard) {
      requestAnimationFrame(() => {
        frontTriggerRef.current?.focus({ preventScroll: true });
      });
    } else if (
      typeof document !== 'undefined' &&
      backSurfaceRef.current?.contains(document.activeElement)
    ) {
      (document.activeElement as HTMLElement | null)?.blur?.();
    }
  };

  const handleExpandViewer = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onSelect?.(artwork, event.currentTarget);
  };

  const handleFrontRailClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (
      target?.closest(
        'button, a, input, textarea, select, [data-no-flip="true"]'
      )
    ) {
      return;
    }
    handleFlipToBack(event.detail === 0);
  };

  const handleFrontClick = (event: MouseEvent<HTMLDivElement>) => {
    handleFlipToBack(event.detail === 0);
  };

  const handleFrontKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleFlipToBack(true);
    }
  };

  const handleBackPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    backGestureRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      startTime: now,
      startScrollTop: backScrollRef.current?.scrollTop ?? 0,
      didMove: false,
      didScroll: false,
      selectionBeforeDown: getSelectedTextWithin(backSurfaceRef.current),
    };
  };

  const handleBackPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const { startX, startY, didMove } = backGestureRef.current;
    // Use 14px mobile touch slop so natural finger roll on high-DPI phones is not treated as a drag
    if (!didMove && Math.hypot(event.clientX - startX, event.clientY - startY) > 14) {
      backGestureRef.current.didMove = true;
    }
  };

  const handleBackPointerCancel = () => {
    backGestureRef.current.didMove = true;
  };

  const handleBackScroll = () => {
    backGestureRef.current.didScroll = true;
  };

  const handleBackSurfaceClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!isFlipped) {
      return;
    }

    // 1. Ignore clicks on interactive controls or links inside the backface
    const target = event.target as HTMLElement | null;
    if (
      target?.closest(
        'button, a, input, textarea, select, [data-no-flip="true"]'
      )
    ) {
      return;
    }

    // 2. Ignore if the pointer dragged or the backface content scrolled during the gesture
    const currentScrollTop = backScrollRef.current?.scrollTop ?? 0;
    if (
      backGestureRef.current.didMove ||
      backGestureRef.current.didScroll ||
      Math.abs(currentScrollTop - backGestureRef.current.startScrollTop) > 4
    ) {
      return;
    }

    // 3. Preserve intentional long-press text selection (e.g. highlighting/copying a Prompt or story on mobile)
    // while allowing short taps (<420ms) to always flip back even if rapid tapping triggered browser double-tap word selection
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const pressDuration =
      backGestureRef.current.startTime > 0
        ? now - backGestureRef.current.startTime
        : 0;
    const selectedInBack = getSelectedTextWithin(backSurfaceRef.current);
    if (pressDuration >= 420 && selectedInBack.length > 0) {
      return;
    }

    handleFlipToFront(false);
  };

  const handleBackKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!isFlipped) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      handleFlipToFront(true);
      return;
    }
    if (
      (event.key === 'Enter' || event.key === ' ') &&
      event.target === event.currentTarget
    ) {
      event.preventDefault();
      handleFlipToFront(true);
    }
  };

  // 1. Desktop Hover 3D Tilt (±4.8deg) — automatically paused and reset when flipped
  useGSAP(
    () => {
      const stageEl = perspectiveStageRef.current;
      const tiltEl = hoverTiltStageRef.current;
      const imageEl = imageWrapRef.current;
      const glazeEl = glazeRef.current;

      if (!stageEl || !tiltEl || !imageEl) {
        return undefined;
      }

      const resetLight = () => {
        tiltEl.style.removeProperty('--rim-x');
        tiltEl.style.removeProperty('--rim-y');
      };
      const resetTransforms = () => {
        resetLight();
        gsap.set(tiltEl, {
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

      if (isReducedMotion || isFlipped) {
        resetTransforms();
        return undefined;
      }

      const mm = gsap.matchMedia();

      mm.add(
        '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
        () => {
          if (isReducedMotion || isFlipped) {
            resetTransforms();
            return undefined;
          }

          let cachedStageRect: DOMRect | null = null;

          const rotYTo = gsap.quickTo(tiltEl, 'rotationY', {
            duration: 0.45,
            ease: 'power2.out',
          });
          const rotXTo = gsap.quickTo(tiltEl, 'rotationX', {
            duration: 0.45,
            ease: 'power2.out',
          });
          const frameYTo = gsap.quickTo(tiltEl, 'y', {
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
            tiltEl.style.setProperty('--rim-x', String(-relX * 6));
            tiltEl.style.setProperty('--rim-y', String(-relY * 6));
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
            resetLight();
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

          tiltEl.addEventListener('pointerenter', onPointerEnter);
          tiltEl.addEventListener('pointermove', onPointerMove);
          tiltEl.addEventListener('pointerleave', onPointerLeave);

          return () => {
            resetLight();
            tiltEl.removeEventListener('pointerenter', onPointerEnter);
            tiltEl.removeEventListener('pointermove', onPointerMove);
            tiltEl.removeEventListener('pointerleave', onPointerLeave);
          };
        }
      );

      return () => {
        mm.revert();
      };
    },
    { scope: rootRef, dependencies: [isReducedMotion, isFlipped] }
  );

  // 1b. Mobile / Tablet Gyroscope Spatial Parallax (±4.2deg max, paused when flipped or reduced motion)
  const gyroQuickToRef = useRef<{
    rotYTo: gsap.QuickToFunc;
    rotXTo: gsap.QuickToFunc;
    frameYTo: gsap.QuickToFunc;
    imgXTo: gsap.QuickToFunc;
    imgYTo: gsap.QuickToFunc;
    imgScaleTo: gsap.QuickToFunc;
    glazeXPercentTo: gsap.QuickToFunc | null;
    glazeYPercentTo: gsap.QuickToFunc | null;
    glazeOpacityTo: gsap.QuickToFunc | null;
  } | null>(null);

  useGSAP(
    () => {
      const tiltEl = hoverTiltStageRef.current;
      const imageEl = imageWrapRef.current;
      const glazeEl = glazeRef.current;

      if (!tiltEl || !imageEl || isReducedMotion || isFlipped) {
        gyroQuickToRef.current = null;
        return undefined;
      }

      gyroQuickToRef.current = {
        rotYTo: gsap.quickTo(tiltEl, 'rotationY', {
          duration: 0.38,
          ease: 'power2.out',
        }),
        rotXTo: gsap.quickTo(tiltEl, 'rotationX', {
          duration: 0.38,
          ease: 'power2.out',
        }),
        frameYTo: gsap.quickTo(tiltEl, 'y', {
          duration: 0.38,
          ease: 'power2.out',
        }),
        imgXTo: gsap.quickTo(imageEl, 'x', {
          duration: 0.45,
          ease: 'power2.out',
        }),
        imgYTo: gsap.quickTo(imageEl, 'y', {
          duration: 0.45,
          ease: 'power2.out',
        }),
        imgScaleTo: gsap.quickTo(imageEl, 'scale', {
          duration: 0.45,
          ease: 'power2.out',
        }),
        glazeXPercentTo: glazeEl
          ? gsap.quickTo(glazeEl, 'xPercent', {
              duration: 0.38,
              ease: 'power2.out',
            })
          : null,
        glazeYPercentTo: glazeEl
          ? gsap.quickTo(glazeEl, 'yPercent', {
              duration: 0.38,
              ease: 'power2.out',
            })
          : null,
        glazeOpacityTo: glazeEl
          ? gsap.quickTo(glazeEl, 'opacity', {
              duration: 0.38,
              ease: 'power2.out',
            })
          : null,
      };

      return () => {
        gyroQuickToRef.current = null;
      };
    },
    { scope: rootRef, dependencies: [isReducedMotion, isFlipped] }
  );

  const handleGyroTilt = useCallback((relX: number, relY: number) => {
    const q = gyroQuickToRef.current;
    if (!q) {
      return;
    }
    const clampedX = gsap.utils.clamp(-0.5, 0.5, relX);
    const clampedY = gsap.utils.clamp(-0.5, 0.5, relY);

    // Strictly clamped within ±4.2deg (below AGENTS.md ±4.8deg / ±5deg ceiling)
    q.rotYTo(clampedX * 8.4);
    q.rotXTo(-clampedY * 8.4);
    q.frameYTo(-4);

    q.imgXTo(-clampedX * 6.5);
    q.imgYTo(-clampedY * 6.5);
    q.imgScaleTo(1.024);

    q.glazeXPercentTo?.(clampedX * 15);
    q.glazeYPercentTo?.(clampedY * 15);
    q.glazeOpacityTo?.(0.84);
  }, []);

  const handleGyroReset = useCallback(() => {
    const q = gyroQuickToRef.current;
    if (q) {
      q.rotYTo(0);
      q.rotXTo(0);
      q.frameYTo(0);
      q.imgXTo(0);
      q.imgYTo(0);
      q.imgScaleTo(1);
      q.glazeXPercentTo?.(0);
      q.glazeYPercentTo?.(0);
      q.glazeOpacityTo?.(0.45);
      return;
    }
    if (hoverTiltStageRef.current) {
      gsap.set(hoverTiltStageRef.current, {
        rotationX: 0,
        rotationY: 0,
        y: 0,
        clearProps: 'transform',
      });
    }
    if (imageWrapRef.current) {
      gsap.set(imageWrapRef.current, {
        scale: 1,
        x: 0,
        y: 0,
        clearProps: 'transform',
      });
    }
    if (glazeRef.current) {
      gsap.set(glazeRef.current, {
        xPercent: 0,
        yPercent: 0,
        opacity: 0.45,
      });
    }
  }, []);

  useArtworkFrameGyroscope({
    stageRef: rootRef,
    isFlipped,
    isReducedMotion,
    onTilt: handleGyroTilt,
    onReset: handleGyroReset,
  });

  // 2. Dual-Sided 180deg Y-Axis Flip Animation (bypassed in Reduced Motion)
  useGSAP(
    () => {
      const flipperEl = flipperRef.current;
      const shadow = shadowRef.current;
      if (!flipperEl || !shadow) {
        return;
      }

      if (isReducedMotion) {
        shadow.style.removeProperty('opacity');
        shadow.style.removeProperty('transform');
        gsap.killTweensOf(flipperEl);
        gsap.set(flipperEl, {
          rotationY: 0,
          z: 0,
          clearProps: 'transform',
        });
        return;
      }

      const targetAngle = isFlipped ? 180 : 0;
      const angle = () => Number(gsap.getProperty(flipperEl, 'rotationY'));
      if (angle() === targetAngle) {
        gsap.killTweensOf(flipperEl, 'rotationY');
        return;
      }
      gsap.to(flipperEl, {
        rotationY: targetAngle,
        onUpdate: () => {
          const breadth = Math.abs(Math.cos(angle() * Math.PI / 180));
          shadow.style.transform = `translateY(7px) scaleX(${0.09 + 0.91 * breadth})`;
          shadow.style.opacity = String(0.045 + 0.125 * breadth);
        },
        duration: 0.58,
        ease: 'power3.out',
        overwrite: true,
      });
    },
    { scope: rootRef, dependencies: [isFlipped, isReducedMotion] }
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
        } as CSSProperties
      }
    >
      {/* Non-rotating outer geometric anchor for GSAP Flip measurements */}
      <div
        ref={outerAnchorRef}
        className={styles.frameViewportAnchor}
        data-artwork-frame-id={artwork.id}
      >
        <span ref={shadowRef} className={styles.wallShadow} aria-hidden="true" />
        <div ref={perspectiveStageRef} className={styles.perspectiveStage}>
          <div ref={hoverTiltStageRef} className={styles.hoverTiltStage}>
            <div
              ref={flipperRef}
              className={styles.frameFlipper}
              data-flipped={isFlipped ? 'true' : 'false'}
              data-reduced-motion={isReducedMotion ? 'true' : 'false'}
            >
              {/* ============================================================
                  FRONT FACE: Sculpted Pearl Bevel + Top Rail + Matboard + Plate
                  Single-click anywhere on front body flips 180deg to back.
                  ============================================================ */}
              <div
                className={`${styles.outerBevelFrame} ${styles.frameFaceFront}`}
                inert={isFlipped ? true : undefined}
                aria-hidden={isFlipped}
              >
                <div className={styles.ambientAura} aria-hidden="true" />

                <div className={styles.frontFrameSurface}>
                  {/* Unified Frame Top Rail (Outside Artwork Canvas, Identical to Back) */}
                  <div
                    className={styles.frameTopRail}
                    onClick={handleFrontRailClick}
                  >
                    <div className={styles.frameTopRailMeta}>
                      <span className={styles.frameTopRailCode}>
                        {artwork.catalogNumber}
                      </span>
                      {artwork.isPlaceholder && (
                        <span className={styles.placeholderBadge}>
                          Placeholder · {artwork.aspectRatio}
                        </span>
                      )}
                    </div>

                    {onSelect && (
                      <div className={styles.frameTopRailActions}>
                        <button
                          type="button"
                          tabIndex={isFlipped ? -1 : 0}
                          className={styles.frameExpandBtn}
                          aria-label={`Expand ${artwork.title} in fullscreen viewer`}
                          title="Expand in Fullscreen Viewer"
                          onClick={handleExpandViewer}
                        >
                          <FrameExpandSvgIcon />
                          <span className={styles.frameExpandLabel}>
                            Expand
                          </span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Primary Front Matboard & Pure Unobstructed Canvas Surface */}
                  <div
                    ref={frontTriggerRef}
                    role="button"
                    tabIndex={isFlipped ? -1 : 0}
                    aria-expanded={isFlipped}
                    aria-label={`${artwork.title} (${artwork.categoryBadge}) — Click or press Enter to flip frame to creation archive`}
                    className={`${styles.matboardPassepartout} ${styles.frameFrontTrigger}`}
                    onClick={handleFrontClick}
                    onKeyDown={handleFrontKeyDown}
                  >
                    <div className={styles.canvasViewport}>
                      <div ref={imageWrapRef} className={styles.imageMotionWrap}>
                        {!showFallbackPlate ? (
                          <img
                            key={imageSources}
                            src={artwork.image.display}
                            srcSet={artwork.image.srcSet}
                            sizes={imageSizes}
                            alt={resolveArtworkAlt(artwork)}
                            width={artwork.image.width}
                            height={artwork.image.height}
                            draggable={false}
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
                            <div
                              className={styles.fallbackArchGraphic}
                              aria-hidden="true"
                            />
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
                    </div>
                  </div>
                </div>
              </div>

              {/* ============================================================
                  BACK FACE: Symmetrical Pearl White Archival Dossier Card
                  Single-click anywhere on back face flips back to front (0deg),
                  while scrolling text or selecting Prompt text is protected.
                  ============================================================ */}
              <div
                className={`${styles.outerBevelFrame} ${styles.frameFaceBack}`}
                inert={!isFlipped ? true : undefined}
                aria-hidden={!isFlipped}
              >
                <div
                  ref={backSurfaceRef}
                  role="group"
                  tabIndex={isFlipped ? 0 : -1}
                  aria-label={`Creation archive for ${artwork.title} — Click or press Enter, Space, or Escape to flip back to artwork`}
                  className={styles.backArchiveMatboard}
                  onPointerDown={handleBackPointerDown}
                  onPointerMove={handleBackPointerMove}
                  onPointerCancel={handleBackPointerCancel}
                  onClick={handleBackSurfaceClick}
                  onKeyDown={handleBackKeyDown}
                >
                  {/* Unified Frame Top Rail (Identical Position, Size & Style to Front) */}
                  <div className={styles.frameTopRail}>
                    <div className={styles.frameTopRailMeta}>
                      <span className={styles.frameTopRailCode}>
                        ARCHIVE · {artwork.catalogNumber}
                      </span>
                    </div>
                    {onSelect && (
                      <div className={styles.frameTopRailActions}>
                        <button
                          type="button"
                          tabIndex={isFlipped ? 0 : -1}
                          className={styles.frameExpandBtn}
                          aria-label={`Expand ${artwork.title} in fullscreen viewer`}
                          title="Expand in Fullscreen Viewer"
                          onClick={handleExpandViewer}
                        >
                          <FrameExpandSvgIcon />
                          <span className={styles.frameExpandLabel}>
                            Expand
                          </span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Scrollable Archival Body (Keyboard Scrollable & Text Selection Safe) */}
                  <div
                    ref={backScrollRef}
                    tabIndex={0}
                    role="region"
                    aria-label={`${artwork.title} scrollable creation archive`}
                    className={styles.backScrollBody}
                    onScroll={handleBackScroll}
                  >
                    <div className={styles.backTitleGroup}>
                      <h4 className={styles.backTitle}>{artwork.title}</h4>
                      <p className={styles.backSubtitle}>
                        {artwork.subtitle} · {artwork.createdAt}
                      </p>
                    </div>

                    {/* Primary Narrative / Story / Note */}
                    <div className={styles.backSectionBlock}>
                      <span className={styles.backSectionLabel}>
                        {archive.primaryNarrativeLabel}
                      </span>
                      <p className={styles.backNarrativeText}>
                        {archive.primaryNarrative}
                      </p>
                    </div>

                    {archive.secondaryNote && (
                      <div className={styles.backSectionBlock}>
                        <span className={styles.backSectionLabel}>
                          {archive.secondaryNoteLabel}
                        </span>
                        <p className={styles.backNarrativeText}>
                          {archive.secondaryNote}
                        </p>
                      </div>
                    )}

                    {/* Technical Parameters Grid */}
                    {archive.specRows.length > 0 && (
                      <div className={styles.backSectionBlock}>
                        <span className={styles.backSectionLabel}>
                          {archive.isAiArt
                            ? 'Synthesis Parameters'
                            : 'Optical & Exposure Record'}
                        </span>
                        <div className={styles.backSpecGrid}>
                          {archive.specRows.map((row) => (
                            <div
                              key={row.label}
                              className={styles.backSpecCell}
                            >
                              <span className={styles.backSpecKey}>
                                {row.label}
                              </span>
                              <span className={styles.backSpecVal}>
                                {row.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* NovelAI Prompt / Selective Disclosure Section */}
                    {archive.isAiArt &&
                      (archive.publicPrompt || archive.isPromptRestricted) && (
                        <div className={styles.backSectionBlock}>
                          <span className={styles.backSectionLabel}>
                            Prompt Archive
                          </span>
                          {archive.publicPrompt ? (
                            <p className={styles.backPromptBox}>
                              {archive.publicPrompt}
                            </p>
                          ) : (
                            <p
                              className={`${styles.backPromptBox} ${styles.backPromptBoxMuted}`}
                            >
                              Prompt string archived privately by the curator
                              (selective disclosure enabled).
                            </p>
                          )}
                        </div>
                      )}

                    {archive.isAiArt && archive.publicNegativePrompt && (
                      <div className={styles.backSectionBlock}>
                        <span className={styles.backSectionLabel}>
                          Undesired Tags (Negative Prompt)
                        </span>
                        <p className={styles.backPromptBox}>
                          {archive.publicNegativePrompt}
                        </p>
                      </div>
                    )}

                    {!archive.hasDetailedMeta && (
                      <p className={styles.backArchivalNotice}>
                        Detailed technical parameters archived privately by the
                        curator.
                      </p>
                    )}

                    {archive.isPlaceholder && (
                      <p className={styles.backArchivalNotice}>
                        示例作品
                      </p>
                    )}
                  </div>
                </div>
              </div>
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
          <span>{aiMetaSummary || photoMetaSummary || artwork.aspectRatio}</span>
          <span>{artwork.aspectRatio}</span>
        </div>
      </footer>
    </article>
  );
}
