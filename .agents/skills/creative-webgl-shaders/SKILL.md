---
name: creative-webgl-shaders
description: >-
  Use this skill when developing creative WebGL shaders, interactive image hover distortions,
  RGB channel shifts, liquid wave effects, or film grain textures in digital art galleries and portfolios (Justine Soulié style).
---

# Creative WebGL & Shaders Skill

This skill guides the implementation of high-end creative image interactions and WebGL shader effects inspired by award-winning creative developers (e.g., Justine Soulié).

## Core Principles
1. **Interactive Fluidity**: Interactions must react with organic easing and inertia (LERP: linear interpolation) rather than abrupt changes.
2. **Subtle Tactility**: Combine RGB chromatic aberration, displacement distortion, and procedural grain to give digital art physical texture.
3. **Performance First**: Clean up WebGL framebuffers and context when unmounting; degrade gracefully on mobile and low-power devices.

## Common Shader Effects & GLSL Snippets

### 1. Liquid Distortion & RGB Shift on Hover
```glsl
// Fragment Shader
uniform sampler2D uTexture;
uniform vec2 uMouse;
uniform float uHover;
uniform float uTime;
varying vec2 vUv;

void main() {
    vec2 uv = vUv;
    
    // Calculate distance to mouse cursor (normalized 0.0 - 1.0)
    float dist = distance(uv, uMouse);
    float wave = sin(dist * 20.0 - uTime * 3.0) * 0.03 * uHover;
    vec2 distortedUv = uv + (uv - uMouse) * wave;

    // RGB chromatic aberration
    float r = texture2D(uTexture, distortedUv + vec2(0.005 * uHover, 0.0)).r;
    float g = texture2D(uTexture, distortedUv).g;
    float b = texture2D(uTexture, distortedUv - vec2(0.005 * uHover, 0.0)).b;

    gl_FragColor = vec4(r, g, b, 1.0);
}
```

### 2. Film Grain & Color Reveal
Add procedural simplex/perlin noise or dynamic hash noise to blend NovelAI illustrations seamlessly into the dark museum ambience:
```glsl
float random(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

// In main():
float noise = (random(vUv * uTime) - 0.5) * 0.06;
color.rgb += noise;
```

## Recommended Tech Stack
- **React Three Fiber (R3F)** + `@react-three/drei` (Image / shaderMaterial)
- **Three.js** `ShaderMaterial` with customized uniforms (`uTime`, `uMouse`, `uResolution`, `uHover`)
- Fallback: CSS `backdrop-filter` & `mix-blend-mode` for lightweight mobile rendering.

## Verification Checklist
- [ ] Is mouse position smoothed with `lerp(current, target, 0.08)` to avoid jerky pointer tracking?
- [ ] Are textures preloaded and compressed (WebP/AVIF)?
- [ ] Is device pixel ratio clamped to `Math.min(window.devicePixelRatio, 2)` to prevent GPU throttling on retina displays?
