---
name: smooth-scroll-horizontal
description: >-
  Use this skill when implementing high-precision smooth scrolling (Lenis), horizontal photography galleries,
  pinned scroll-jacking sections, and multi-layer parallax art layouts.
---

# Smooth Scroll & Horizontal Gallery Skill

This skill provides design principles and technical templates for luxury photography galleries featuring buttery-smooth inertia scrolling and horizontal exhibition corridors.

## Technical Foundation

- **Scroll Driver**: `lenis` (lightweight, zero-jank smooth scrolling that plays well with native trackpads and mobile).
- **Animation Orchestrator**: `gsap` + `gsap/ScrollTrigger`.
- **Layout Model**: Flexbox row with sticky pinning (`pin: true`), transforming vertical scroll delta into horizontal translateX.

## Reference Implementation (React + GSAP + Lenis)

```tsx
import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function HorizontalGallery() {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // 1. Initialize Lenis smooth scroll
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    const rafId = requestAnimationFrame(raf);
    lenis.on('scroll', ScrollTrigger.update);

    // 2. Horizontal pinning and scroll trigger
    const track = trackRef.current;
    if (track) {
      const scrollWidth = track.scrollWidth - window.innerWidth;
      
      gsap.to(track, {
        x: -scrollWidth,
        ease: 'none',
        scrollTrigger: {
          trigger: containerRef.current,
          pin: true,
          scrub: 1,
          end: () => `+=${scrollWidth}`,
          invalidateOnRefresh: true,
        },
      });
    }

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      ScrollTrigger.getAll().forEach((t) => t.kill());
    };
  }, []);

  return (
    <div ref={containerRef} className="relative h-screen w-full overflow-hidden bg-neutral-950 text-neutral-100">
      <div ref={trackRef} className="flex h-full items-center gap-16 px-24">
        {/* Photo cards with museum caption tags (Tombstone style) */}
      </div>
    </div>
  );
}
```

## Gallery Visual Aesthetics (Art Museum Standard)
1. **Tombstone Exhibition Labels**: Display serial index (`01 / 12`), artwork title, medium (e.g., `NovelAI Diffusion / 35mm Analog`), and focal specs in monospace or refined serif typography.
2. **Parallax Offsets**: Apply slight differing speed multipliers (`data-speed="0.8"` vs `data-speed="1.2"`) between foreground artwork and background typography.
3. **Aspect Ratio Rhythms**: Alternate between vertical portrait (3:4), cinematic landscape (16:9), and classic square (1:1) to keep the rhythm engaging.
