import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type {
  CSSProperties,
  KeyboardEvent,
  MouseEvent,
  PointerEvent as ReactPointerEvent,
  SyntheticEvent,
  TouchEvent,
} from 'react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { useGSAP } from '@gsap/react';
import {
  ARTWORK_CATEGORIES,
  type ArtworkItem,
} from '../../types/gallery';
import { formatArchiveNumber } from '../../data/artworks';
import { resolveArtworkArchive } from '../../utils/imageAssets';
import { ViewerImage } from './ViewerImage';
import styles from './ArtworkViewer.module.css';

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;

export interface ArtworkViewerProps {
  artwork: ArtworkItem | null;
  isCover: boolean;
  activeIndex: number;
  totalCount: number;
  isReducedMotion: boolean;
  onClose: () => void;
  onNext: () => void;
  onPrevious: () => void;
  getSourceAnchorElement: () => HTMLElement | null;
}

export function ArtworkViewer({
  isCover = false,
  artwork: requested,
  activeIndex: requestedIndex,
  totalCount,
  isReducedMotion,
  onClose,
  onNext,
  onPrevious,
  getSourceAnchorElement,
}: ArtworkViewerProps) {
  const canPage = !isCover && totalCount > 1;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const viewerFrameRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const topBarRef = useRef<HTMLElement>(null);
  const bottomBarRef = useRef<HTMLElement>(null);
  const dossierRef = useRef<HTMLElement>(null);
  const isClosingRef = useRef(false);
  const [presented, setPresented] = useState<{ artwork: ArtworkItem; index: number } | null>(null);
  if (!requested && presented) setPresented(null);
  if (requested && !presented) setPresented({ artwork: requested, index: requestedIndex });
  const artwork = requested ? presented?.artwork ?? requested : null;
  const activeIndex = artwork === requested ? requestedIndex : presented?.index ?? -1;

  // Keep the current plate, title and index together while preparing a new one.
  // A new selection or closing the dialog invalidates any late decode.
  useLayoutEffect(() => {
    if (!requested || requested === artwork) return;
    let current = true;
    async function prepare(next: ArtworkItem) {
      const urls = new Set([next.image.display, next.image.full].filter(Boolean));
      for (const url of urls) {
        if (!current) return;
        const image = new Image();
        image.src = url;
        try {
          await image.decode();
          break;
        } catch {
          // Try the other rendition. ViewerImage also handles an unavailable pair.
        }
      }
      if (current && !isClosingRef.current) setPresented({ artwork: next, index: requestedIndex });
    }
    void prepare(requested);
    return () => { current = false; };
  }, [requested, requestedIndex, artwork]);

  // Suppress backdrop click immediately after a drag gesture that crossed frame boundaries
  const suppressBackdropClickRef = useRef(false);

  // Pointer drag & touch gesture refs (only accessed in event handlers)
  const dragStateRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    originPanX: 0,
    originPanY: 0,
    moved: false,
  });

  const touchStateRef = useRef({
    mode: 'none' as 'none' | 'single' | 'pinch',
    startX: 0,
    startY: 0,
    originPanX: 0,
    originPanY: 0,
    pinchStartDist: 0,
    pinchStartZoom: 1,
    lastPinchOrZoomEndTime: 0,
  });

  const [isDossierOpen, setIsDossierOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState<number>(MIN_ZOOM);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [isDragging, setIsDragging] = useState(false);
  const [isPinching, setIsPinching] = useState(false);

  const [prevArtworkId, setPrevArtworkId] = useState<string | null>(
    artwork?.id ?? null
  );

  if ((artwork?.id ?? null) !== prevArtworkId) {
    setPrevArtworkId(artwork?.id ?? null);
    setZoomScale(MIN_ZOOM);
    setPanOffset({ x: 0, y: 0 });
    setIsDragging(false);
    setIsPinching(false);
  }

  const archive = useMemo(
    () => (artwork ? resolveArtworkArchive(artwork) : null),
    [artwork]
  );

  const clampPanOffset = useCallback(
    (nextX: number, nextY: number, targetScale: number) => {
      if (targetScale <= MIN_ZOOM + 0.005) {
        return { x: 0, y: 0 };
      }
      const viewportEl = viewportRef.current;
      const width = viewportEl?.clientWidth || 720;
      const height = viewportEl?.clientHeight || 640;
      const maxX = Math.max(0, (width * (targetScale - 1)) / 2);
      const maxY = Math.max(0, (height * (targetScale - 1)) / 2);

      return {
        x: gsap.utils.clamp(-maxX, maxX, nextX),
        y: gsap.utils.clamp(-maxY, maxY, nextY),
      };
    },
    []
  );

  const applyZoom = useCallback(
    (
       scaleOrUpdater: number | ((prev: number) => number),
       focalPoint?: { clientX: number; clientY: number }
    ) => {
      setZoomScale((prevScale) => {
        const nextScaleRaw =
          typeof scaleOrUpdater === 'function'
            ? scaleOrUpdater(prevScale)
            : scaleOrUpdater;
        const nextScale = Number(
          gsap.utils.clamp(MIN_ZOOM, MAX_ZOOM, nextScaleRaw).toFixed(2)
        );

        if (nextScale <= MIN_ZOOM + 0.005) {
          setPanOffset({ x: 0, y: 0 });
          return MIN_ZOOM;
        }

        setPanOffset((prevPan) => {
          if (focalPoint && viewportRef.current && prevScale > 0) {
            const rect = viewportRef.current.getBoundingClientRect();
            const relX = focalPoint.clientX - (rect.left + rect.width / 2);
            const relY = focalPoint.clientY - (rect.top + rect.height / 2);
            const ratio = nextScale / prevScale;
            const targetX = prevPan.x * ratio - relX * (ratio - 1);
            const targetY = prevPan.y * ratio - relY * (ratio - 1);
            return clampPanOffset(targetX, targetY, nextScale);
          }
          const ratio = prevScale > 0 ? nextScale / prevScale : 1;
          return clampPanOffset(
            prevPan.x * ratio,
            prevPan.y * ratio,
            nextScale
          );
        });
        return nextScale;
      });
    },
    [clampPanOffset]
  );

  const handleZoomIn = useCallback(() => {
    applyZoom((prev) => prev + ZOOM_STEP);
  }, [applyZoom]);

  const handleZoomOut = useCallback(() => {
    applyZoom((prev) => prev - ZOOM_STEP);
  }, [applyZoom]);

  const handleZoomReset = useCallback(() => {
    setZoomScale(MIN_ZOOM);
    setPanOffset({ x: 0, y: 0 });
    setIsDragging(false);
    setIsPinching(false);
  }, []);

  // [P1-1] Native non-passive wheel listener on viewportRef (handles mouse wheel & ctrlKey trackpad pinch)
  useEffect(() => {
    const viewportEl = viewportRef.current;
    if (!viewportEl || !artwork) {
      return undefined;
    }

    const handleNativeWheel = (event: globalThis.WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();

      // Trackpad pinch-to-zoom dispatches wheel events with ctrlKey === true
      const delta = event.ctrlKey
        ? gsap.utils.clamp(-0.4, 0.4, -event.deltaY * 0.015)
        : event.deltaY < 0
          ? 0.25
          : -0.25;

      applyZoom((prev) => prev + delta, {
        clientX: event.clientX,
        clientY: event.clientY,
      });
    };

    viewportEl.addEventListener('wheel', handleNativeWheel, {
      passive: false,
    });

    return () => {
      viewportEl.removeEventListener('wheel', handleNativeWheel);
    };
  }, [artwork, applyZoom]);

  const finalizeClose = useCallback(() => {
    isClosingRef.current = false;
    suppressBackdropClickRef.current = false;
    setZoomScale(MIN_ZOOM);
    setPanOffset({ x: 0, y: 0 });
    setIsDragging(false);
    setIsPinching(false);

    if (viewerFrameRef.current) {
      gsap.set(viewerFrameRef.current, { clearProps: 'all' });
    }
    const chromeNodes = [
      topBarRef.current,
      bottomBarRef.current,
      dossierRef.current,
    ].filter((el): el is HTMLElement => Boolean(el));
    if (chromeNodes.length > 0) {
      gsap.set(chromeNodes, { clearProps: 'all' });
    }
    const dialogEl = dialogRef.current;
    if (dialogEl?.open) {
      dialogEl.returnValue = '';
      dialogEl.close();
    }
    onClose();
  }, [onClose]);

  const handleRequestClose = useCallback(() => {
    if (isClosingRef.current || !artwork) {
      return;
    }
    isClosingRef.current = true;

    // Reset detail zoom to 1x immediately so GSAP Flip returns cleanly to the gallery frame
    setZoomScale(MIN_ZOOM);
    setPanOffset({ x: 0, y: 0 });
    setIsDragging(false);
    setIsPinching(false);

    if (isReducedMotion) {
      finalizeClose();
      return;
    }

    const stageFrameEl = viewerFrameRef.current;
    const sourceAnchorEl = getSourceAnchorElement();
    const chromeNodes = [
      topBarRef.current,
      bottomBarRef.current,
      dossierRef.current,
    ].filter((el): el is HTMLElement => Boolean(el));

    if (chromeNodes.length > 0) {
      gsap.to(chromeNodes, {
        autoAlpha: 0,
        y: 6,
        duration: 0.22,
        ease: 'power2.in',
        overwrite: 'auto',
      });
    }

    if (stageFrameEl && sourceAnchorEl) {
      const rect = sourceAnchorEl.getBoundingClientRect();
      const isVisibleInViewport =
        rect.width > 0 &&
        rect.height > 0 &&
        rect.bottom > 32 &&
        rect.top < window.innerHeight - 32;

      if (isVisibleInViewport) {
        if (sourceAnchorEl.dataset.artworkFrameId !== artwork.id) {
          // A different aspect ratio and a perspective-transformed opener need
          // the actual screen bounds. Keep the first frame of this animation
          // continuous even when the previous navigation tween is still running.
          const visible = stageFrameEl.getBoundingClientRect();
          Flip.killFlipsOf(stageFrameEl, false);
          gsap.killTweensOf(stageFrameEl);
          gsap.set(stageFrameEl, { clearProps: 'transform' });
          const rest = stageFrameEl.getBoundingClientRect();
          if (!rest.width || !rest.height) {
            finalizeClose();
            return;
          }
          const fit = (box: DOMRect) => ({
            x: box.left - rest.left, y: box.top - rest.top,
            scaleX: box.width / rest.width, scaleY: box.height / rest.height,
          });
          gsap.timeline({ onComplete: finalizeClose })
            .fromTo(stageFrameEl, { transformOrigin: '0 0', ...fit(visible) },
              { ...fit(rect), duration: 0.42, ease: 'power3.inOut' }, 0)
            .to(stageFrameEl, { opacity: 0, duration: 0.18 }, 0.24);
        } else {
          const tween = Flip.fit(stageFrameEl, sourceAnchorEl, {
            duration: 0.42, ease: 'power3.inOut', scale: true, onComplete: finalizeClose,
          });
          if (!tween) finalizeClose();
        }
        return;
      }
    }

    if (stageFrameEl) {
      gsap.to(stageFrameEl, {
        autoAlpha: 0,
        scale: 0.96,
        duration: 0.22,
        ease: 'power2.in',
        onComplete: finalizeClose,
      });
    } else {
      finalizeClose();
    }
  }, [artwork, finalizeClose, getSourceAnchorElement, isReducedMotion]);

  // Open & Artwork-Switch GSAP Flip / Crossfade Lifecycle
  useGSAP(
    () => {
      const dialogEl = dialogRef.current;
      const stageFrameEl = viewerFrameRef.current;
      if (!dialogEl) {
        return;
      }

      if (!artwork) {
        isClosingRef.current = false;
        if (dialogEl.open) {
          dialogEl.close();
        }
        return;
      }

      isClosingRef.current = false;
      const wasAlreadyOpen = dialogEl.open;

      if (!wasAlreadyOpen) {
        const sourceAnchorEl = getSourceAnchorElement();

        if (!isReducedMotion && sourceAnchorEl && stageFrameEl) {
          const sharedFlipId = `viewer-shared-${artwork.id}`;
          sourceAnchorEl.setAttribute('data-flip-id', sharedFlipId);
          stageFrameEl.setAttribute('data-flip-id', sharedFlipId);

          const flipState = Flip.getState(sourceAnchorEl);
          dialogEl.showModal();
          sourceAnchorEl.removeAttribute('data-flip-id');

          Flip.from(flipState, {
            targets: stageFrameEl,
            duration: 0.55,
            ease: 'expo.out',
            scale: true,
            clearProps: 'transform',
          });

          const chromeNodes = [topBarRef.current, bottomBarRef.current].filter(
            (el): el is HTMLElement => Boolean(el)
          );
          if (chromeNodes.length > 0) {
            gsap.fromTo(
              chromeNodes,
              { autoAlpha: 0, y: 10 },
              {
                autoAlpha: 1,
                y: 0,
                duration: 0.36,
                ease: 'power2.out',
                clearProps: 'transform,opacity,visibility',
              }
            );
          }
          return;
        }

        dialogEl.showModal();
        if (stageFrameEl) {
          gsap.set(stageFrameEl, { clearProps: 'all' });
        }
        return;
      }

      // Already open: switching between Prev / Next artwork
      if (stageFrameEl && !isReducedMotion) {
        gsap.fromTo(
          stageFrameEl,
          { autoAlpha: 0.86 },
          {
            autoAlpha: 1,
            duration: 0.14,
            ease: 'power2.out',
            overwrite: 'auto',
            clearProps: 'opacity,visibility',
          }
        );
      }
    },
    { scope: dialogRef, dependencies: [artwork?.id, isReducedMotion] }
  );

  const handleDialogCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    handleRequestClose();
  };

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (!artwork) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      if (isDossierOpen) {
        setIsDossierOpen(false);
        return;
      }
      handleRequestClose();
    } else if (event.key === 'ArrowRight' && canPage) {
      event.preventDefault();
      handleZoomReset();
      onNext();
    } else if (event.key === 'ArrowLeft' && canPage) {
      event.preventDefault();
      handleZoomReset();
      onPrevious();
    } else if (event.key === 'i' || event.key === 'I') {
      event.preventDefault();
      setIsDossierOpen((prev) => !prev);
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      handleZoomIn();
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      handleZoomOut();
    } else if (event.key === '0') {
      event.preventDefault();
      handleZoomReset();
    }
  };

  const handleBackdropClick = (event: MouseEvent<HTMLElement>) => {
    if (suppressBackdropClickRef.current) {
      suppressBackdropClickRef.current = false;
      return;
    }
    if (event.target === event.currentTarget) {
      handleRequestClose();
    }
  };

  // Double-Click Toggle Zoom (1x <-> 2x)
  const handleViewportDoubleClick = (event: MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (zoomScale > MIN_ZOOM + 0.05) {
      handleZoomReset();
    } else {
      applyZoom(2, {
        clientX: event.clientX,
        clientY: event.clientY,
      });
    }
  };

  // [P1-3] Pointer Events + setPointerCapture for Panning when Zoomed > 1x (Safe across frame boundaries)
  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (
      event.pointerType === 'touch' ||
      event.button !== 0 ||
      zoomScale <= MIN_ZOOM + 0.01
    ) {
      return;
    }
    event.preventDefault();
    suppressBackdropClickRef.current = false;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable in synthetic environments
    }
    dragStateRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originPanX: panOffset.x,
      originPanY: panOffset.y,
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (
      !dragStateRef.current.active ||
      dragStateRef.current.pointerId !== event.pointerId
    ) {
      return;
    }
    const dx = event.clientX - dragStateRef.current.startX;
    const dy = event.clientY - dragStateRef.current.startY;
    if (Math.hypot(dx, dy) > 3) {
      dragStateRef.current.moved = true;
    }
    setPanOffset(
      clampPanOffset(
        dragStateRef.current.originPanX + dx,
        dragStateRef.current.originPanY + dy,
        zoomScale
      )
    );
  };

  const handlePointerUpOrCancel = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    if (
      !dragStateRef.current.active ||
      dragStateRef.current.pointerId !== event.pointerId
    ) {
      return;
    }
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    if (dragStateRef.current.moved) {
      suppressBackdropClickRef.current = true;
      window.setTimeout(() => {
        suppressBackdropClickRef.current = false;
      }, 120);
    }

    dragStateRef.current.active = false;
    dragStateRef.current.pointerId = -1;
    setIsDragging(false);
  };

  // Mobile Touch: 2-Finger Pinch-to-Zoom + 1-Finger Pan (when zoomed) vs Swipe Navigation (when 1x)
  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length === 2) {
      const t0 = event.touches[0];
      const t1 = event.touches[1];
      if (!t0 || !t1) {
        return;
      }
      const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
      touchStateRef.current = {
        ...touchStateRef.current,
        mode: 'pinch',
        pinchStartDist: Math.max(dist, 1),
        pinchStartZoom: zoomScale,
      };
      setIsPinching(true);
      return;
    }

    if (event.touches.length === 1) {
      const touch = event.touches[0];
      if (!touch) {
        return;
      }
      touchStateRef.current = {
        ...touchStateRef.current,
        mode: 'single',
        startX: touch.clientX,
        startY: touch.clientY,
        originPanX: panOffset.x,
        originPanY: panOffset.y,
      };
      if (zoomScale > MIN_ZOOM + 0.01) {
        setIsDragging(true);
      }
    }
  };

  const handleTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length === 2 && touchStateRef.current.mode === 'pinch') {
      const t0 = event.touches[0];
      const t1 = event.touches[1];
      if (!t0 || !t1) {
        return;
      }
      const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
      const scaleFactor = dist / touchStateRef.current.pinchStartDist;
      const nextZoom = Number(
        gsap.utils
          .clamp(
            MIN_ZOOM,
            MAX_ZOOM,
            touchStateRef.current.pinchStartZoom * scaleFactor
          )
          .toFixed(2)
      );
      setZoomScale(nextZoom);
      setPanOffset((prev) => clampPanOffset(prev.x, prev.y, nextZoom));
      touchStateRef.current.lastPinchOrZoomEndTime = Date.now();
      return;
    }

    if (
      event.touches.length === 1 &&
      touchStateRef.current.mode === 'single' &&
      zoomScale > MIN_ZOOM + 0.01
    ) {
      const touch = event.touches[0];
      if (!touch) {
        return;
      }
      const dx = touch.clientX - touchStateRef.current.startX;
      const dy = touch.clientY - touchStateRef.current.startY;
      setPanOffset(
        clampPanOffset(
          touchStateRef.current.originPanX + dx,
          touchStateRef.current.originPanY + dy,
          zoomScale
        )
      );
      touchStateRef.current.lastPinchOrZoomEndTime = Date.now();
    }
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (touchStateRef.current.mode === 'pinch') {
      touchStateRef.current.lastPinchOrZoomEndTime = Date.now();
      if (event.touches.length === 0) {
        touchStateRef.current.mode = 'none';
        setIsPinching(false);
        setIsDragging(false);
      } else if (event.touches.length === 1) {
        const remaining = event.touches[0];
        if (remaining) {
          touchStateRef.current.mode = 'single';
          touchStateRef.current.startX = remaining.clientX;
          touchStateRef.current.startY = remaining.clientY;
          touchStateRef.current.originPanX = panOffset.x;
          touchStateRef.current.originPanY = panOffset.y;
        }
        setIsPinching(false);
      }
      return;
    }

    setIsDragging(false);
    setIsPinching(false);

    // If zoomed in (> 1x) or just finished a pinch/pan gesture, never trigger Prev/Next or close
    const timeSinceZoom =
      Date.now() - touchStateRef.current.lastPinchOrZoomEndTime;
    if (zoomScale > MIN_ZOOM + 0.01 || timeSinceZoom < 300) {
      touchStateRef.current.mode = 'none';
      return;
    }

    const touch = event.changedTouches[0];
    if (touchStateRef.current.mode !== 'single' || !touch) {
      touchStateRef.current.mode = 'none';
      return;
    }

    const dx = touch.clientX - touchStateRef.current.startX;
    const dy = touch.clientY - touchStateRef.current.startY;
    touchStateRef.current.mode = 'none';

    // Horizontal swipe at 1x -> Prev / Next artwork
    if (
      Math.abs(dx) > 48 &&
      Math.abs(dx) > Math.abs(dy) * 1.3 &&
      canPage
    ) {
      if (dx < 0) {
        onNext();
      } else {
        onPrevious();
      }
      return;
    }

    // Vertical swipe down at 1x -> Close viewer
    if (dy > 75 && Math.abs(dy) > Math.abs(dx) * 1.5) {
      handleRequestClose();
    }
  };

  const isAiArt = artwork?.category === ARTWORK_CATEGORIES.AI_ART;
  const isZoomed = zoomScale > MIN_ZOOM + 0.01;
  const sequenceLabel = `${formatArchiveNumber(
    artwork ? activeIndex + 1 : 0
  )} / ${formatArchiveNumber(totalCount)}`;
  const aspectNumeric =
    artwork && artwork.image.height > 0
      ? Number((artwork.image.width / artwork.image.height).toFixed(4))
      : 0.75;

  return (
    <dialog
      ref={dialogRef}
      className={styles.viewerDialog}
      aria-labelledby="viewer-artwork-title"
      onCancel={handleDialogCancel}
      onKeyDown={handleDialogKeyDown}
      onClick={handleBackdropClick}
    >
      {artwork && archive && (
        <div className={styles.viewerShell} onClick={handleBackdropClick}>
          {/* 1. Compact Top HUD Bar */}
          <header ref={topBarRef} className={styles.viewerTopBar}>
            <div className={styles.topMetaLeft} aria-live="polite">
              <span className={styles.sequenceBadge}>
                {isCover ? '首页封面' : 'PLATE ' + sequenceLabel}
              </span>
              <span className={styles.catalogTag}>{artwork.catalogNumber}</span>
              <span
                className={`${styles.categoryBadge} ${
                  isAiArt
                    ? styles.categoryBadgeAi
                    : styles.categoryBadgePhoto
                }`}
              >
                {artwork.categoryBadge}
              </span>
            </div>

            <div className={styles.topControlsRight}>
              {/* Interactive Detail Zoom Controls (1x – 3x) */}
              <div
                className={styles.zoomControlCluster}
                role="group"
                aria-label="Artwork detail zoom controls"
              >
                <button
                  type="button"
                  className={styles.zoomStepBtn}
                  disabled={zoomScale <= MIN_ZOOM}
                  aria-label="Zoom out (-)"
                  title="Zoom Out (-)"
                  onClick={handleZoomOut}
                >
                  −
                </button>
                <button
                  type="button"
                  className={styles.zoomReadoutBtn}
                  aria-label={`Current zoom ${zoomScale.toFixed(1)}x. Click to reset to 1x`}
                  title="Click to reset zoom to 1.0x (0)"
                  onClick={handleZoomReset}
                >
                  {zoomScale.toFixed(1)}×
                </button>
                <button
                  type="button"
                  className={styles.zoomStepBtn}
                  disabled={zoomScale >= MAX_ZOOM}
                  aria-label="Zoom in (+)"
                  title="Zoom In (+)"
                  onClick={handleZoomIn}
                >
                  +
                </button>
                {isZoomed && (
                  <button
                    type="button"
                    className={styles.zoomResetBtn}
                    aria-label="Reset zoom to 1x"
                    onClick={handleZoomReset}
                  >
                    Reset
                  </button>
                )}
              </div>

              <button
                type="button"
                className={`${styles.hudActionBtn} ${
                  isDossierOpen ? styles.hudActionBtnActive : ''
                }`}
                aria-expanded={isDossierOpen}
                aria-controls="viewer-archive-dossier"
                onClick={() => setIsDossierOpen((prev) => !prev)}
              >
                <span aria-hidden="true">ⓘ</span>
                <span>
                  {isDossierOpen ? 'Hide Dossier' : 'Archive Dossier'}
                </span>
              </button>

              <button
                type="button"
                autoFocus
                className={styles.closeViewerBtn}
                aria-label="Close fullscreen artwork viewer (Esc)"
                onClick={handleRequestClose}
              >
                <span aria-hidden="true">✕</span>
                <span>Close</span>
              </button>
            </div>
          </header>

          {/* 2. Maximized Center Stage + Collapsible Archive Dossier */}
          <div
            className={styles.viewerMainStage}
            data-dossier-open={isDossierOpen ? 'true' : 'false'}
            onClick={handleBackdropClick}
          >
            <div
              className={styles.canvasStageColumn}
              onClick={handleBackdropClick}
            >
              <div
                ref={viewerFrameRef}
                className={styles.viewerFrameBevel}
                data-flip-id={`viewer-shared-${artwork.id}`}
                style={
                  {
                    '--viewer-aspect': `${artwork.image.width} / ${artwork.image.height}`,
                    '--viewer-aspect-num': `${aspectNumeric}`,
                  } as CSSProperties
                }
              >
                <div className={styles.viewerMatboard}>
                  <div
                    ref={viewportRef}
                    className={styles.viewerImageViewport}
                    data-zoomed={isZoomed ? 'true' : 'false'}
                    data-dragging={isDragging ? 'true' : 'false'}
                    data-pinching={isPinching ? 'true' : 'false'}
                    data-reduced-motion={isReducedMotion ? 'true' : 'false'}
                    onDoubleClick={handleViewportDoubleClick}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUpOrCancel}
                    onPointerCancel={handlePointerUpOrCancel}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                  >
                    <div
                      className={styles.viewerZoomCanvas}
                      style={{
                        transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0) scale(${zoomScale})`,
                      }}
                    >
                      <ViewerImage
                        key={JSON.stringify([artwork.id, artwork.image.display, artwork.image.full])}
                        artwork={artwork}
                      />
                    </div>

                    {isZoomed && (
                      <span
                        className={styles.viewportZoomBadge}
                        aria-hidden="true"
                      >
                        {zoomScale.toFixed(1)}× · Drag to Pan
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {isDossierOpen && (
              <aside
                id="viewer-archive-dossier"
                ref={dossierRef}
                className={styles.dossierSidePanel}
                aria-label="Artwork Creation Archive Dossier"
              >
                <div className={styles.dossierHeader}>
                  <span className={styles.dossierHeaderLabel}>
                    CREATION ARCHIVE · {artwork.catalogNumber}
                  </span>
                  <button
                    type="button"
                    className={styles.dossierCloseMiniBtn}
                    onClick={() => setIsDossierOpen(false)}
                  >
                    Hide
                  </button>
                </div>

                <div className={styles.dossierScrollContent} tabIndex={0}>
                  <div className={styles.dossierTitleBlock}>
                    <h3 className={styles.dossierTitle}>{artwork.title}</h3>
                    <p className={styles.dossierSubtitle}>
                      {artwork.subtitle} · {artwork.createdAt}
                    </p>
                  </div>

                  <div className={styles.dossierSection}>
                    <span className={styles.dossierSectionHeading}>
                      {archive.primaryNarrativeLabel}
                    </span>
                    <p className={styles.dossierParagraph}>
                      {archive.primaryNarrative}
                    </p>
                  </div>

                  {archive.secondaryNote && (
                    <div className={styles.dossierSection}>
                      <span className={styles.dossierSectionHeading}>
                        {archive.secondaryNoteLabel}
                      </span>
                      <p className={styles.dossierParagraph}>
                        {archive.secondaryNote}
                      </p>
                    </div>
                  )}

                  {archive.specRows.length > 0 && (
                    <div className={styles.dossierSection}>
                      <span className={styles.dossierSectionHeading}>
                        {archive.isAiArt
                          ? 'Synthesis Parameters'
                          : 'Optical & Exposure Record'}
                      </span>
                      <div className={styles.dossierSpecGrid}>
                        {archive.specRows.map((row) => (
                          <div
                            key={row.label}
                            className={styles.dossierSpecItem}
                          >
                            <span className={styles.dossierSpecKey}>
                              {row.label}
                            </span>
                            <span className={styles.dossierSpecValue}>
                              {row.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {archive.isAiArt &&
                    (archive.publicPrompt || archive.isPromptRestricted) && (
                      <div className={styles.dossierSection}>
                        <span className={styles.dossierSectionHeading}>
                          Prompt Archive
                        </span>
                        {archive.publicPrompt ? (
                          <p className={styles.dossierPromptCode}>
                            {archive.publicPrompt}
                          </p>
                        ) : (
                          <p
                            className={`${styles.dossierPromptCode} ${styles.dossierPromptRestricted}`}
                          >
                            Prompt string archived privately by the curator
                            (selective disclosure enabled).
                          </p>
                        )}
                      </div>
                    )}

                  {archive.isAiArt && archive.publicNegativePrompt && (
                    <div className={styles.dossierSection}>
                      <span className={styles.dossierSectionHeading}>
                        Undesired Tags (Negative Prompt)
                      </span>
                      <p className={styles.dossierPromptCode}>
                        {archive.publicNegativePrompt}
                      </p>
                    </div>
                  )}

                  {!archive.hasDetailedMeta && (
                    <p className={styles.dossierFootnote}>
                      Detailed technical parameters archived privately by the
                      curator.
                    </p>
                  )}

                  {archive.isPlaceholder && (
                    <p className={styles.dossierFootnote}>
                      示例作品
                    </p>
                  )}
                </div>
              </aside>
            )}
          </div>

          {/* 3. Compact Bottom HUD Bar */}
          <footer ref={bottomBarRef} className={styles.viewerBottomBar}>
            <div className={styles.bottomTitleGroup}>
              <h2
                id="viewer-artwork-title"
                className={styles.bottomArtworkTitle}
              >
                {artwork.title}
              </h2>
              <p className={styles.bottomArtworkSub}>
                {artwork.subtitle} · {artwork.createdAt} ·{' '}
                {artwork.image.width} × {artwork.image.height} (
                {artwork.aspectRatio})
              </p>
            </div>

            {!isCover && (
              <div className={styles.bottomNavControls}>
                <span className={styles.keyboardHintText}>
                  WHEEL / DBL-CLICK ZOOM · ← / → NAVIGATE · I DOSSIER · ESC CLOSE
                </span>
                <button
                  type="button"
                  className={styles.navStepBtn}
                  disabled={totalCount <= 1}
                  aria-label="Previous artwork in exhibition"
                  onClick={() => {
                    handleZoomReset();
                    onPrevious();
                  }}
                >
                  ← Prev Plate
                </button>
                <button
                  type="button"
                  className={styles.navStepBtn}
                  disabled={totalCount <= 1}
                  aria-label="Next artwork in exhibition"
                  onClick={() => {
                    handleZoomReset();
                    onNext();
                  }}
                >
                  Next Plate →
                </button>
              </div>
            )}
          </footer>
        </div>
      )}
    </dialog>
  );
}
