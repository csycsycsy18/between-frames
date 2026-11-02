import { useCallback, useMemo, useRef, useState } from 'react';
import type {
  CSSProperties,
  KeyboardEvent,
  MouseEvent,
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
import styles from './ArtworkViewer.module.css';

export interface ArtworkViewerProps {
  artwork: ArtworkItem | null;
  activeIndex: number;
  totalCount: number;
  isReducedMotion: boolean;
  onClose: () => void;
  onNext: () => void;
  onPrevious: () => void;
  getSourceAnchorElement: (artworkId: string) => HTMLElement | null;
}

export function ArtworkViewer({
  artwork,
  activeIndex,
  totalCount,
  isReducedMotion,
  onClose,
  onNext,
  onPrevious,
  getSourceAnchorElement,
}: ArtworkViewerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const viewerFrameRef = useRef<HTMLDivElement>(null);
  const topBarRef = useRef<HTMLElement>(null);
  const bottomBarRef = useRef<HTMLElement>(null);
  const dossierRef = useRef<HTMLElement>(null);
  const isClosingRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const [isDossierOpen, setIsDossierOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [prevArtworkId, setPrevArtworkId] = useState<string | null>(
    artwork?.id ?? null
  );

  if ((artwork?.id ?? null) !== prevArtworkId) {
    setPrevArtworkId(artwork?.id ?? null);
    setImgFailed(false);
  }

  const archive = useMemo(
    () => (artwork ? resolveArtworkArchive(artwork) : null),
    [artwork]
  );

  const finalizeClose = useCallback(() => {
    isClosingRef.current = false;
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

    if (isReducedMotion) {
      finalizeClose();
      return;
    }

    const stageFrameEl = viewerFrameRef.current;
    const sourceAnchorEl = getSourceAnchorElement(artwork.id);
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
        const tween = Flip.fit(stageFrameEl, sourceAnchorEl, {
          duration: 0.42,
          ease: 'power3.inOut',
          scale: true,
          onComplete: finalizeClose,
        });
        if (!tween) {
          finalizeClose();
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
        const sourceAnchorEl = getSourceAnchorElement(artwork.id);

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
          { autoAlpha: 0.28, scale: 0.985 },
          {
            autoAlpha: 1,
            scale: 1,
            duration: 0.3,
            ease: 'power2.out',
            clearProps: 'transform,opacity,visibility',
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
      handleRequestClose();
    } else if (event.key === 'ArrowRight' && totalCount > 1) {
      event.preventDefault();
      onNext();
    } else if (event.key === 'ArrowLeft' && totalCount > 1) {
      event.preventDefault();
      onPrevious();
    } else if (event.key === 'i' || event.key === 'I') {
      event.preventDefault();
      setIsDossierOpen((prev) => !prev);
    }
  };

  const handleBackdropClick = (event: MouseEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) {
      handleRequestClose();
    }
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (!touch) {
      return;
    }
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const touch = event.changedTouches[0];
    if (!start || !touch) {
      return;
    }
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    // Horizontal swipe -> Prev / Next artwork
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3 && totalCount > 1) {
      if (dx < 0) {
        onNext();
      } else {
        onPrevious();
      }
      return;
    }

    // Vertical swipe down -> Close viewer
    if (dy > 75 && Math.abs(dy) > Math.abs(dx) * 1.5) {
      handleRequestClose();
    }
  };

  const isAiArt = artwork?.category === ARTWORK_CATEGORIES.AI_ART;
  const sequenceLabel = `${formatArchiveNumber(
    artwork ? activeIndex + 1 : 0
  )} / ${formatArchiveNumber(totalCount)}`;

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
          {/* 1. Top HUD Bar */}
          <header ref={topBarRef} className={styles.viewerTopBar}>
            <div className={styles.topMetaLeft} aria-live="polite">
              <span className={styles.sequenceBadge}>
                PLATE {sequenceLabel}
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

          {/* 2. Center Stage + Collapsible Archive Dossier */}
          <div
            className={styles.viewerMainStage}
            data-dossier-open={isDossierOpen ? 'true' : 'false'}
            onClick={handleBackdropClick}
          >
            <div
              className={styles.canvasStageColumn}
              onClick={handleBackdropClick}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <div
                ref={viewerFrameRef}
                className={styles.viewerFrameBevel}
                data-flip-id={`viewer-shared-${artwork.id}`}
                style={
                  {
                    '--viewer-aspect': `${artwork.image.width} / ${artwork.image.height}`,
                  } as CSSProperties
                }
              >
                <div className={styles.viewerMatboard}>
                  <div className={styles.viewerImageViewport}>
                    {!imgFailed ? (
                      <img
                        key={artwork.id}
                        src={artwork.image.full || artwork.image.display}
                        alt={`${artwork.title} — ${artwork.subtitle}`}
                        width={artwork.image.width}
                        height={artwork.image.height}
                        decoding="async"
                        className={styles.viewerFullImage}
                        onError={() => setImgFailed(true)}
                      />
                    ) : (
                      <div
                        className={styles.viewerFallbackPlate}
                        role="img"
                        aria-label={`${artwork.title} archive placeholder plate`}
                      >
                        <span>{artwork.catalogNumber} · ARCHIVE PLATE</span>
                        <strong>{artwork.title}</strong>
                        <span>Archive Plate Preparing</span>
                      </div>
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
                      Sample placeholder record — replace in{' '}
                      <code>src/data/artworks.ts</code>.
                    </p>
                  )}
                </div>
              </aside>
            )}
          </div>

          {/* 3. Bottom HUD Bar */}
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

            <div className={styles.bottomNavControls}>
              <span className={styles.keyboardHintText}>
                KEYS: ← / → NAVIGATE · I DOSSIER · ESC CLOSE
              </span>
              <button
                type="button"
                className={styles.navStepBtn}
                disabled={totalCount <= 1}
                aria-label="Previous artwork in exhibition"
                onClick={onPrevious}
              >
                ← Prev Plate
              </button>
              <button
                type="button"
                className={styles.navStepBtn}
                disabled={totalCount <= 1}
                aria-label="Next artwork in exhibition"
                onClick={onNext}
              >
                Next Plate →
              </button>
            </div>
          </footer>
        </div>
      )}
    </dialog>
  );
}
