import { useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import type { ArtworkItem } from '../../types/gallery';
import {
  formatArchiveNumber,
  resolveArtworkSpatialLayout,
} from '../../data/artworks';
import { ArtworkFrame } from '../frame/ArtworkFrame';
import styles from './AiArtWing.module.css';

export interface AiArtWingProps {
  artworks: readonly ArtworkItem[];
  isReducedMotion: boolean;
  onSelectArtwork?: (
    artwork: ArtworkItem,
    triggerEl?: HTMLElement | null,
    contextCollection?: readonly ArtworkItem[]
  ) => void;
  onNavigateToPhotography?: () => void;
}

const SALON_FORMAT_FILTERS = {
  ALL: 'all',
  PORTRAIT: 'portrait',
  PANORAMIC: 'panoramic',
  SQUARE: 'square',
} as const;

type SalonFormatFilter =
  (typeof SALON_FORMAT_FILTERS)[keyof typeof SALON_FORMAT_FILTERS];

function matchesSalonFormat(artwork: ArtworkItem, filter: SalonFormatFilter): boolean {
  if (filter === SALON_FORMAT_FILTERS.ALL) return true;
  const ratio =
    artwork.image.height > 0 ? artwork.image.width / artwork.image.height : 1;
  if (filter === SALON_FORMAT_FILTERS.PORTRAIT) return ratio < 0.92;
  if (filter === SALON_FORMAT_FILTERS.PANORAMIC) return ratio > 1.12;
  return ratio >= 0.92 && ratio <= 1.12;
}

export function AiArtWing({
  artworks,
  isReducedMotion,
  onSelectArtwork,
  onNavigateToPhotography,
}: AiArtWingProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeFilter, setActiveFilter] = useState<SalonFormatFilter>(
    SALON_FORMAT_FILTERS.ALL
  );

  const filterCounts = useMemo(() => {
    return {
      all: artworks.length,
      portrait: artworks.filter((item) =>
        matchesSalonFormat(item, SALON_FORMAT_FILTERS.PORTRAIT)
      ).length,
      panoramic: artworks.filter((item) =>
        matchesSalonFormat(item, SALON_FORMAT_FILTERS.PANORAMIC)
      ).length,
      square: artworks.filter((item) =>
        matchesSalonFormat(item, SALON_FORMAT_FILTERS.SQUARE)
      ).length,
    };
  }, [artworks]);

  const filteredArtworks = useMemo(() => {
    return artworks.filter((item) => matchesSalonFormat(item, activeFilter));
  }, [artworks, activeFilter]);

  const handleFilterChange = (nextFilter: SalonFormatFilter) => {
    setActiveFilter(nextFilter);
    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
  };

  useGSAP(
    () => {
      if (isReducedMotion || filteredArtworks.length === 0) return;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const items = gsap.utils.toArray<HTMLElement>('[data-salon-item="true"]');
        if (items.length === 0) return;

        gsap.set(items, { autoAlpha: 0, y: 28 });

        ScrollTrigger.batch(items, {
          start: 'top 88%',
          once: true,
          onEnter: (batch) => {
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              duration: 0.78,
              stagger: 0.1,
              ease: 'power3.out',
              overwrite: true,
              clearProps: 'transform,opacity,visibility',
            });
          },
        });
      });
    },
    { scope: sectionRef, dependencies: [isReducedMotion, activeFilter, filteredArtworks.length] }
  );

  const totalCountLabel = formatArchiveNumber(artworks.length);
  const visibleCountLabel = formatArchiveNumber(filteredArtworks.length);

  return (
    <section
      id="ai-art"
      ref={sectionRef}
      className={styles.aiWingSection}
      aria-labelledby="ai-art-wing-title"
    >
      <div className={styles.wingContainer}>
        {/* 1. Exhibition Wing Header */}
        <header className={styles.wingHeader}>
          <div className={styles.headerTitleColumn}>
            <div className={styles.eyebrowRow}>
              <span className={styles.roomIndexBadge}>ROOM 03 · WING I</span>
              <span className={styles.wingSubtleTag}>
                NOVELAI LATENT ARCHIVE · ASYMMETRIC SALON
              </span>
            </div>
            <h2 id="ai-art-wing-title" className={styles.wingTitle}>
              Salon of Imagined Realms
              <span className={styles.wingTitleSub}>
                AI Art · NovelAI 幻想插画展翼 — 雾蓝天光下的非对称沙龙陈列
              </span>
            </h2>
          </div>

          <div className={styles.headerMetaColumn}>
            <p className={styles.curatorialStatement}>
              Every synthesis plate is suspended in a 12-column golden-ratio salon
              matrix with pearl-white passepartout framing and ambient color bleed.
              Hover on desktop to inspect morning glaze refraction, or filter by
              canvas proportion.
            </p>
            <div className={styles.wingLedgerStrip} aria-live="polite">
              <span>
                CURATED PLATES:{' '}
                <strong className={styles.ledgerCountStrong}>
                  {visibleCountLabel} / {totalCountLabel}
                </strong>
              </span>
              <span>MATBOARD: COMPACT SALON</span>
            </div>
          </div>
        </header>

        {/* 2. Format Filter Bar */}
        {artworks.length > 0 && (
          <div
            className={styles.filterToolbar}
            role="toolbar"
            aria-label="Filter AI Artworks by canvas proportion"
          >
            <div className={styles.filterGroup}>
              <span className={styles.filterLabel}>Canvas Format</span>
              <button
                type="button"
                className={`${styles.filterPill} ${
                  activeFilter === SALON_FORMAT_FILTERS.ALL
                    ? styles.filterPillActive
                    : ''
                }`}
                aria-pressed={activeFilter === SALON_FORMAT_FILTERS.ALL}
                onClick={() => handleFilterChange(SALON_FORMAT_FILTERS.ALL)}
              >
                <span>All Works</span>
                <span className={styles.filterPillCount}>({filterCounts.all})</span>
              </button>
              <button
                type="button"
                className={`${styles.filterPill} ${
                  activeFilter === SALON_FORMAT_FILTERS.PORTRAIT
                    ? styles.filterPillActive
                    : ''
                }`}
                aria-pressed={activeFilter === SALON_FORMAT_FILTERS.PORTRAIT}
                onClick={() => handleFilterChange(SALON_FORMAT_FILTERS.PORTRAIT)}
              >
                <span>Portrait</span>
                <span className={styles.filterPillCount}>
                  ({filterCounts.portrait})
                </span>
              </button>
              <button
                type="button"
                className={`${styles.filterPill} ${
                  activeFilter === SALON_FORMAT_FILTERS.PANORAMIC
                    ? styles.filterPillActive
                    : ''
                }`}
                aria-pressed={activeFilter === SALON_FORMAT_FILTERS.PANORAMIC}
                onClick={() => handleFilterChange(SALON_FORMAT_FILTERS.PANORAMIC)}
              >
                <span>Panoramic</span>
                <span className={styles.filterPillCount}>
                  ({filterCounts.panoramic})
                </span>
              </button>
              <button
                type="button"
                className={`${styles.filterPill} ${
                  activeFilter === SALON_FORMAT_FILTERS.SQUARE
                    ? styles.filterPillActive
                    : ''
                }`}
                aria-pressed={activeFilter === SALON_FORMAT_FILTERS.SQUARE}
                onClick={() => handleFilterChange(SALON_FORMAT_FILTERS.SQUARE)}
              >
                <span>Square 1:1</span>
                <span className={styles.filterPillCount}>
                  ({filterCounts.square})
                </span>
              </button>
            </div>

            <span className={styles.salonStatusHint}>
              {filteredArtworks.length === 1
                ? 'SOLO PEDESTAL FOCUS'
                : `${visibleCountLabel} PLATES IN SALON FLOW`}
            </span>
          </div>
        )}

        {/* 3. 12-Column Asymmetric Salon Matrix */}
        <div
          className={`${styles.salonMatrix} ${
            filteredArtworks.length === 1 ? styles.salonMatrixSingle : ''
          }`}
        >
          {filteredArtworks.length === 0 ? (
            <div className={styles.emptyArchiveCard} role="status">
              <span className={styles.emptyArchiveCode}>
                ARCHIVE NOTICE · WING I
              </span>
              <h3 className={styles.emptyArchiveTitle}>
                {artworks.length === 0
                  ? 'Wing I Collection Under Archival Preparation'
                  : 'No Plates Match This Canvas Proportion'}
              </h3>
              <p className={styles.emptyArchiveDesc}>
                {artworks.length === 0
                  ? 'The NovelAI illustration salon is currently awaiting published plates. New works added to the collection data will automatically populate this 12-column matrix.'
                  : 'Try resetting the proportion filter to inspect all published NovelAI plates in the salon.'}
              </p>
              {artworks.length > 0 && activeFilter !== SALON_FORMAT_FILTERS.ALL && (
                <button
                  type="button"
                  className={styles.resetFilterBtn}
                  onClick={() => handleFilterChange(SALON_FORMAT_FILTERS.ALL)}
                >
                  Show All {artworks.length} Works
                </button>
              )}
            </div>
          ) : (
            filteredArtworks.map((artwork, index) => {
              const slotIndex = index % 6;
              const layout = resolveArtworkSpatialLayout(artwork, index);
              const sequenceNum = formatArchiveNumber(index + 1);
              const aiMeta = artwork.aiMeta;
              const isPromptRestricted = aiMeta?.publicPromptVisible === false;

              const pedestalStyle = {
                '--pedestal-tint': artwork.image.dominantTint,
              } as CSSProperties;

              const specTokens = [
                aiMeta?.model ?? aiMeta?.generator,
                aiMeta?.sampler,
                aiMeta?.steps !== undefined ? `${aiMeta.steps} steps` : undefined,
                aiMeta?.cfgScale !== undefined ? `CFG ${aiMeta.cfgScale}` : undefined,
              ].filter((token): token is string => Boolean(token));

              return (
                <article
                  key={artwork.id}
                  className={`${styles.salonPedestal} ${styles.salonGridItem}`}
                  data-salon-slot={slotIndex}
                  data-col-span={layout.colSpan}
                  data-offset-y={layout.offsetY}
                  data-single-item={
                    filteredArtworks.length === 1 ? 'true' : undefined
                  }
                  data-salon-item="true"
                  style={pedestalStyle}
                >
                  <div className={styles.pedestalAura} aria-hidden="true" />

                  <div className={styles.pedestalTopBar}>
                    <span>
                      PLATE{' '}
                      <strong className={styles.pedestalSequenceIndex}>
                        {sequenceNum} / {visibleCountLabel}
                      </strong>
                    </span>
                    <span>
                      {aiMeta?.aspectSpec ??
                        `${artwork.image.width} × ${artwork.image.height}`}{' '}
                      · DEPTH L{layout.depthLayer}
                    </span>
                  </div>

                  <div className={styles.pedestalFrameStage}>
                    <ArtworkFrame
                      artwork={artwork}
                      isReducedMotion={isReducedMotion}
                      onSelect={
                        onSelectArtwork
                          ? (selected, triggerEl) =>
                              onSelectArtwork(
                                selected,
                                triggerEl,
                                activeFilter === SALON_FORMAT_FILTERS.ALL
                                  ? undefined
                                  : filteredArtworks
                              )
                          : undefined
                      }
                    />
                  </div>

                  <div className={styles.pedestalEditorialFooter}>
                    <p className={styles.pedestalDescription}>
                      {artwork.description}
                    </p>
                    <div className={styles.pedestalArchiveSpecs}>
                      <span className={styles.archiveSpecItem}>
                        <span className={styles.archiveSpecDot} aria-hidden="true" />
                        <span>
                          {specTokens.length > 0
                            ? specTokens.join(' · ')
                            : 'NovelAI Latent Synthesis Plate'}
                        </span>
                      </span>
                      <span>
                        {isPromptRestricted
                          ? 'ARCHIVE RECORD · CURATORIAL SUMMARY ONLY'
                          : 'ARCHIVE RECORD · PROMPT INDEXED'}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* 4. Transition Footer to Wing II (Photography) */}
        <footer className={styles.wingTransitionFooter}>
          <div className={styles.transitionCopy}>
            <span className={styles.transitionEyebrow}>
              ARCHITECTURAL PASSAGE · NEXT EXHIBITION WING
            </span>
            <p className={styles.transitionText}>
              Continue from latent light studies into the horizontal collector
              corridor of optical photography.
            </p>
          </div>

          {onNavigateToPhotography && (
            <button
              type="button"
              className={styles.proceedWingBtn}
              onClick={onNavigateToPhotography}
            >
              <span>Enter Wing II · Photography Corridor</span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </footer>
      </div>
    </section>
  );
}
