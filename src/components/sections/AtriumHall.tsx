import { siteCopy } from '../../content/visitor-site.ts';
import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { ArtworkItem } from '../../types/gallery';
import { formatArchiveNumber } from '../../data/artworks';
import { ArtworkFrame } from '../frame/ArtworkFrame';
import styles from './AtriumHall.module.css';

export interface AtriumHallProps {
  /** Featured portal artwork for AI Art Wing (undefined if wing has 0 published works) */
  aiPortalArtwork?: ArtworkItem;
  /** Featured portal artwork for Photography Wing (undefined if wing has 0 published works) */
  photoPortalArtwork?: ArtworkItem;
  /** Full list of published AI Art works for catalog preview strip */
  aiArtworks: ArtworkItem[];
  /** Full list of published Photography works for catalog preview strip */
  photoArtworks: ArtworkItem[];
  /** Effective reduced-motion flag */
  isReducedMotion: boolean;
  /** Navigate to a specific wing section */
  onEnterWing: (wingId: 'ai-art' | 'photography') => void;
  /** Artwork frame selection callback */
  onSelectArtwork?: (
    artwork: ArtworkItem,
    triggerEl?: HTMLElement | null
  ) => void;
}

export function AtriumHall({
  aiPortalArtwork,
  photoPortalArtwork,
  aiArtworks,
  photoArtworks,
  isReducedMotion,
  onEnterWing,
  onSelectArtwork,
}: AtriumHallProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const vaultStageRef = useRef<HTMLDivElement>(null);
  const leftPortalRef = useRef<HTMLElement>(null);
  const rightPortalRef = useRef<HTMLElement>(null);

  // 6.4 Spatial Z-Scrub Scroll Transition (Entrance -> Atrium)
  useGSAP(
    () => {
      const sectionEl = sectionRef.current;
      const headerEl = headerRef.current;
      const vaultStageEl = vaultStageRef.current;
      const leftPortalEl = leftPortalRef.current;
      const rightPortalEl = rightPortalRef.current;

      const entranceEditorialEl = document.querySelector<HTMLElement>(
        '[data-entrance-editorial="true"]'
      );
      const ambientVaultEl = document.querySelector<HTMLElement>(
        '[data-ambient-scroll-vault="true"]'
      );

      const resetSpatialProps = () => {
        const targets = [
          headerEl,
          vaultStageEl,
          leftPortalEl,
          rightPortalEl,
          entranceEditorialEl,
          ambientVaultEl,
        ].filter(Boolean);
        if (targets.length > 0) {
          gsap.set(targets, {
            clearProps: 'transform,opacity,visibility',
          });
        }
      };

      if (isReducedMotion || !sectionEl || !vaultStageEl) {
        resetSpatialProps();
        return;
      }

      const mm = gsap.matchMedia();

      // Desktop: Full CSS 3D spatial scrub (scale 1 -> 1.08 on arch vault + portal depth convergence)
      mm.add(
        '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
        () => {
          if (isReducedMotion) {
            resetSpatialProps();
            return undefined;
          }

          const scrubTl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionEl,
              start: 'top 92%',
              end: 'top 20%',
              scrub: 0.8,
            },
          });

          // 1. Entrance editorial copy gently recedes upward
          if (entranceEditorialEl) {
            scrubTl.fromTo(
              entranceEditorialEl,
              { y: 0, autoAlpha: 1 },
              {
                y: -36,
                autoAlpha: 0.22,
                ease: 'none',
                immediateRender: false,
              },
              0
            );
          }

          // 2. Ambient architectural arches expand outward (1 -> 1.08) to simulate camera stepping into Atrium
          if (ambientVaultEl) {
            scrubTl.fromTo(
              ambientVaultEl,
              { scale: 1, y: 0 },
              {
                scale: 1.08,
                y: -18,
                ease: 'none',
                immediateRender: false,
              },
              0
            );
          }

          // 3. Atrium header & 3D colonnade vault advance into focus
          if (headerEl) {
            scrubTl.fromTo(
              headerEl,
              { y: 28, autoAlpha: 0.2 },
              { y: 0, autoAlpha: 1, ease: 'power2.out' },
              0.05
            );
          }

          scrubTl.fromTo(
            vaultStageEl,
            { scale: 0.94, y: 38 },
            { scale: 1, y: 0, ease: 'power2.out' },
            0.08
          );

          // 4. Left & Right Wing Portals emerge from depth
          if (leftPortalEl) {
            scrubTl.fromTo(
              leftPortalEl,
              { y: 42, rotationY: 3.2, autoAlpha: 0.18 },
              { y: 0, rotationY: 0, autoAlpha: 1, ease: 'power2.out' },
              0.14
            );
          }

          if (rightPortalEl) {
            scrubTl.fromTo(
              rightPortalEl,
              { y: 52, rotationY: -3.2, autoAlpha: 0.18 },
              { y: 0, rotationY: 0, autoAlpha: 1, ease: 'power2.out' },
              0.2
            );
          }

          return () => {
            scrubTl.kill();
            resetSpatialProps();
          };
        }
      );

      // Tablet / Mobile: Compact vertical scroll transition without multi-layer scale
      mm.add(
        '(max-width: 1023px) and (prefers-reduced-motion: no-preference)',
        () => {
          if (isReducedMotion) {
            resetSpatialProps();
            return undefined;
          }

          const mobileTl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionEl,
              start: 'top 94%',
              end: 'top 42%',
              scrub: 0.5,
            },
          });

          if (headerEl) {
            mobileTl.fromTo(
              headerEl,
              { y: 18, autoAlpha: 0.3 },
              { y: 0, autoAlpha: 1, ease: 'power2.out' },
              0
            );
          }

          if (leftPortalEl && rightPortalEl) {
            mobileTl.fromTo(
              [leftPortalEl, rightPortalEl],
              { y: 24, autoAlpha: 0.25 },
              {
                y: 0,
                autoAlpha: 1,
                stagger: 0.1,
                ease: 'power2.out',
              },
              0.08
            );
          }

          return () => {
            mobileTl.kill();
            resetSpatialProps();
          };
        }
      );

      return () => {
        mm.revert();
        resetSpatialProps();
      };
    },
    { scope: sectionRef, dependencies: [isReducedMotion] }
  );

  return (
    <section
      id="atrium"
      ref={sectionRef}
      className={styles.atriumSection}
      aria-labelledby="atrium-hall-title"
    >
      <div className={styles.atriumContainer}>
        {/* Atrium Header & Architectural Axis */}
        <div ref={headerRef} className={styles.atriumHeader}>
          <div className={styles.axisConnector} aria-hidden="true" />
          <span className={styles.roomIndexBadge}>{siteCopy.atrium.eyebrow}</span>
          <h2 id="atrium-hall-title" className={styles.atriumTitle}>{siteCopy.atrium.title}</h2>
          <p className={styles.atriumSubtitle}>{siteCopy.atrium.intro}</p>
        </div>

        {/* CSS 3D Colonnade Vault & Dual Wing Portals */}
        {(siteCopy.visible['ai-art'] || siteCopy.visible.photography) && (
          <div ref={vaultStageRef} className={styles.atriumVaultStage}>
            <div className={styles.vaultColonnadeArch}>
              <div className={styles.vaultTopHorizon}>
                <span>ARCHITECTURAL PERSPECTIVE VAULT · 1.00 → 1.08 DEPTH</span>
                <span>SELECT AN EXHIBITION WING OR CONTINUE SCROLLING</span>
              </div>

              <div className={styles.portalsGrid}>
                {/* ============================================================
                    LEFT PORTAL: WING I — AI ART (NovelAI)
                    ============================================================ */}
                {siteCopy.visible['ai-art'] && (
                  <article
                    id="wing-portal-ai"
                    ref={leftPortalRef}
                    className={`${styles.wingPortalCard} ${styles.wingPortalAi}`}
                    aria-labelledby="portal-ai-title"
                  >
                    <div className={styles.portalTopMeta}>
                      <span className={`${styles.wingBadge} ${styles.wingBadgeAi}`}>
                        WING I · SALON OF IMAGINED REALMS
                      </span>
                      <span className={styles.wingCountTag}>
                        {formatArchiveNumber(aiArtworks.length)}{' '}
                        {aiArtworks.length === 1 ? 'PLATE' : 'PLATES'} · NOVELAI
                      </span>
                    </div>

                    <div className={styles.portalHeaderBlock}>
                      <span className={styles.portalWingSub}>{siteCopy.atrium.aiSubtitle}</span>
                      <h3 id="portal-ai-title" className={styles.portalWingTitle}>{siteCopy.atrium.aiTitle}</h3>
                      <p className={styles.portalCuratorNote}>{siteCopy.atrium.aiIntro}</p>
                    </div>

                    {aiPortalArtwork && (
                      <div className={styles.portalFrameShowcase}>
                        <div className={styles.portalFrameInnerAi}>
                          <ArtworkFrame
                            artwork={aiPortalArtwork}
                            isReducedMotion={isReducedMotion}
                            onSelect={onSelectArtwork}
                          />
                        </div>
                      </div>
                    )}

                    <div className={styles.collectionRoster}>
                      <div className={styles.rosterHeader}>
                        <span>WING I ARCHIVE ROSTER</span>
                        <span>
                          {aiArtworks.length > 0
                            ? Array.from(
                                new Set(aiArtworks.map((item) => item.aspectRatio))
                              ).join(' · ')
                            : 'CURATION IN PREPARATION'}
                        </span>
                      </div>
                      <div className={styles.rosterChips}>
                        {aiArtworks.map((item) => (
                          <span key={item.id} className={styles.rosterChip}>
                            <span className={styles.rosterChipCode}>
                              {item.catalogNumber.replace('ARC · ', '')}
                            </span>
                            <span>{item.title}</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className={styles.portalFooter}>
                      <span className={styles.portalSpatialSpec}>
                        12-Column Asymmetric Salon Layout
                      </span>
                      <button
                        type="button"
                        className={styles.enterWingBtn}
                        onClick={() => onEnterWing('ai-art')}
                      >
                        <span>{siteCopy.atrium.aiEnter}</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </div>
                  </article>
                )}

                {/* ============================================================
                    RIGHT PORTAL: WING II — PHOTOGRAPHY
                    ============================================================ */}
                {siteCopy.visible.photography && (
                  <article
                    id="wing-portal-photo"
                    ref={rightPortalRef}
                    className={`${styles.wingPortalCard} ${styles.wingPortalPhoto}`}
                    aria-labelledby="portal-photo-title"
                  >
                    <div className={styles.portalTopMeta}>
                      <span
                        className={`${styles.wingBadge} ${styles.wingBadgePhoto}`}
                      >
                        WING II · CORRIDOR OF CAPTURED LIGHT
                      </span>
                      <span className={styles.wingCountTag}>
                        {formatArchiveNumber(photoArtworks.length)}{' '}
                        {photoArtworks.length === 1 ? 'PLATE' : 'PLATES'} · STILL
                        FRAME
                      </span>
                    </div>

                    <div className={styles.portalHeaderBlock}>
                      <span className={styles.portalWingSub}>{siteCopy.atrium.photoSubtitle}</span>
                      <h3
                        id="portal-photo-title"
                        className={styles.portalWingTitle}
                      >{siteCopy.atrium.photoTitle}</h3>
                      <p className={styles.portalCuratorNote}>{siteCopy.atrium.photoIntro}</p>
                    </div>

                    {photoPortalArtwork && (
                      <div className={styles.portalFrameShowcase}>
                        <div className={styles.portalFrameInnerPhoto}>
                          <ArtworkFrame
                            artwork={photoPortalArtwork}
                            isReducedMotion={isReducedMotion}
                            onSelect={onSelectArtwork}
                          />
                        </div>
                      </div>
                    )}

                    <div className={styles.collectionRoster}>
                      <div className={styles.rosterHeader}>
                        <span>WING II ARCHIVE ROSTER</span>
                        <span>
                          {photoArtworks.length > 0
                            ? Array.from(
                                new Set(
                                  photoArtworks.map((item) => item.aspectRatio)
                                )
                              ).join(' · ')
                            : 'CURATION IN PREPARATION'}
                        </span>
                      </div>
                      <div className={styles.rosterChips}>
                        {photoArtworks.map((item) => (
                          <span key={item.id} className={styles.rosterChip}>
                            <span className={styles.rosterChipCode}>
                              {item.catalogNumber.replace('ARC · ', '')}
                            </span>
                            <span>{item.title}</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className={styles.portalFooter}>
                      <span className={styles.portalSpatialSpec}>
                        Desktop Scroll Corridor · Mobile Touch Snap
                      </span>
                      <button
                        type="button"
                        className={styles.enterWingBtn}
                        onClick={() => onEnterWing('photography')}
                      >
                        <span>{siteCopy.atrium.photoEnter}</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </div>
                  </article>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
