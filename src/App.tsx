import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ARTWORK_CATEGORIES, type ArtworkItem } from './types/gallery';
import { ARTWORKS_COLLECTION } from './data/artworks';
import { useReducedMotion } from './hooks/useReducedMotion';
import { AmbientArchitecture } from './components/layout/AmbientArchitecture';
import { GalleryHeader } from './components/layout/GalleryHeader';
import { EntranceHero } from './components/sections/EntranceHero';
import { AtriumHall } from './components/sections/AtriumHall';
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
  const [focusedWingPreview, setFocusedWingPreview] = useState<
    'ai-art' | 'photography' | null
  >(null);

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

  const entranceArtwork = useMemo(
    () =>
      ARTWORKS_COLLECTION.find((item) => item.featuredInEntrance) ??
      ARTWORKS_COLLECTION[0],
    []
  );

  const aiArtworks = useMemo(
    () =>
      ARTWORKS_COLLECTION.filter(
        (item) => item.category === ARTWORK_CATEGORIES.AI_ART
      ),
    []
  );

  const photoArtworks = useMemo(
    () =>
      ARTWORKS_COLLECTION.filter(
        (item) => item.category === ARTWORK_CATEGORIES.PHOTOGRAPHY
      ),
    []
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

  const handleEnterWing = (wingId: 'ai-art' | 'photography') => {
    setFocusedWingPreview(wingId);
    setActiveZone(
      wingId === 'ai-art' ? 'wing-portal-ai' : 'wing-portal-photo'
    );
    scrollToElementById('wings-horizon-preview');
  };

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
      const portalsEl = document.getElementById('wing-portal-ai');

      if (!atriumEl || scrollY < getLayoutOffsetTop(atriumEl) - viewportH * 0.45) {
        setActiveZone('entrance');
      } else if (
        portalsEl &&
        scrollY >= getLayoutOffsetTop(portalsEl) - viewportH * 0.32
      ) {
        setActiveZone((prev) =>
          prev === 'wing-portal-photo' ? 'wing-portal-photo' : 'wing-portal-ai'
        );
      } else {
        setActiveZone('atrium');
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

          {/* Architectural Horizon Threshold (Links to Batch C Dual Wings & Batch A Atelier) */}
          <section
            id="wings-horizon-preview"
            className={styles.horizonPreviewSection}
            aria-label="Exhibition Wings Threshold"
          >
            <div className={styles.horizonCard}>
              <div className={styles.horizonCopy}>
                <span className={styles.horizonEyebrow}>
                  {focusedWingPreview === 'ai-art'
                    ? 'WING I THRESHOLD · SALON OF IMAGINED REALMS (NOVELAI)'
                    : focusedWingPreview === 'photography'
                      ? 'WING II THRESHOLD · CORRIDOR OF CAPTURED LIGHT (PHOTOGRAPHY)'
                      : 'SPATIAL THRESHOLD · NEXT EXHIBITION WINGS'}
                </span>
                <h2 className={styles.horizonTitle}>
                  {focusedWingPreview === 'ai-art'
                    ? 'Wing I · AI Art Asymmetric Salon (Ready for Batch C)'
                    : focusedWingPreview === 'photography'
                      ? 'Wing II · Photography Horizontal Corridor (Ready for Batch C)'
                      : 'Entrance & Central Atrium Spatial Flow Active'}
                </h2>
                <p className={styles.horizonDescription}>
                  {focusedWingPreview === 'ai-art'
                    ? '已定位至左翼插画馆入口（6 幅 NovelAI 馆藏已就绪）。完整的 12 列非对称错落画廊与色晕微交互将在下一阶段（Batch C）展开。'
                    : focusedWingPreview === 'photography'
                      ? '已定位至右翼摄影长廊入口（6 幅摄影馆藏已就绪）。完整的桌面端 ScrollTrigger 横向杂志走廊与移动端纵向画册流将在下一阶段（Batch C）展开。'
                      : '当前为交付 B（沉浸式首页 Entrance + 鼠标分层视差 + 中央展厅 Atrium 空间推进）。您也可随时打开「Design Atelier」检视色彩、字体与画框材质样板间。'}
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
                — 原位无缝 FLIP 全屏检视器将在 <em>交付 D (Artwork Viewer)</em>{' '}
                中连接。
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
