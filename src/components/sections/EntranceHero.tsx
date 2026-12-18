import { siteCopy } from '../../content/visitor-site.ts';
import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { ArtworkItem } from '../../types/gallery';
import { formatArchiveNumber } from '../../data/artworks';
import { usePointerParallax } from '../../hooks/usePointerParallax';
import { ArtworkFrame } from '../frame/ArtworkFrame';
import styles from './EntranceHero.module.css';

export interface EntranceHeroProps {
  /** Null explicitly clears the frame; undefined is the empty legacy collection. */
  featuredArtwork: ArtworkItem | null | undefined;
  isIndependentCover: boolean;
  /** Total published artworks across all wings (dynamically computed, never hardcoded) */
  totalPublishedCount: number;
  /** Effective reduced-motion flag */
  isReducedMotion: boolean;
  /** Smooth navigation handler to Atrium or exhibition wings */
  onNavigateSection: (sectionId: string) => void;
  /** Artwork frame selection callback (connects to FLIP viewer in Batch D) */
  onSelectArtwork?: (
    artwork: ArtworkItem,
    triggerEl?: HTMLElement | null
  ) => void;
}

export function EntranceHero({
  featuredArtwork,
  isIndependentCover,
  totalPublishedCount,
  isReducedMotion,
  onNavigateSection,
  onSelectArtwork,
}: EntranceHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const heroFrameLayerRef = useRef<HTMLDivElement>(null);
  const heroRevealRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);
  const hasPlayedRevealRef = useRef<boolean>(false);

  // 6.2 Desktop Multi-Layer Damped Pointer Parallax (0px displacement on text)
  usePointerParallax({
    scopeRef: sectionRef,
    heroFrameLayerRef,
    isReducedMotion,
  });

  // 6.1 Morning Reveal Entrance Timeline (1.35s power3.out + immediate skip on scroll/click)
  useGSAP(
    () => {
      const sectionEl = sectionRef.current;
      const revealFrameEl = heroRevealRef.current;
      const haloEl = haloRef.current;
      if (!sectionEl || !revealFrameEl) {
        return;
      }

      const revealLines = gsap.utils.toArray<HTMLElement>(
        '[data-entrance-reveal="line"]',
        sectionEl
      );
      const ambientMistEl = document.querySelector<HTMLElement>(
        '[data-morning-mist="true"]'
      );

      const clearRevealInlineProps = () => {
        gsap.set(revealFrameEl, {
          autoAlpha: 1,
          scale: 1,
          y: 0,
          clearProps: 'filter,willChange',
        });
        gsap.set(revealLines, {
          autoAlpha: 1,
          y: 0,
          clearProps: 'willChange',
        });
        if (haloEl) {
          gsap.set(haloEl, { autoAlpha: 1 });
        }
        if (ambientMistEl) {
          gsap.set(ambientMistEl, { clearProps: 'opacity,visibility' });
        }
      };

      // Reduced motion or subsequent re-renders: present final crisp state immediately
      if (isReducedMotion || hasPlayedRevealRef.current) {
        clearRevealInlineProps();
        return;
      }

      const isDesktopViewport = window.matchMedia('(min-width: 1024px)').matches;

      // Initial pre-reveal state
      if (haloEl) {
        gsap.set(haloEl, { autoAlpha: 0 });
      }
      if (ambientMistEl) {
        gsap.set(ambientMistEl, { autoAlpha: 0 });
      }
      gsap.set(revealFrameEl, {
        autoAlpha: 0,
        scale: 0.96,
        y: isDesktopViewport ? 0 : 14,
        filter: isDesktopViewport ? 'blur(8px)' : 'none',
        willChange: isDesktopViewport ? 'transform, opacity, filter' : 'transform, opacity',
      });
      gsap.set(revealLines, {
        autoAlpha: 0,
        y: 18,
        willChange: 'transform, opacity',
      });

      let isFinished = false;
      let decodeTimerId: number | null = null;

      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: 'power3.out' },
        onComplete: () => {
          isFinished = true;
          hasPlayedRevealRef.current = true;
          clearRevealInlineProps();
          removeSkipListeners();
        },
      });

      // 0.00s: Morning mist skylight & halo fade in
      if (ambientMistEl) {
        tl.to(
          ambientMistEl,
          {
            autoAlpha: 1,
            duration: 0.9,
          },
          0
        );
      }
      if (haloEl) {
        tl.to(
          haloEl,
          {
            autoAlpha: 1,
            duration: 0.9,
          },
          0
        );
      }

      // 0.15s: Hero focal frame scale(0.96 -> 1) + desktop blur(8px -> 0px)
      tl.to(
        revealFrameEl,
        {
          autoAlpha: 1,
          scale: 1,
          y: 0,
          filter: isDesktopViewport ? 'blur(0px)' : 'none',
          duration: 1.05,
        },
        0.15
      );

      // 0.35s: Staggered typography, actions & scroll cue reveal (total timeline ~1.35s)
      tl.to(
        revealLines,
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.72,
          stagger: 0.055,
        },
        0.35
      );

      const skipRevealImmediately = () => {
        if (isFinished) {
          return;
        }
        isFinished = true;
        hasPlayedRevealRef.current = true;
        if (decodeTimerId !== null) {
          window.clearTimeout(decodeTimerId);
          decodeTimerId = null;
        }
        tl.progress(1);
        clearRevealInlineProps();
        removeSkipListeners();
      };

      function removeSkipListeners() {
        window.removeEventListener('wheel', skipRevealImmediately);
        window.removeEventListener('touchmove', skipRevealImmediately);
        window.removeEventListener('scroll', skipRevealImmediately);
        window.removeEventListener('pointerdown', skipRevealImmediately);
        window.removeEventListener('keydown', skipRevealImmediately);
      }

      window.addEventListener('wheel', skipRevealImmediately, { passive: true });
      window.addEventListener('touchmove', skipRevealImmediately, {
        passive: true,
      });
      window.addEventListener('scroll', skipRevealImmediately, { passive: true });
      window.addEventListener('pointerdown', skipRevealImmediately, {
        passive: true,
      });
      window.addEventListener('keydown', skipRevealImmediately);

      // Start timeline once hero image finishes decoding or after 600ms fallback
      const startReveal = () => {
        if (isFinished) {
          return;
        }
        if (decodeTimerId !== null) {
          window.clearTimeout(decodeTimerId);
          decodeTimerId = null;
        }
        tl.play(0);
      };

      const heroImg = revealFrameEl.querySelector('img');
      if (!heroImg || heroImg.complete) {
        startReveal();
      } else {
        heroImg.addEventListener('load', startReveal, { once: true });
        heroImg.addEventListener('error', startReveal, { once: true });
        decodeTimerId = window.setTimeout(startReveal, 600);
      }

      return () => {
        if (decodeTimerId !== null) {
          window.clearTimeout(decodeTimerId);
        }
        if (heroImg) {
          heroImg.removeEventListener('load', startReveal);
          heroImg.removeEventListener('error', startReveal);
        }
        removeSkipListeners();
      };
    },
    { scope: sectionRef, dependencies: [isReducedMotion] }
  );

  return (
    <section
      id="entrance"
      ref={sectionRef}
      className={styles.entranceSection}
      aria-labelledby="entrance-hero-title"
    >
      <div className={styles.entranceContainer}>
        {/* Left Column: Curatorial Editorial & Navigation (Stationary 0px Parallax) */}
        <div
          className={styles.editorialColumn}
          data-entrance-editorial="true"
        >
          <div className={styles.eyebrowRow} data-entrance-reveal="line">
            <span className={styles.eyebrowDot} aria-hidden="true" />
            <span className={styles.eyebrowText}>{siteCopy.entrance.eyebrow}</span>
          </div>

          <div className={styles.titleBlock} data-entrance-reveal="line">
            <h1 id="entrance-hero-title" className={styles.heroTitle}>
              <span className={styles.titleLinePrimary}>{siteCopy.entrance.titleFirst}</span>
              <span className={styles.titleLineOffset}>
                <span className={styles.titleRule} aria-hidden="true" />
                <span className={styles.titleItalicWord}>{siteCopy.entrance.titleSecond}</span>
                <span className={styles.titleChineseSub}>{siteCopy.entrance.titleChinese}</span>
              </span>
            </h1>
            <p className={styles.poeticLead}>{siteCopy.entrance.lead}</p>
          </div>

          <p className={styles.curatorialIntro} data-entrance-reveal="line">{siteCopy.entrance.intro}</p>

          {(siteCopy.visible.atrium || siteCopy.visible['ai-art'] || siteCopy.visible.photography) && (
            <div className={styles.actionsRow} data-entrance-reveal="line">
              {siteCopy.visible.atrium && (
                <button
                  type="button"
                  className={styles.enterGalleryBtn}
                  onClick={() => onNavigateSection('atrium')}
                >
                  <span>{siteCopy.entrance.enter}</span>
                  <span className={styles.enterBtnArrow} aria-hidden="true">
                    ↓
                  </span>
                </button>
              )}

              {(siteCopy.visible['ai-art'] || siteCopy.visible.photography) && (
                <div
                  className={styles.wingQuickGroup}
                  role="group"
                  aria-label="Direct Exhibition Wing Shortcuts"
                >
                  {siteCopy.visible['ai-art'] && (
                    <button
                      type="button"
                      className={styles.wingQuickBtn}
                      onClick={() => onNavigateSection('ai-art')}
                    >
                      <span className={styles.wingQuickIndex}>WING I</span>
                      <span>{siteCopy.entrance.ai}</span>
                    </button>
                  )}
                  {siteCopy.visible.photography && (
                    <button
                      type="button"
                      className={styles.wingQuickBtn}
                      onClick={() => onNavigateSection('photography')}
                    >
                      <span className={styles.wingQuickIndex}>WING II</span>
                      <span>{siteCopy.entrance.photo}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className={styles.datumLedger} data-entrance-reveal="line">
            <div className={styles.datumItem}>
              <span className={styles.datumValue}>
                {formatArchiveNumber(totalPublishedCount)}{' '}
                {totalPublishedCount === 1 ? 'Plate' : 'Plates'}
              </span>
              <span className={styles.datumLabel}>Curated Archive</span>
            </div>
            {(siteCopy.visible['ai-art'] || siteCopy.visible.photography) && (
              <div className={styles.datumItem}>
                <span className={styles.datumValue}>
                  {formatArchiveNumber(Number(siteCopy.visible['ai-art']) + Number(siteCopy.visible.photography))}{' '}
                  {siteCopy.visible['ai-art'] === siteCopy.visible.photography ? 'Wings' : 'Wing'}
                </span>
                <span className={styles.datumLabel}>
                  {siteCopy.visible['ai-art'] && siteCopy.visible.photography ? 'AI Art & Still Frame'
                    : siteCopy.visible['ai-art'] ? siteCopy.nav['ai-art'] : siteCopy.nav.photography}
                </span>
              </div>
            )}
            <div className={styles.datumItem}>
              <span className={styles.datumValue}>Room 01</span>
              <span className={styles.datumLabel}>Morning Skylight Hall</span>
            </div>
          </div>
        </div>

        {/* Right Column: Floating Focal Pearl ArtworkFrame with Layered Parallax */}
        {featuredArtwork !== null && (
          <div className={styles.focalStageColumn}>
            <div ref={haloRef} className={styles.heroHalo} aria-hidden="true" />
            <div
              className={styles.architecturalArchBackdrop}
              aria-hidden="true"
            />

            <div ref={heroFrameLayerRef} className={styles.heroParallaxWrapper}>
              <div ref={heroRevealRef} className={styles.heroRevealWrapper}>
                {featuredArtwork && (
                  <ArtworkFrame
                    artwork={featuredArtwork}
                    priority={true}
                    isReducedMotion={isReducedMotion}
                    onSelect={onSelectArtwork}
                  />
                )}
              </div>
            </div>

            <div
              className={styles.frameCoordinatePlaque}
              data-entrance-reveal="line"
            >
              {featuredArtwork ? (
                <>
                  <span>{isIndependentCover ? '首页封面' : 'FOCAL PLATE · ' + featuredArtwork.catalogNumber}</span>
                  <span>
                    {featuredArtwork.aspectRatio} · {featuredArtwork.createdAt}
                  </span>
                </>
              ) : (
                <span role="status">No artworks are currently on display.</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Scroll Exploration Bar */}
      {siteCopy.visible.atrium && (
        <div className={styles.scrollCueRow} data-entrance-reveal="line">
          <button
            type="button"
            className={styles.scrollExploreBtn}
            onClick={() => onNavigateSection('atrium')}
          >
            <span className={styles.scrollStem} aria-hidden="true">
              <span className={styles.scrollStemPulse} />
            </span>
            <span>{siteCopy.entrance.scroll}</span>
          </button>

          <span className={styles.scrollCueNote}>{siteCopy.entrance.scrollNote}</span>
        </div>
      )}
    </section>
  );
}
