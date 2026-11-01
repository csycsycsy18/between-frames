---
name: spatial-camera-gallery
description: >-
  Use this skill when building 3D spatial exploration experiences, camera fly-through paths,
  Z-axis scroll zooms, virtual art gallery entrance rooms, and 3D floating picture frames (Tomasz Szmajda style).
---

# Spatial Camera Gallery Skill

This skill guides the design and implementation of 3D spatial exploration websites inspired by Tomasz Szmajda, where users fly through virtual architectural rooms and discover art in deep Z-space.

## Core Architecture

1. **Continuous Z-Axis Navigation**:
   - Instead of standard page pagination, layout museum wings along spatial coordinates `(X, Y, Z)`.
   - Scroll/Drag input moves the virtual camera along a 3D spline or directly interpolates camera position `camera.position.z` and look-at vector.

2. **Hierarchical Exhibition Hall**:
   - `Entrance`: Camera starts from high altitude or outside a dark grand hallway, moving inwards towards an interactive hero frame.
   - `AI Art Pavilion`: Floating vertical canvases angled along a semicircular curve or tunnel.
   - `Photography Wing`: Open horizontal corridor where camera glides laterally.

## Key Implementation Patterns (React Three Fiber)

### 1. Camera Fly-Through with Scroll Controls
```tsx
import { Canvas, useFrame } from '@react-three/fiber';
import { ScrollControls, useScroll, Float } from '@react-three/drei';
import * as THREE from 'three';

function CameraRig() {
  const scroll = useScroll();
  useFrame((state) => {
    // scroll.offset ranges from 0 to 1
    const targetZ = 15 - scroll.offset * 40; // moves from Z=15 deep to Z=-25
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetZ, 0.05);
    
    // Parallax mouse tilt
    state.camera.rotation.y = THREE.MathUtils.lerp(
      state.camera.rotation.y,
      -state.pointer.x * 0.1,
      0.05
    );
    state.camera.rotation.x = THREE.MathUtils.lerp(
      state.camera.rotation.x,
      state.pointer.y * 0.1,
      0.05
    );
  });
  return null;
}
```

### 2. Floating Museum Picture Frames
```tsx
function ArtFrame({ position, textureUrl, rotation = [0, 0, 0] }) {
  return (
    <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.5}>
      <mesh position={position} rotation={rotation}>
        <boxGeometry args={[3, 4, 0.1]} />
        <meshStandardMaterial roughness={0.2} metalness={0.8} color="#111111" />
        {/* Inner canvas artwork plane */}
      </mesh>
    </Float>
  );
}
```

## Best Practices
- **Frustum Culling**: Ensure out-of-view artworks are not evaluated in draw calls.
- **Lighting & Shadows**: Use a subtle ambient light + targeted soft directional spot lights aimed at individual canvases, simulating real gallery spotlighting.
- **Mobile Fallback**: Lock camera rotation on touch devices; map scroll to smooth vertical page transit with flat 2.5D CSS tilt.
