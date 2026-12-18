import { siteAnchor, siteZoneVisible, type SiteZone } from './content/site-copy.ts';
import { portfolio, siteCopy, siteNavigation } from './content/visitor-site.ts';
import { ExperienceSection, ProjectsSection } from './components/sections/PortfolioSections.tsx';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ARTWORK_CATEGORIES, type ArtworkItem } from './types/gallery';
import {
  ENTRANCE_COVER,
  getEntranceArtwork,
  getPublishedArtworks,
  getPublishedArtworksByCategory,
} from './data/artworks';
import { CURATOR_PROFILE } from './data/profile';
import { useReducedMotion } from './hooks/useReducedMotion';
import { useArtworkNavigation } from './hooks/useArtworkNavigation';
import { useGyroscopeController } from './hooks/useGyroscopeParallax';
import { AmbientArchitecture } from './components/layout/AmbientArchitecture';
import { GalleryHeader } from './components/layout/GalleryHeader';
import { GalleryFooter } from './components/layout/GalleryFooter';
import { EntranceHero } from './components/sections/EntranceHero';
import { AtriumHall } from './components/sections/AtriumHall';
import { AiArtWing } from './components/sections/AiArtWing';
import { PhotographyWing } from './components/sections/PhotographyWing';
import { AboutSpace } from './components/sections/AboutSpace';
import { ArtworkViewer } from './components/viewer/ArtworkViewer';
import styles from './App.module.css';

function AtelierLoadError() {
  return (
    <main className={styles.atelierError} role="alert">
      <h1>暂时无法打开 Design Atelier</h1>
      <p>网站可能已更新，或网络连接中断。请检查连接后刷新页面，再打开样板间。</p>
      <button type="button" onClick={() => window.location.reload()}>刷新页面</button>
    </main>
  );
}

const LazyDesignSystemShowcase = lazy(async () => {
  try {
    const module = await import('./components/atelier/DesignSystemShowcase');
    return { default: module.DesignSystemShowcase };
  } catch {
    // A stale document may reference a retired asset. Retry only on user action.
    return { default: AtelierLoadError };
  }
});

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

const scrollOffsets: Record<SiteZone, number> = {
  entrance: 0, atrium: 0.45, 'ai-art': 0.38, photography: 0.38,
  projects: 0.38, experience: 0.38, about: 0.42,
};

export function App() {
  const { isReducedMotion, isAmbientReduced, toggleReducedMotion } =
    useReducedMotion();
  const [isAtelierOpen, setIsAtelierOpen] = useState<boolean>(false);
  const [activeZone, setActiveZone] = useState<string>('entrance');

  const [showArchLines, setShowArchLines] = useState<boolean>(true);
  const [showMistLight, setShowMistLight] = useState<boolean>(true);
  const [atmosphereIntensity, setAtmosphereIntensity] = useState<
    'subtle' | 'balanced' | 'luminous'
  >('balanced');

  const navigationDestination = useRef<number | null>(null);
  const lastGalleryHash = useRef<string | undefined>(undefined);
  const isProgrammaticScrollRef = useRef<boolean>(false);
  const abortCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      abortCleanupRef.current?.();
      abortCleanupRef.current = null;
      gsap.killTweensOf(window);
    };
  }, []);

  const publishedArtworks = useMemo(() => getPublishedArtworks().filter(({ category }) =>
    siteZoneVisible(siteCopy, category)), []);

  const aiArtworks = useMemo(
    () => getPublishedArtworksByCategory(ARTWORK_CATEGORIES.AI_ART, publishedArtworks),
    [publishedArtworks]
  );

  const photoArtworks = useMemo(
    () => getPublishedArtworksByCategory(ARTWORK_CATEGORIES.PHOTOGRAPHY, publishedArtworks),
    [publishedArtworks]
  );

  const entranceArtwork = useMemo(
    () => ENTRANCE_COVER === undefined ? getEntranceArtwork(publishedArtworks) : ENTRANCE_COVER,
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

  const {
    activeArtwork,
    isCover,
    activeIndex,
    totalCount,
    openArtwork: showArtwork,
    closeArtwork,
    selectNextArtwork,
    selectPreviousArtwork,
    getSourceAnchorElement,
  } = useArtworkNavigation(publishedArtworks, ENTRANCE_COVER);

  const { gyroStatus, toggleGyroscope } = useGyroscopeController({
    isReducedMotion,
    isModalOpen: Boolean(activeArtwork),
  });

  const scrollToElementById = useCallback(
    (targetId: string, immediate = false) => {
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
      navigationDestination.current = destinationY;

      if (isReducedMotion || immediate) {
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
      if (!document.getElementById(zoneId)) return;
      setActiveZone(zoneId);
      scrollToElementById(zoneId);
    },
    [scrollToElementById]
  );

  useEffect(() => {
    if (isAtelierOpen) return;
    const followHash = () => {
      const hash = window.location.hash;
      const zone = siteAnchor(siteCopy, hash, portfolio);
      lastGalleryHash.current = zone ? '#' + zone : hash;
      if (!zone) return;
      if (hash !== '#' + zone) window.history.replaceState(window.history.state, '', '#' + zone);
      setActiveZone(zone);
      scrollToElementById(zone, true);
    };
    const frame = window.requestAnimationFrame(() => {
      if (window.location.hash !== lastGalleryHash.current) followHash();
    });
    window.addEventListener('hashchange', followHash);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', followHash);
    };
  }, [isAtelierOpen, scrollToElementById]);

  const handleToggleAtelier = () => {
    abortCleanupRef.current?.();
    abortCleanupRef.current = null;
    gsap.killTweensOf(window);
    isProgrammaticScrollRef.current = false;
    if (activeArtwork) {
      closeArtwork();
    }
    setIsAtelierOpen((prev) => {
      const next = !prev;
      setActiveZone(next ? 'overview' : 'entrance');
      navigationDestination.current = null;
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

  const openArtwork = useCallback<typeof showArtwork>((artwork, trigger, collection) => {
    // Keep the opening position even if the visitor opens a frame during wing navigation.
    if (isProgrammaticScrollRef.current) gsap.killTweensOf(window);
    showArtwork(artwork, trigger, collection);
  }, [showArtwork]);


  const handleSelectGlobalArtwork = useCallback(
    (artwork: ArtworkItem, triggerEl?: HTMLElement | null) => {
      openArtwork(artwork, triggerEl, publishedArtworks);
    },
    [openArtwork, publishedArtworks]
  );

  const handleSelectAiArtwork = useCallback(
    (
      artwork: ArtworkItem,
      triggerEl?: HTMLElement | null,
      visibleCollection?: readonly ArtworkItem[]
    ) => {
      openArtwork(artwork, triggerEl, visibleCollection ?? aiArtworks);
    },
    [openArtwork, aiArtworks]
  );

  const handleSelectPhotoArtwork = useCallback(
    (artwork: ArtworkItem, triggerEl?: HTMLElement | null) => {
      openArtwork(artwork, triggerEl, photoArtworks);
    },
    [openArtwork, photoArtworks]
  );

  // Track active spatial section on manual scroll when in Gallery mode (rAF-throttled + cached layout offsets)
  useEffect(() => {
    if (isAtelierOpen) {
      return undefined;
    }

    let rafId: number | null = null;
    let offsets: { id: SiteZone; top: number }[] = [];
    const refreshOffsets = () => {
      offsets = siteNavigation.flatMap(({ id }) => {
        const element = document.getElementById(id);
        return id !== 'entrance' && element ? [{ id, top: getLayoutOffsetTop(element) }] : [];
      });
    };

    refreshOffsets();

    const evaluateActiveZone = () => {
      rafId = null;
      if (isProgrammaticScrollRef.current) {
        return;
      }

      const scrollY = window.scrollY;
      if (navigationDestination.current !== null) {
        if (Math.abs(scrollY - navigationDestination.current) < 2) return;
        navigationDestination.current = null;
      }
      const viewport = window.innerHeight || 900;
      let nextZone: SiteZone = 'entrance';
      for (const { id, top } of offsets) {
        if (top > 0 && scrollY >= top - viewport * scrollOffsets[id]) nextZone = id;
      }

      setActiveZone((prev) => (prev === nextZone ? prev : nextZone));
    };

    const handleScrollSpy = () => {
      if (isProgrammaticScrollRef.current || rafId !== null) {
        return;
      }
      rafId = window.requestAnimationFrame(evaluateActiveZone);
    };

    window.addEventListener('scroll', handleScrollSpy, { passive: true });
    window.addEventListener('resize', refreshOffsets, { passive: true });
    ScrollTrigger.addEventListener('refresh', refreshOffsets);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', handleScrollSpy);
      window.removeEventListener('resize', refreshOffsets);
      ScrollTrigger.removeEventListener('refresh', refreshOffsets);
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
        gyroStatus={gyroStatus}
        onToggleGyroscope={toggleGyroscope}
      />

      {isAtelierOpen ? (
        <Suspense fallback={<main className={styles.galleryMain} />}>
          <LazyDesignSystemShowcase
            isReducedMotion={isReducedMotion}
            showArchLines={showArchLines}
            onToggleArchLines={() => setShowArchLines((prev) => !prev)}
            showMistLight={showMistLight}
            onToggleMistLight={() => setShowMistLight((prev) => !prev)}
            atmosphereIntensity={atmosphereIntensity}
            onChangeIntensity={setAtmosphereIntensity}
          />
        </Suspense>
      ) : (
        <>
          <main className={styles.galleryMain}>
            {/* 5.1 Entrance — Immersive Hero & Layered Pointer Parallax */}
            <EntranceHero
              featuredArtwork={entranceArtwork}
              isIndependentCover={Boolean(ENTRANCE_COVER)}
              totalPublishedCount={publishedArtworks.length}
              isReducedMotion={isReducedMotion}
              onNavigateSection={handleSelectZone}
              onSelectArtwork={handleSelectGlobalArtwork}
            />

            {/* 5.2 Atrium — Central Glass Hall & Dual Wing Portals */}
            {siteCopy.visible.atrium && (
              <AtriumHall
                aiPortalArtwork={aiPortalArtwork}
                photoPortalArtwork={photoPortalArtwork}
                aiArtworks={aiArtworks}
                photoArtworks={photoArtworks}
                isReducedMotion={isReducedMotion}
                onEnterWing={handleEnterWing}
                onSelectArtwork={handleSelectGlobalArtwork}
              />
            )}

            {/* 5.3 Wing I — AI Art · NovelAI Asymmetric Salon */}
            {siteCopy.visible['ai-art'] && (
              <AiArtWing
                artworks={aiArtworks}
                isReducedMotion={isReducedMotion}
                onSelectArtwork={handleSelectAiArtwork}
                onNavigateToPhotography={siteCopy.visible.photography ? () => handleSelectZone('photography') : undefined}
              />
            )}

            {/* 5.4 Wing II — Photography Horizontal Collector Corridor */}
            {siteCopy.visible.photography && (
              <PhotographyWing
                artworks={photoArtworks}
                isReducedMotion={isReducedMotion}
                onSelectArtwork={handleSelectPhotoArtwork}
              />
            )}

            {portfolio && portfolio.projects.length > 0 && <ProjectsSection projects={portfolio.projects} />}
            {portfolio && portfolio.experiences.length > 0 && <ExperienceSection experiences={portfolio.experiences} />}

            {/* 5.5 Room 05 — Curator & Creative Space (About Pavilion) */}
            {siteCopy.visible.about && (
              <AboutSpace
                profile={CURATOR_PROFILE}
                totalArtworksCount={publishedArtworks.length}
                aiArtworksCount={aiArtworks.length}
                photoArtworksCount={photoArtworks.length}
                isReducedMotion={isReducedMotion}
                onNavigateZone={handleSelectZone}
                onOpenAtelier={handleToggleAtelier}
              />
            )}
          </main>

          <GalleryFooter
            siteTitle={CURATOR_PROFILE.siteTitle}
            tagline={CURATOR_PROFILE.tagline}
            totalPublishedCount={publishedArtworks.length}
            isReducedMotion={isAmbientReduced}
            onSelectZone={handleSelectZone}
          />

          <ArtworkViewer
            artwork={activeArtwork}
            isCover={isCover}
            activeIndex={activeIndex}
            totalCount={totalCount}
            isReducedMotion={isReducedMotion}
            getSourceAnchorElement={getSourceAnchorElement}
            onClose={closeArtwork}
            onNext={selectNextArtwork}
            onPrevious={selectPreviousArtwork}
          />
        </>
      )}
    </>
  );
}

export default App;
