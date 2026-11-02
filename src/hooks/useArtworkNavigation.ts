import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ArtworkItem } from '../types/gallery';
import { preloadArtworkNeighbors } from '../utils/imageAssets';

/**
 * Finds the best matching `.frameViewportAnchor` element in the document for a given artwork ID.
 * If an artwork appears in both Entrance/Atrium and its exhibition wing, prefers the instance
 * closest to the current viewport center.
 */
export function findBestFrameAnchorForId(artworkId: string): HTMLElement | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(
      `[data-artwork-frame-id="${artworkId}"]`
    )
  );
  if (candidates.length === 0) {
    return null;
  }
  if (candidates.length === 1) {
    return candidates[0];
  }

  const viewportCenterY = (window.innerHeight || 900) / 2;
  let bestCandidate = candidates[0];
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const el of candidates) {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      continue;
    }
    const centerY = rect.top + rect.height / 2;
    const distance = Math.abs(centerY - viewportCenterY);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestCandidate = el;
    }
  }

  return bestCandidate;
}

export interface UseArtworkNavigationResult {
  activeArtwork: ArtworkItem | null;
  activeIndex: number;
  totalCount: number;
  navigationList: readonly ArtworkItem[];
  openArtwork: (
    artwork: ArtworkItem,
    triggerEl?: HTMLElement | null,
    contextCollection?: readonly ArtworkItem[]
  ) => void;
  closeArtwork: () => void;
  selectNextArtwork: () => void;
  selectPreviousArtwork: () => void;
  getSourceAnchorElement: (artworkId: string) => HTMLElement | null;
}

export function useArtworkNavigation(
  defaultCollection: readonly ArtworkItem[]
): UseArtworkNavigationResult {
  const [activeArtworkId, setActiveArtworkId] = useState<string | null>(null);
  const [scopedCollection, setScopedCollection] = useState<
    readonly ArtworkItem[] | null
  >(null);

  const triggerElementRef = useRef<HTMLElement | null>(null);
  const explicitAnchorRef = useRef<HTMLElement | null>(null);
  const explicitAnchorArtworkIdRef = useRef<string | null>(null);

  const navigationList = useMemo(() => {
    if (scopedCollection && scopedCollection.length > 0) {
      return scopedCollection;
    }
    return defaultCollection;
  }, [defaultCollection, scopedCollection]);

  const activeIndex = useMemo(() => {
    if (!activeArtworkId) {
      return -1;
    }
    return navigationList.findIndex((item) => item.id === activeArtworkId);
  }, [activeArtworkId, navigationList]);

  const activeArtwork = useMemo(() => {
    if (!activeArtworkId) {
      return null;
    }
    if (activeIndex >= 0) {
      return navigationList[activeIndex] ?? null;
    }
    return (
      defaultCollection.find((item) => item.id === activeArtworkId) ?? null
    );
  }, [activeArtworkId, activeIndex, defaultCollection, navigationList]);

  // Preload active and neighboring full-resolution images
  useEffect(() => {
    if (!activeArtworkId) {
      return;
    }
    preloadArtworkNeighbors(navigationList, activeArtworkId);
  }, [activeArtworkId, navigationList]);

  const openArtwork = useCallback(
    (
      artwork: ArtworkItem,
      triggerEl?: HTMLElement | null,
      contextCollection?: readonly ArtworkItem[]
    ) => {
      const resolvedTrigger =
        triggerEl ??
        (typeof document !== 'undefined'
          ? (document.activeElement as HTMLElement | null)
          : null);

      triggerElementRef.current = resolvedTrigger;

      const anchorFromTrigger =
        resolvedTrigger?.closest<HTMLElement>('[data-artwork-frame-id]') ??
        findBestFrameAnchorForId(artwork.id);

      explicitAnchorRef.current = anchorFromTrigger;
      explicitAnchorArtworkIdRef.current = artwork.id;

      setScopedCollection(
        contextCollection && contextCollection.length > 0
          ? contextCollection
          : null
      );
      setActiveArtworkId(artwork.id);
    },
    []
  );

  const closeArtwork = useCallback(() => {
    setActiveArtworkId(null);
    setScopedCollection(null);
    const invoker = triggerElementRef.current;
    if (invoker && typeof invoker.focus === 'function') {
      requestAnimationFrame(() => {
        invoker.focus({ preventScroll: true });
      });
    }
  }, []);

  const selectNextArtwork = useCallback(() => {
    if (navigationList.length <= 1 || !activeArtworkId) {
      return;
    }
    const currentIdx = navigationList.findIndex(
      (item) => item.id === activeArtworkId
    );
    const nextIdx =
      currentIdx >= 0 ? (currentIdx + 1) % navigationList.length : 0;
    const nextArtwork = navigationList[nextIdx];
    if (nextArtwork) {
      explicitAnchorRef.current = findBestFrameAnchorForId(nextArtwork.id);
      explicitAnchorArtworkIdRef.current = nextArtwork.id;
      setActiveArtworkId(nextArtwork.id);
    }
  }, [activeArtworkId, navigationList]);

  const selectPreviousArtwork = useCallback(() => {
    if (navigationList.length <= 1 || !activeArtworkId) {
      return;
    }
    const currentIdx = navigationList.findIndex(
      (item) => item.id === activeArtworkId
    );
    const prevIdx =
      currentIdx >= 0
        ? (currentIdx - 1 + navigationList.length) % navigationList.length
        : 0;
    const prevArtwork = navigationList[prevIdx];
    if (prevArtwork) {
      explicitAnchorRef.current = findBestFrameAnchorForId(prevArtwork.id);
      explicitAnchorArtworkIdRef.current = prevArtwork.id;
      setActiveArtworkId(prevArtwork.id);
    }
  }, [activeArtworkId, navigationList]);

  const getSourceAnchorElement = useCallback((artworkId: string) => {
    if (
      explicitAnchorArtworkIdRef.current === artworkId &&
      explicitAnchorRef.current &&
      document.body.contains(explicitAnchorRef.current)
    ) {
      return explicitAnchorRef.current;
    }
    return findBestFrameAnchorForId(artworkId);
  }, []);

  return {
    activeArtwork,
    activeIndex: activeIndex >= 0 ? activeIndex : 0,
    totalCount: navigationList.length,
    navigationList,
    openArtwork,
    closeArtwork,
    selectNextArtwork,
    selectPreviousArtwork,
    getSourceAnchorElement,
  };
}
