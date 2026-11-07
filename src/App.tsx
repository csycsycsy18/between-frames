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
  ARTWORKS_COLLECTION,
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

const LazyDesignSystemShowcase = lazy(() =>
  import('./components/atelier/DesignSystemShowcase').then((module) => ({
    default: module.DesignSystemShowcase,
  }))
);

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

  const {
    activeArtwork,
    activeIndex,
    totalCount,
    openArtwork,
    closeArtwork,
    selectNextArtwork,
    selectPreviousArtwork,
    getSourceAnchorElement,
  } = useArtworkNavigation(publishedArtworks);

  const { gyroStatus, toggleGyroscope } = useGyroscopeController({
    isReducedMotion,
    isModalOpen: Boolean(activeArtwork),
  });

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
    if (activeArtwork) {
      closeArtwork();
    }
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
    let cachedOffsets = {
      atrium: 0,
      aiArt: 0,
      photo: 0,
      about: 0,
      viewportH: window.innerHeight || 900,
    };

    const refreshOffsets = () => {
      const atriumEl = document.getElementById('atrium');
      const aiArtEl = document.getElementById('ai-art');
      const photoEl = document.getElementById('photography');
      const aboutEl = document.getElementById('about');
      cachedOffsets = {
        atrium: atriumEl ? getLayoutOffsetTop(atriumEl) : 0,
        aiArt: aiArtEl ? getLayoutOffsetTop(aiArtEl) : 0,
        photo: photoEl ? getLayoutOffsetTop(photoEl) : 0,
        about: aboutEl ? getLayoutOffsetTop(aboutEl) : 0,
        viewportH: window.innerHeight || 900,
      };
    };

    refreshOffsets();

    const evaluateActiveZone = () => {
      rafId = null;
      if (isProgrammaticScrollRef.current) {
        return;
      }

      const scrollY = window.scrollY;
      const { atrium, aiArt, photo, about, viewportH } = cachedOffsets;

      let nextZone = 'entrance';
      if (about > 0 && scrollY >= about - viewportH * 0.42) {
        nextZone = 'about';
      } else if (photo > 0 && scrollY >= photo - viewportH * 0.38) {
        nextZone = 'photography';
      } else if (aiArt > 0 && scrollY >= aiArt - viewportH * 0.38) {
        nextZone = 'ai-art';
      } else if (atrium > 0 && scrollY >= atrium - viewportH * 0.45) {
        nextZone = 'atrium';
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
              totalPublishedCount={publishedArtworks.length}
              isReducedMotion={isReducedMotion}
              onNavigateSection={handleSelectZone}
              onSelectArtwork={handleSelectGlobalArtwork}
            />

            {/* 5.2 Atrium — Central Glass Hall & Dual Wing Portals */}
            <AtriumHall
              aiPortalArtwork={aiPortalArtwork}
              photoPortalArtwork={photoPortalArtwork}
              aiArtworks={aiArtworks}
              photoArtworks={photoArtworks}
              isReducedMotion={isReducedMotion}
              onEnterWing={handleEnterWing}
              onSelectArtwork={handleSelectGlobalArtwork}
            />

            {/* 5.3 Wing I — AI Art · NovelAI Asymmetric Salon */}
            <AiArtWing
              artworks={aiArtworks}
              isReducedMotion={isReducedMotion}
              onSelectArtwork={handleSelectAiArtwork}
              onNavigateToPhotography={() => handleSelectZone('photography')}
            />

            {/* 5.4 Wing II — Photography Horizontal Collector Corridor */}
            <PhotographyWing
              artworks={photoArtworks}
              isReducedMotion={isReducedMotion}
              onSelectArtwork={handleSelectPhotoArtwork}
            />

            {/* 5.5 Room 05 — Curator & Creative Space (About Pavilion) */}
            <AboutSpace
              profile={CURATOR_PROFILE}
              totalArtworksCount={publishedArtworks.length}
              aiArtworksCount={aiArtworks.length}
              photoArtworksCount={photoArtworks.length}
              isReducedMotion={isReducedMotion}
              onNavigateZone={handleSelectZone}
              onOpenAtelier={handleToggleAtelier}
            />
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
