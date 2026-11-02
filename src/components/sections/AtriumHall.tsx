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
          <span className={styles.roomIndexBadge}>
            ROOM 02 · THE CENTRAL GLASS ATRIUM
          </span>
          <h2 id="atrium-hall-title" className={styles.atriumTitle}>
            Two Curated Wings of Light &amp; Stillness
          </h2>
          <p className={styles.atriumSubtitle}>
            步入雾蓝天光与奶油白拱廊交汇的中央分流展厅。在这里，空间向左右两翼延展：左翼呈献
            NovelAI 幻境插画沙龙，右翼通往克制留白的个人纪实与光影摄影长廊。
          </p>
        </div>

        {/* CSS 3D Colonnade Vault & Dual Wing Portals */}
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
                  <span className={styles.portalWingSub}>
                    Asymmetric Salon Matrix · 幻境插画馆
                  </span>
                  <h3 id="portal-ai-title" className={styles.portalWingTitle}>
                    AI Art — Ethereal Architecture &amp; Light
                  </h3>
                  <p className={styles.portalCuratorNote}>
                    以非对称沙龙画框矩阵陈列 NovelAI
                    生成作品。通过紧凑珍珠白内衬、悬停微倾角与银蓝环境色晕，展现超现实建筑与晨光静物的呼吸感。
                  </p>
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
                    <span>Enter AI Art Wing</span>
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </article>

              {/* ============================================================
                  RIGHT PORTAL: WING II — PHOTOGRAPHY
                  ============================================================ */}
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
                  <span className={styles.portalWingSub}>
                    Editorial Collector Corridor · 光影摄影廊
                  </span>
                  <h3
                    id="portal-photo-title"
                    className={styles.portalWingTitle}
                  >
                    Photography — Quiet Horizon &amp; Stone
                  </h3>
                  <p className={styles.portalCuratorNote}>
                    采用加宽象牙白典藏卡纸与充裕留白，构建杂志式横向浏览长廊。记录破晓水境、建筑几何切光与静谧的自然时刻。
                  </p>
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
                    <span>Enter Photography Wing</span>
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </article>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
