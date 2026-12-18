import { siteCopy } from '../../content/visitor-site.ts';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import type { ArtworkItem } from '../../types/gallery';
import { formatArchiveNumber } from '../../data/artworks';
import { ArtworkFrame } from '../frame/ArtworkFrame';
import styles from './PhotographyWing.module.css';

export interface PhotographyWingProps {
  artworks: readonly ArtworkItem[];
  isReducedMotion: boolean;
  onSelectArtwork?: (
    artwork: ArtworkItem,
    triggerEl?: HTMLElement | null
  ) => void;
}

const DESKTOP_CORRIDOR_MEDIA_QUERY =
  '(min-width: 1024px) and (prefers-reduced-motion: no-preference)';

function subscribeDesktopCorridorMedia(callback: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const mql = window.matchMedia(DESKTOP_CORRIDOR_MEDIA_QUERY);
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
}

function getDesktopCorridorSnapshot(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(DESKTOP_CORRIDOR_MEDIA_QUERY).matches;
}

function getSlideOrientation(
  aspectRatio: number
): 'landscape' | 'portrait' | 'square' {
  if (aspectRatio > 1.12) return 'landscape';
  if (aspectRatio < 0.92) return 'portrait';
  return 'square';
}

export function PhotographyWing({
  artworks,
  isReducedMotion,
  onSelectArtwork,
}: PhotographyWingProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);

  const matchesDesktopMedia = useSyncExternalStore(
    subscribeDesktopCorridorMedia,
    getDesktopCorridorSnapshot,
    () => false
  );

  const isScrollTriggerCorridor =
    matchesDesktopMedia && !isReducedMotion && artworks.length > 1;

  const corridorMode: 'single' | 'scrolltrigger' | 'snap' =
    artworks.length <= 1
      ? 'single'
      : isScrollTriggerCorridor
        ? 'scrolltrigger'
        : 'snap';

  const safeActiveIndex =
    artworks.length > 0 ? Math.min(activeIndex, artworks.length - 1) : 0;
  const activeArtwork = artworks[safeActiveIndex];

  // Desktop ScrollTrigger Horizontal Scrubbing
  useGSAP(
    () => {
      scrollTriggerRef.current = null;

      if (!isScrollTriggerCorridor) {
        if (trackRef.current) {
          gsap.set(trackRef.current, { clearProps: 'transform' });
        }
        return;
      }

      const sectionEl = sectionRef.current;
      const introEl = introRef.current;
      const scrollerEl = scrollerRef.current;
      const trackEl = trackRef.current;
      if (!sectionEl || !introEl || !scrollerEl || !trackEl) return;

      const getScrollDistance = () => {
        return Math.max(0, trackEl.scrollWidth - scrollerEl.clientWidth);
      };

      const headerEl = document.querySelector('header');
      let lastDistance = -1;
      let lastHeaderHeight = -1;

      const syncCorridorGeometry = () => {
        const distance = getScrollDistance();
        const headerHeight = headerEl?.offsetHeight ?? 0;
        if (distance === lastDistance && headerHeight === lastHeaderHeight) {
          return false;
        }

        lastDistance = distance;
        lastHeaderHeight = headerHeight;
        sectionEl.style.setProperty('--corridor-distance', `${distance}px`);
        if (distance === 0 && progressFillRef.current) {
          progressFillRef.current.style.transform = 'scaleX(1)';
        }
        if (headerEl) {
          sectionEl.style.setProperty('--corridor-header-height', `${headerHeight}px`);
        }
        return true;
      };

      syncCorridorGeometry();

      const tween = gsap.to(trackEl, {
        x: () => -getScrollDistance(),
        ease: 'none',
        scrollTrigger: {
          // The browser pins the stage. Measure from the static intro above it.
          trigger: introEl,
          scrub: 0.65,
          start: 'bottom top',
          end: () => `+=${getScrollDistance()}`,
          invalidateOnRefresh: true,
          onRefreshInit: syncCorridorGeometry,
          onUpdate: (self) => {
            if (lastDistance === 0) return;

            const progress = self.progress;
            if (progressFillRef.current) {
              const fillRatio =
                artworks.length > 1
                  ? Math.max(1 / artworks.length, progress)
                  : 1;
              progressFillRef.current.style.transform = `scaleX(${fillRatio})`;
            }
            const nextIdx = Math.min(
              artworks.length - 1,
              Math.max(0, Math.round(progress * (artworks.length - 1)))
            );
            setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
          },
        },
      });

      scrollTriggerRef.current = tween.scrollTrigger ?? null;

      const refreshCorridor = () => ScrollTrigger.refresh(true);
      const geometryObserver = new ResizeObserver((entries) => {
        if (syncCorridorGeometry() || entries.some(({ target }) => target === introEl)) {
          refreshCorridor();
        }
      });
      geometryObserver.observe(introEl);
      geometryObserver.observe(scrollerEl);
      geometryObserver.observe(trackEl);
      if (headerEl) geometryObserver.observe(headerEl);
      document.fonts.addEventListener('loadingdone', refreshCorridor);

      return () => {
        document.fonts.removeEventListener('loadingdone', refreshCorridor);
        geometryObserver.disconnect();
        sectionEl.style.removeProperty('--corridor-distance');
        sectionEl.style.removeProperty('--corridor-header-height');
        scrollTriggerRef.current = null;
      };
    },
    {
      scope: sectionRef,
      dependencies: [isScrollTriggerCorridor, artworks.length],
      revertOnUpdate: true,
    }
  );

  // Mobile / Tablet / Reduced-Motion Horizontal Scroll-Snap Synchronization
  useEffect(() => {
    if (corridorMode !== 'snap' || artworks.length <= 1) {
      if (progressFillRef.current && artworks.length === 1) {
        progressFillRef.current.style.transform = 'scaleX(1)';
      }
      return;
    }

    const scrollerEl = scrollerRef.current;
    if (!scrollerEl) return;

    const updateProgressFromScroll = () => {
      const maxScroll = Math.max(
        1,
        scrollerEl.scrollWidth - scrollerEl.clientWidth
      );
      const ratio = Math.min(1, Math.max(0, scrollerEl.scrollLeft / maxScroll));
      if (progressFillRef.current) {
        const minFill = 1 / artworks.length;
        progressFillRef.current.style.transform = `scaleX(${Math.max(
          minFill,
          ratio
        )})`;
      }
    };

    updateProgressFromScroll();
    scrollerEl.addEventListener('scroll', updateProgressFromScroll, {
      passive: true,
    });

    // 1. Modern CSS Scroll Snap Event (scrollsnapchange) when supported
    const supportsScrollSnapChange =
      typeof HTMLElement !== 'undefined' &&
      'onscrollsnapchange' in HTMLElement.prototype;

    const handleSnapChange = (event: Event) => {
      const snapEvent = event as Event & { snapTargetInline?: Element | null };
      const snapTarget = snapEvent.snapTargetInline as HTMLElement | null;
      if (!snapTarget) return;
      const rawIdx = snapTarget.getAttribute('data-slide-index');
      const parsed = rawIdx !== null ? Number.parseInt(rawIdx, 10) : Number.NaN;
      if (!Number.isNaN(parsed)) {
        setActiveIndex(parsed);
      }
    };

    if (supportsScrollSnapChange) {
      scrollerEl.addEventListener('scrollsnapchange', handleSnapChange);
    }

    // 2. IntersectionObserver synchronization for universal browser support
    const slideElements = scrollerEl.querySelectorAll<HTMLElement>(
      '[data-corridor-slide="true"]'
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            const rawIdx = (entry.target as HTMLElement).getAttribute(
              'data-slide-index'
            );
            const parsed =
              rawIdx !== null ? Number.parseInt(rawIdx, 10) : Number.NaN;
            if (!Number.isNaN(parsed)) {
              setActiveIndex(parsed);
            }
          }
        }
      },
      {
        root: scrollerEl,
        threshold: [0.55, 0.75],
      }
    );

    slideElements.forEach((slideEl) => observer.observe(slideEl));

    return () => {
      scrollerEl.removeEventListener('scroll', updateProgressFromScroll);
      if (supportsScrollSnapChange) {
        scrollerEl.removeEventListener('scrollsnapchange', handleSnapChange);
      }
      observer.disconnect();
    };
  }, [corridorMode, artworks.length]);

  const scrollToSlide = useCallback(
    (targetIndex: number) => {
      if (artworks.length === 0) return;
      const clampedIndex = Math.min(
        artworks.length - 1,
        Math.max(0, targetIndex)
      );
      setActiveIndex(clampedIndex);

      const scrollerEl = scrollerRef.current;
      const trackEl = trackRef.current;
      if (
        corridorMode === 'scrolltrigger' &&
        scrollTriggerRef.current &&
        scrollerEl &&
        trackEl &&
        trackEl.scrollWidth > scrollerEl.clientWidth
      ) {
        const st = scrollTriggerRef.current;
        const ratio =
          artworks.length > 1 ? clampedIndex / (artworks.length - 1) : 0;
        const targetScrollY = st.start + ratio * (st.end - st.start);
        gsap.to(window, {
          scrollTo: { y: targetScrollY, autoKill: false },
          duration: 0.72,
          ease: 'power3.out',
          overwrite: 'auto',
        });
        return;
      }

      if (!scrollerEl) return;
      const slideEl = scrollerEl.querySelector<HTMLElement>(
        `[data-slide-index="${clampedIndex}"]`
      );
      if (!slideEl) return;

      const targetLeft =
        slideEl.offsetLeft -
        (scrollerEl.clientWidth - slideEl.clientWidth) / 2;

      scrollerEl.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: isReducedMotion ? 'auto' : 'smooth',
      });
    },
    [artworks.length, corridorMode, isReducedMotion]
  );

  const handleCorridorKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (artworks.length <= 1) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      scrollToSlide(safeActiveIndex + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      scrollToSlide(safeActiveIndex - 1);
    }
  };

  const totalCountLabel = formatArchiveNumber(artworks.length);
  const currentIndexLabel = formatArchiveNumber(
    artworks.length > 0 ? safeActiveIndex + 1 : 0
  );

  return (
    <section
      id="photography"
      ref={sectionRef}
      className={styles.photoWingSection}
      data-corridor-mode={corridorMode}
      aria-labelledby="photography-wing-title"
    >
      {/* 1. Static Exhibition Wing Header */}
      <div ref={introRef} className={styles.introContainer}>
        <header className={styles.wingHeader}>
          <div className={styles.headerTitleColumn}>
            <div className={styles.eyebrowRow}>
              <span className={styles.roomIndexBadge}>{siteCopy.photography.eyebrow}</span>
              <span className={styles.wingSubtleTag}>{siteCopy.photography.tag}</span>
            </div>
            <h2 id="photography-wing-title" className={styles.wingTitle}>{siteCopy.photography.title}<span className={styles.wingTitleSub}>{siteCopy.photography.subtitle}</span>
            </h2>
          </div>

          <div className={styles.headerMetaColumn}>
            <p className={styles.curatorialStatement}>{siteCopy.photography.intro}</p>
            <div className={styles.wingLedgerStrip} aria-live="polite">
              <span>
                ACTIVE PLATE:{' '}
                <strong className={styles.ledgerCountStrong}>
                  {currentIndexLabel} / {totalCountLabel}
                </strong>
              </span>
              <span>
                MODE:{' '}
                {corridorMode === 'scrolltrigger'
                  ? 'SCROLL-LINKED CORRIDOR'
                  : corridorMode === 'snap'
                    ? 'HORIZONTAL TOUCH-SNAP'
                    : 'SOLO COLLECTOR PEDESTAL'}
              </span>
            </div>
          </div>
        </header>
      </div>

      {/* 2. Corridor Stage or Empty Archive Notice */}
      {artworks.length === 0 ? (
        <div className={styles.emptyCorridorCard} role="status">
          <span className={styles.emptyCorridorCode}>
            ARCHIVE NOTICE · WING II
          </span>
          <h3 className={styles.emptyCorridorTitle}>
            Wing II Photography Corridor Under Archival Preparation
          </h3>
          <p className={styles.emptyCorridorDesc}>
            The optical photography collection is currently awaiting published
            plates. Any published photography item added to the collection data
            will automatically appear in this horizontal corridor.
          </p>
        </div>
      ) : (
        <div
          className={styles.corridorPinStage}
          data-corridor-mode={corridorMode}
          onKeyDown={handleCorridorKeyDown}
        >
          {/* Top HUD Navigation & Live Plate Counter */}
          <div className={styles.corridorHudWrapper}>
            <div className={styles.corridorHudBar}>
              <div className={styles.hudLeftCluster} aria-live="polite">
                <span className={styles.hudCounterPill}>
                  PLATE {currentIndexLabel} / {totalCountLabel}
                </span>
                {activeArtwork && (
                  <span className={styles.hudActiveMeta}>
                    {activeArtwork.photoMeta?.location
                      ? `${activeArtwork.title} · ${activeArtwork.photoMeta.location}`
                      : activeArtwork.title}
                  </span>
                )}
              </div>

              {artworks.length > 1 && (
                <div className={styles.hudRightControls}>
                  <div
                    className={styles.hudIndexStrip}
                    role="group"
                    aria-label="Jump to photography plate"
                  >
                    {artworks.map((item, idx) => {
                      const isCurrent = idx === safeActiveIndex;
                      const numLabel = formatArchiveNumber(idx + 1);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={`${styles.indexPillBtn} ${
                            isCurrent ? styles.indexPillBtnActive : ''
                          }`}
                          aria-label={`Plate ${numLabel}: ${item.title}`}
                          aria-current={isCurrent ? 'true' : undefined}
                          onClick={() => scrollToSlide(idx)}
                        >
                          {numLabel}
                        </button>
                      );
                    })}
                  </div>

                  <div className={styles.hudStepButtons}>
                    <button
                      type="button"
                      className={styles.stepNavBtn}
                      disabled={safeActiveIndex <= 0}
                      aria-label="Previous photography plate"
                      onClick={() => scrollToSlide(safeActiveIndex - 1)}
                    >
                      ← Prev
                    </button>
                    <button
                      type="button"
                      className={styles.stepNavBtn}
                      disabled={safeActiveIndex >= artworks.length - 1}
                      aria-label="Next photography plate"
                      onClick={() => scrollToSlide(safeActiveIndex + 1)}
                    >
                      Next →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Horizontal Collector Track */}
          <div
            ref={scrollerRef}
            className={styles.corridorScroller}
            data-corridor-mode={corridorMode}
            role="region"
            aria-label="Horizontal Photography Exhibition Corridor"
            tabIndex={0}
          >
            <div
              ref={trackRef}
              className={`${styles.corridorTrack} ${
                artworks.length === 1 ? styles.corridorTrackSingle : ''
              }`}
            >
              {artworks.map((artwork, index) => {
                const sequenceNum = formatArchiveNumber(index + 1);
                const numericRatio =
                  artwork.image.height > 0
                    ? artwork.image.width / artwork.image.height
                    : 1;
                const orientation = getSlideOrientation(numericRatio);
                const photoMeta = artwork.photoMeta;

                const slideStyle = {
                  '--slide-tint': artwork.image.dominantTint,
                  '--slide-aspect': numericRatio,
                } as CSSProperties;

                const exposureTokens = [
                  photoMeta?.focalLength,
                  photoMeta?.aperture,
                  photoMeta?.shutterSpeed,
                  photoMeta?.iso !== undefined
                    ? `${photoMeta.iso}`
                    : undefined,
                ].filter((token): token is string => Boolean(token));

                return (
                  <article
                    key={artwork.id}
                    className={styles.corridorSlide}
                    data-corridor-slide="true"
                    data-slide-index={index}
                    data-slide-orientation={orientation}
                    style={slideStyle}
                  >
                    <div className={styles.slideAmbientHalo} aria-hidden="true" />

                    <div className={styles.slideHeaderBar}>
                      <span>
                        COLLECTOR PLATE{' '}
                        <strong className={styles.slideIndexStrong}>
                          {sequenceNum} / {totalCountLabel}
                        </strong>
                      </span>
                      <span>
                        {photoMeta?.location ?? 'FIELD ARCHIVE'} ·{' '}
                        {photoMeta?.capturedAt ?? artwork.createdAt}
                      </span>
                    </div>

                    <div className={styles.slideFrameWrapper}>
                      <ArtworkFrame
                        artwork={artwork}
                        isReducedMotion={isReducedMotion}
                        onSelect={onSelectArtwork}
                      />
                    </div>

                    <div className={styles.slideFieldCard}>
                      <p className={styles.slideStoryExcerpt}>
                        {photoMeta?.story ?? artwork.description}
                      </p>
                      <div className={styles.slideExifBar}>
                        <span className={styles.exifHardwareTag}>
                          <span
                            className={styles.exifGoldDot}
                            aria-hidden="true"
                          />
                          <span>
                            {photoMeta?.camera
                              ? `${photoMeta.camera}${
                                  photoMeta.lens ? ` · ${photoMeta.lens}` : ''
                                }`
                              : (photoMeta?.lensOrFocal ?? 'Optical Field Plate')}
                          </span>
                        </span>
                        <span>
                          {exposureTokens.length > 0
                            ? exposureTokens.join(' · ')
                            : 'ARCHIVAL EXPOSURE RECORD'}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Bottom Architectural Progress Ruler */}
          <div className={styles.corridorFooterWrapper}>
            <div className={styles.corridorFooterBar}>
              <div className={styles.progressTrackLine} aria-hidden="true">
                <div
                  ref={progressFillRef}
                  className={styles.progressFillBar}
                  style={{
                    transform: `scaleX(${
                      artworks.length > 1
                        ? (safeActiveIndex + 1) / artworks.length
                        : 1
                    })`,
                  }}
                />
              </div>
              <div className={styles.footerMetaRow}>
                <span>
                  {corridorMode === 'scrolltrigger'
                    ? 'SCROLL VERTICALLY OR USE ← / → TO GLIDE ALONG THE CORRIDOR'
                    : 'SWIPE HORIZONTALLY OR TAP PLATE NUMBERS TO INSPECT COLLECTOR FRAMES'}
                </span>
                <span>
                  MATBOARD: GENEROUS COLLECTOR · PALE GOLD INNER TRIM
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
