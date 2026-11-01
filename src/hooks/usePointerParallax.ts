import { type RefObject } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

export interface UsePointerParallaxOptions {
  /** Container scope ref for GSAP context cleanup */
  scopeRef: RefObject<HTMLElement | null>;
  /** Target wrapper around the Entrance hero frame (±12px shift + ±2.5deg 3D rotation) */
  heroFrameLayerRef: RefObject<HTMLElement | null>;
  /** Effective reduced-motion flag (true if OS reduce or manual Reduced is active) */
  isReducedMotion: boolean;
}

/**
 * Desktop-only multi-layer damped pointer parallax (Stage 1.2 / 6.2).
 * - Distant mist skylight (`[data-parallax-layer="distant"]`): ±8px
 * - Mid architectural arches (`[data-parallax-layer="mid-arch"]`): ±16px
 * - Hero focal frame (`heroFrameLayerRef`): ±12px + ±2.5deg 3D rotation
 * - Typography layers are strictly excluded (0px displacement).
 */
export function usePointerParallax({
  scopeRef,
  heroFrameLayerRef,
  isReducedMotion,
}: UsePointerParallaxOptions): void {
  useGSAP(
    () => {
      const distantEl = document.querySelector<HTMLElement>(
        '[data-parallax-layer="distant"]'
      );
      const midArchEl = document.querySelector<HTMLElement>(
        '[data-parallax-layer="mid-arch"]'
      );
      const heroFrameEl = heroFrameLayerRef.current;

      const resetAllLayers = () => {
        if (distantEl) {
          gsap.set(distantEl, { x: 0, y: 0 });
        }
        if (midArchEl) {
          gsap.set(midArchEl, { x: 0, y: 0 });
        }
        if (heroFrameEl) {
          gsap.set(heroFrameEl, {
            x: 0,
            y: 0,
            rotationX: 0,
            rotationY: 0,
          });
        }
      };

      if (isReducedMotion) {
        resetAllLayers();
        return;
      }

      const mm = gsap.matchMedia();

      mm.add(
        '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
        () => {
          if (isReducedMotion) {
            resetAllLayers();
            return undefined;
          }

          if (heroFrameEl) {
            gsap.set(heroFrameEl, {
              transformPerspective: 1200,
              transformStyle: 'preserve-3d',
            });
          }

          const tweenConfig = {
            duration: 0.65,
            ease: 'power3.out',
          };

          const distantXTo = distantEl
            ? gsap.quickTo(distantEl, 'x', tweenConfig)
            : null;
          const distantYTo = distantEl
            ? gsap.quickTo(distantEl, 'y', tweenConfig)
            : null;

          const midXTo = midArchEl
            ? gsap.quickTo(midArchEl, 'x', tweenConfig)
            : null;
          const midYTo = midArchEl
            ? gsap.quickTo(midArchEl, 'y', tweenConfig)
            : null;

          const heroXTo = heroFrameEl
            ? gsap.quickTo(heroFrameEl, 'x', tweenConfig)
            : null;
          const heroYTo = heroFrameEl
            ? gsap.quickTo(heroFrameEl, 'y', tweenConfig)
            : null;
          const heroRotYTo = heroFrameEl
            ? gsap.quickTo(heroFrameEl, 'rotationY', tweenConfig)
            : null;
          const heroRotXTo = heroFrameEl
            ? gsap.quickTo(heroFrameEl, 'rotationX', tweenConfig)
            : null;

          let viewportW = window.innerWidth || 1440;
          let viewportH = window.innerHeight || 900;
          let isHeroInView = window.scrollY <= viewportH * 0.85;

          const returnToOrigin = () => {
            distantXTo?.(0);
            distantYTo?.(0);
            midXTo?.(0);
            midYTo?.(0);
            heroXTo?.(0);
            heroYTo?.(0);
            heroRotYTo?.(0);
            heroRotXTo?.(0);
          };

          const handleResize = () => {
            viewportW = window.innerWidth || 1440;
            viewportH = window.innerHeight || 900;
            isHeroInView = window.scrollY <= viewportH * 0.85;
          };

          const handleScroll = () => {
            const nowInView = window.scrollY <= viewportH * 0.85;
            if (isHeroInView && !nowInView) {
              returnToOrigin();
            }
            isHeroInView = nowInView;
          };

          const handlePointerMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch' || !isHeroInView) {
              return;
            }

            // Normalized coordinates in [-1, 1]
            const normX = gsap.utils.clamp(
              -1,
              1,
              (event.clientX / viewportW - 0.5) * 2
            );
            const normY = gsap.utils.clamp(
              -1,
              1,
              (event.clientY / viewportH - 0.5) * 2
            );

            // Distant mist skylight: ±8px
            distantXTo?.(normX * 8);
            distantYTo?.(normY * 8);

            // Mid-depth architectural arches: ±16px
            midXTo?.(normX * 16);
            midYTo?.(normY * 16);

            // Hero focal frame: ±12px + ±2.5deg 3D rotation
            heroXTo?.(normX * 12);
            heroYTo?.(normY * 12);
            heroRotYTo?.(normX * 2.5);
            heroRotXTo?.(-normY * 2.5);
          };

          const handlePointerLeave = () => {
            returnToOrigin();
          };

          window.addEventListener('pointermove', handlePointerMove, {
            passive: true,
          });
          document.documentElement.addEventListener(
            'pointerleave',
            handlePointerLeave
          );
          window.addEventListener('blur', handlePointerLeave);
          window.addEventListener('resize', handleResize, { passive: true });
          window.addEventListener('scroll', handleScroll, { passive: true });

          return () => {
            window.removeEventListener('pointermove', handlePointerMove);
            document.documentElement.removeEventListener(
              'pointerleave',
              handlePointerLeave
            );
            window.removeEventListener('blur', handlePointerLeave);
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('scroll', handleScroll);
            resetAllLayers();
          };
        }
      );

      return () => {
        mm.revert();
        resetAllLayers();
      };
    },
    { scope: scopeRef, dependencies: [isReducedMotion] }
  );
}
