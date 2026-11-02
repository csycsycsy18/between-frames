import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ARTWORK_CATEGORIES, type ArtworkItem } from './types/gallery';
import {
  ARTWORKS_COLLECTION,
  getPublishedArtworks,
  getPublishedArtworksByCategory,
} from './data/artworks';
import { useReducedMotion } from './hooks/useReducedMotion';
import { AmbientArchitecture } from './components/layout/AmbientArchitecture';
import { GalleryHeader } from './components/layout/GalleryHeader';
import { EntranceHero } from './components/sections/EntranceHero';
import { AtriumHall } from './components/sections/AtriumHall';
import { AiArtWing } from './components/sections/AiArtWing';
import { PhotographyWing } from './components/sections/PhotographyWing';
import { DesignSystemShowcase } from './components/atelier/DesignSystemShowcase';
import styles from './App.module.css';

/**
 * Compute layout-true document top offset by walking the offsetParent chain.
 * Unlike getBoundingClientRect(), offsetTop is unaffected by transient
 * GSAP ScrollTrigger scrub transforms (scale / translateY) on parent stages.
 */
function getLayoutOffsetTop(element: HTMLElement): number {
  let top = 0;
  let current: HTMLElement | null = element;
  while (current) {
    top += current.offsetTop;
    current = current.offsetParent as HTMLElement | null;
  }
  return top;
}

export function App() {
  const { isReducedMotion, isAmbientReduced, toggleReducedMotion } =
    useReducedMotion();
  const [isAtelierOpen, setIsAtelierOpen] = useState<boolean>(false);
  const [activeZone, setActiveZone] = useState<string>('entrance');
  const [selectedArtwork, setSelectedArtwork] = useState<ArtworkItem | null>(
    null
  );

  const [showArchLines, setShowArchLines] = useState<boolean>(true);
  const [showMistLight, setShowMistLight] = useState<boolean>(true);
  const [atmosphereIntensity, setAtmosphereIntensity] = useState<
    'subtle' | 'balanced' | 'luminous'
  >('balanced');

  const isProgrammaticScrollRef = useRef<boolean>(false);
  const abortCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      abortCleanupRef.current?.();
      abortCleanupRef.current = null;
      gsap.killTweensOf(window);
    };
  }, []);

  const publishedArtworks = useMemo(() => getPublishedArtworks(), []);

  const aiArtworks = useMemo(
    () => getPublishedArtworksByCategory(ARTWORK_CATEGORIES.AI_ART),
    []
  );

  const photoArtworks = useMemo(
    () => getPublishedArtworksByCategory(ARTWORK_CATEGORIES.PHOTOGRAPHY),
    []
  );

  const entranceArtwork = useMemo(
    () =>
      publishedArtworks.find((item) => item.featuredInEntrance) ??
      publishedArtworks[0] ??
      ARTWORKS_COLLECTION[0],
    [publishedArtworks]
  );

  const aiPortalArtwork = useMemo(
    () =>
      aiArtworks.find((item) => item.featuredInAtrium) ??
      aiArtworks[1] ??
      aiArtworks[0],
    [aiArtworks]
  );

  const photoPortalArtwork = useMemo(
    () =>
      photoArtworks.find((item) => item.featuredInAtrium) ?? photoArtworks[0],
    [photoArtworks]
  );

  const scrollToElementById = useCallback(
    (targetId: string) => {
      const target = document.getElementById(targetId);
      if (!target) {
        return;
      }

      // Immediately remove any previous wheel/touchmove abort listeners before killing tweens
      abortCleanupRef.current?.();
      abortCleanupRef.current = null;

      // Kill any in-flight window scroll tween before computing or starting a new one
      gsap.killTweensOf(window);

      // Top sections return cleanly to y = 0; deeper sections clear the sticky header
      const isTopSection = targetId === 'entrance' || targetId === 'overview';
      const headerEl = document.querySelector('header');
      const headerOffset = (headerEl?.offsetHeight ?? 68) + 16;

      const rawTargetY = isTopSection
        ? 0
        : Math.max(0, getLayoutOffsetTop(target) - headerOffset);
      const maxScrollY = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const destinationY = Math.min(rawTargetY, maxScrollY);

      if (isReducedMotion) {
        isProgrammaticScrollRef.current = false;
        window.scrollTo({ top: destinationY, behavior: 'auto' });
        ScrollTrigger.update();
        return;
      }

      isProgrammaticScrollRef.current = true;

      const abortOnUserWheelOrTouch = () => {
        if (isProgrammaticScrollRef.current) {
          isProgrammaticScrollRef.current = false;
          gsap.killTweensOf(window);
        }
        cleanupUserAbortListeners();
      };

      function cleanupUserAbortListeners() {
        window.removeEventListener('wheel', abortOnUserWheelOrTouch);
        window.removeEventListener('touchmove', abortOnUserWheelOrTouch);
        if (abortCleanupRef.current === cleanupUserAbortListeners) {
          abortCleanupRef.current = null;
        }
      }

      abortCleanupRef.current = cleanupUserAbortListeners;
      window.addEventListener('wheel', abortOnUserWheelOrTouch, {
        passive: true,
      });
      window.addEventListener('touchmove', abortOnUserWheelOrTouch, {
        passive: true,
      });

      gsap.to(window, {
        scrollTo: {
          y: destinationY,
          autoKill: false,
        },
        duration: 0.85,
        ease: 'power3.inOut',
        overwrite: 'auto',
        onUpdate: () => {
          ScrollTrigger.update();
        },
        onComplete: () => {
          isProgrammaticScrollRef.current = false;
          cleanupUserAbortListeners();
          ScrollTrigger.update();
        },
        onInterrupt: () => {
          isProgrammaticScrollRef.current = false;
          cleanupUserAbortListeners();
        },
      });
    },
    [isReducedMotion]
  );

  const handleSelectZone = useCallback(
    (zoneId: string) => {
      setActiveZone(zoneId);
      scrollToElementById(zoneId);
    },
    [scrollToElementById]
  );

  const handleToggleAtelier = () => {
    abortCleanupRef.current?.();
    abortCleanupRef.current = null;
    gsap.killTweensOf(window);
    isProgrammaticScrollRef.current = false;
    setIsAtelierOpen((prev) => {
      const next = !prev;
      setActiveZone(next ? 'overview' : 'entrance');
      window.scrollTo({ top: 0, behavior: 'auto' });
      return next;
    });
  };

  const handleEnterWing = useCallback(
    (wingId: 'ai-art' | 'photography') => {
      handleSelectZone(wingId);
    },
    [handleSelectZone]
  );

  const handleSelectArtwork = (artwork: ArtworkItem) => {
    setSelectedArtwork(artwork);
  };

  // Track active spatial section on manual scroll when in Gallery mode
  useEffect(() => {
    if (isAtelierOpen) {
      return undefined;
    }

    const handleScrollSpy = () => {
      if (isProgrammaticScrollRef.current) {
        return;
      }

      const scrollY = window.scrollY;
      const viewportH = window.innerHeight || 900;
      const atriumEl = document.getElementById('atrium');
      const aiArtEl = document.getElementById('ai-art');
      const photoEl = document.getElementById('photography');

      if (
        photoEl &&
        scrollY >= getLayoutOffsetTop(photoEl) - viewportH * 0.38
      ) {
        setActiveZone('photography');
      } else if (
        aiArtEl &&
        scrollY >= getLayoutOffsetTop(aiArtEl) - viewportH * 0.38
      ) {
        setActiveZone('ai-art');
      } else if (
        atriumEl &&
        scrollY >= getLayoutOffsetTop(atriumEl) - viewportH * 0.45
      ) {
        setActiveZone('atrium');
      } else {
        setActiveZone('entrance');
      }
    };

    window.addEventListener('scroll', handleScrollSpy, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScrollSpy);
    };
  }, [isAtelierOpen]);

  return (
    <>
      <AmbientArchitecture
        showArchLines={showArchLines}
        showMistLight={showMistLight}
        atmosphereIntensity={atmosphereIntensity}
      />

      <GalleryHeader
        isReducedMotion={isAmbientReduced}
        onToggleReducedMotion={toggleReducedMotion}
        activeZone={activeZone}
        onSelectZone={handleSelectZone}
        isAtelierOpen={isAtelierOpen}
        onToggleAtelier={handleToggleAtelier}
      />

      {isAtelierOpen ? (
        <DesignSystemShowcase
          isReducedMotion={isReducedMotion}
          showArchLines={showArchLines}
          onToggleArchLines={() => setShowArchLines((prev) => !prev)}
          showMistLight={showMistLight}
          onToggleMistLight={() => setShowMistLight((prev) => !prev)}
          atmosphereIntensity={atmosphereIntensity}
          onChangeIntensity={setAtmosphereIntensity}
        />
      ) : (
        <main className={styles.galleryMain}>
          {/* 5.1 Entrance — Immersive Hero & Layered Pointer Parallax */}
          <EntranceHero
            featuredArtwork={entranceArtwork}
            totalPublishedCount={publishedArtworks.length}
            isReducedMotion={isReducedMotion}
            onNavigateSection={handleSelectZone}
            onSelectArtwork={handleSelectArtwork}
          />

          {/* 5.2 Atrium — Central Glass Hall & Dual Wing Portals */}
          <AtriumHall
            aiPortalArtwork={aiPortalArtwork}
            photoPortalArtwork={photoPortalArtwork}
            aiArtworks={aiArtworks}
            photoArtworks={photoArtworks}
            isReducedMotion={isReducedMotion}
            onEnterWing={handleEnterWing}
            onSelectArtwork={handleSelectArtwork}
          />

          {/* 5.3 Wing I — AI Art · NovelAI Asymmetric Salon */}
          <AiArtWing
            artworks={aiArtworks}
            isReducedMotion={isReducedMotion}
            onSelectArtwork={handleSelectArtwork}
            onNavigateToPhotography={() => handleSelectZone('photography')}
          />

          {/* 5.4 Wing II — Photography Horizontal Collector Corridor */}
          <PhotographyWing
            artworks={photoArtworks}
            isReducedMotion={isReducedMotion}
            onSelectArtwork={handleSelectArtwork}
          />

          {/* Architectural Horizon Threshold (Links to Batch D Dual-Sided Frame Flip, Viewer & About) */}
          <section
            id="wings-horizon-preview"
            className={styles.horizonPreviewSection}
            aria-label="Curator Pavilion Threshold"
          >
            <div className={styles.horizonCard}>
              <div className={styles.horizonCopy}>
                <span className={styles.horizonEyebrow}>
                  SPATIAL THRESHOLD · UPCOMING IN BATCH D (STAGE 1.4)
                </span>
                <h2 className={styles.horizonTitle}>
                  Dual-Sided Frame Archive, FLIP Lightbox & Curator Pavilion
                </h2>
                <p className={styles.horizonDescription}>
                  当前为交付 C（Wing I NovelAI 12 列非对称沙龙 + Wing II
                  摄影水平典藏长廊 + 动态馆藏数据流）。画框 3D 翻转背面档案卡（180°
                  Back Archive Card）、原位无缝 FLIP 全屏检视器（ArtworkViewer）与策展人空间（About
                  Space）将在下一阶段（Batch D）开启。
                </p>
              </div>

              <div className={styles.horizonActions}>
                <button
                  type="button"
                  className={styles.horizonBtn}
                  onClick={() => handleSelectZone('entrance')}
                >
                  ↑ Back to Entrance
                </button>
                <button
                  type="button"
                  className={styles.horizonBtn}
                  onClick={() => handleSelectZone('ai-art')}
                >
                  ↑ Wing I · AI Art
                </button>
                <button
                  type="button"
                  className={styles.horizonBtn}
                  onClick={handleToggleAtelier}
                >
                  Open Design System Atelier →
                </button>
              </div>
            </div>
          </section>

          {selectedArtwork && (
            <div
              className={styles.selectionStatusToast}
              role="status"
              aria-live="polite"
            >
              <span>
                已选中画框：<strong>{selectedArtwork.title}</strong> (
                {selectedArtwork.catalogNumber} · {selectedArtwork.aspectRatio})
                — 180° 背面档案卡翻转与原位 FLIP 全屏检视器将在{' '}
                <em>交付 D (Stage 1.4)</em> 中连接。
              </span>
              <button
                type="button"
                className={styles.toastDismissBtn}
                onClick={() => setSelectedArtwork(null)}
              >
                Dismiss
              </button>
            </div>
          )}
        </main>
      )}
    </>
  );
}

export default App;
