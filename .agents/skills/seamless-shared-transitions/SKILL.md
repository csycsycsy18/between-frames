---
name: seamless-shared-transitions
description: >-
  Use this skill when implementing seamless shared element transitions, artwork lightbox expands/collapses,
  FLIP animations, and continuous room navigation without abrupt page refreshes.
---

# Seamless Shared Element Transitions Skill

This skill guides the creation of uninterrupted transitions between artwork thumbnails and full-screen inspection modes, maintaining visual continuity and 60fps responsiveness.

## Core Philosophy: The FLIP Principle
To transition an artwork card to a modal without jank:
1. **First**: Record initial bounding box `(top, left, width, height)`.
2. **Last**: Apply the full-screen layout and record the target bounding box.
3. **Invert**: Apply a `transform: translate(...) scale(...)` to position the target element over the original bounds.
4. **Play**: Animate transform and border-radius back to `0`, leveraging hardware acceleration.

## Preferred Implementation: Framer Motion `layoutId`

```tsx
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Artwork {
  id: string;
  title: string;
  src: string;
  category: string;
}

export function GalleryGrid({ artworks }: { artworks: Artwork[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activeArtwork = artworks.find((a) => a.id === selectedId);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 p-12">
      {artworks.map((item) => (
        <motion.div
          key={item.id}
          layoutId={`artwork-card-${item.id}`}
          onClick={() => setSelectedId(item.id)}
          className="group relative cursor-pointer overflow-hidden rounded-lg bg-neutral-900 border border-neutral-800"
          whileHover={{ y: -6, scale: 1.02 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <motion.img
            layoutId={`artwork-img-${item.id}`}
            src={item.src}
            alt={item.title}
            className="w-full h-80 object-cover"
          />
          <div className="p-4">
            <h3 className="text-sm font-light text-neutral-200">{item.title}</h3>
          </div>
        </motion.div>
      ))}

      {/* Expanded Modal View */}
      <AnimatePresence>
        {activeArtwork && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-6">
            <motion.div
              layoutId={`artwork-card-${activeArtwork.id}`}
              className="relative w-full max-w-4xl overflow-hidden rounded-2xl bg-neutral-950 border border-neutral-700 p-6"
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <button
                onClick={() => setSelectedId(null)}
                className="absolute top-4 right-4 z-10 text-neutral-400 hover:text-white"
              >
                ✕ Close
              </button>
              <motion.img
                layoutId={`artwork-img-${activeArtwork.id}`}
                src={activeArtwork.src}
                alt={activeArtwork.title}
                className="max-h-[70vh] w-full object-contain rounded-lg"
              />
              <div className="mt-6 flex justify-between items-baseline text-neutral-300">
                <h2 className="text-xl font-medium">{activeArtwork.title}</h2>
                <span className="text-xs uppercase tracking-widest text-neutral-500">{activeArtwork.category}</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
```

## Performance & UX Rules
- **Layer Promotion**: Use `will-change: transform` during transition, release afterwards.
- **Scroll Position Preservation**: When expanding full-screen, do not reset the background scroll position; keep background locked with `overflow: hidden` on body.
- **Gesture Dismissal on Mobile**: Allow swipe-down on touch screens to collapse the modal back into its thumbnail position.
