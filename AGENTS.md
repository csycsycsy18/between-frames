# Between Frames — Project Agent Rules & Collaboration Protocol

This file defines the long-term architectural constraints, visual design standards, engineering rules, and multi-agent collaboration protocol for **Between Frames** (`/home/csy/projects/personal_website`).

---

## 1. Multi-Agent Collaboration & Knowledge Handoff Protocol

**Between Frames** is developed and audited through a structured two-agent workflow:
- **Developer Agent (Gemini)**: Implements features strictly batch-by-batch (`Batch A` → `Batch F`), executes automated verification, commits atomic Git changes, and maintains shared project documentation.
- **Reviewer Agent (Claude Opus / `between-frames-reviewer`)**: Independently audits visual design, React/TypeScript architecture, GSAP interactions, accessibility, performance, and delivery evidence in read-only mode after each batch.

### 1.1 Shared Single Source of Truth (SSOT) Files
Both agents must coordinate through workspace files rather than relying on conversational memory:
1. **[`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md)**: Long-term design system standards, technical constraints, safety redlines, and stage gate rules.
2. **[`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md)**: Official 6-stage (`Batch A` – `Batch F`) development plan, architecture specifications, and acceptance criteria.
3. **[`docs/progress.md`](file:///home/csy/projects/personal_website/docs/progress.md)**: Live project progress tracker containing the current active stage, stage gate status, completed tasks, latest stage delivery report, open issues, recent Git commits, and next steps.

### 1.1.1 访客端与 Studio 跨工作树交接（Post-V1.0）

本项目的新对话和恢复的对话先读主工作树的 `docs/handover/visitor-studio/README.md`，再读与任务有关的事项。下面两行可以在本仓库任一 WSL 工作树内运行：

```bash
primary_tree=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
cat "$primary_tree/docs/handover/visitor-studio/README.md"
```

- 访客端向 Studio 发起交接的条件是：用户明确批准该版应用，且改动已实际写入访客站主工作区并核对。满足两项后，只有确实需要 Studio 配合的改动才写入共享交接目录并告知 Studio。这里的主版本指本地主工作区的网站文件，提交、推送和上线各按原有授权处理。
- 预览、讨论和“已批准但尚未应用”的改动只在访客端留存。此时不建或更新面向 Studio 的事项，不通知 Studio，也不请其评估或实施。已有事项的后续修订同样按版本判断。
- 正式交接由访客端写 `visitor.md`，注明批准范围、主工作区应用凭据和待配合事项；Studio 核对后按授权在 `studio.md` 回填契约、样例和结果。纯展示改动在访客端交付说明中注明即可。Studio 主动发起的事项按共享说明办理。

### 1.2 Reviewer Agent Pre-Review Protocol (Claude Opus)
Before conducting any review, the Reviewer Agent MUST:
1. Always read [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md) and [`docs/progress.md`](file:///home/csy/projects/personal_website/docs/progress.md) first, without relying on Gemini's chat context. For [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md), prioritize reading the sections relevant to the current active stage (e.g., Section 13 delivery matrix and the current stage's specification), reading the full document only when necessary to minimize redundant context consumption.
2. Inspect actual source files under `src/`, `public/`, `index.html`, `package.json`, and recent Git commits/diffs.
3. Distinguish verified facts from assumptions or subjective aesthetic preferences.
4. Operate strictly read-only (never modify source files, dependencies, Git history, or remote server state).
5. Never automatically approve or initiate the next development stage.

### 1.3 Developer Agent Stage Delivery Requirements (Gemini)
At the completion of every delivery batch (`Batch A` through `Batch F`) or any review repair pass, the Developer Agent MUST:
1. Run all mandatory verification checks (`npx tsc -b`, `npm run lint`, `npm run build`, `npm audit --omit=dev`) and confirm zero errors.
2. Create an atomic Git commit with a clear rollback boundary.
3. **Update [`docs/progress.md`](file:///home/csy/projects/personal_website/docs/progress.md)** with the current stage status, completed tasks, verification outputs, latest Git commit SHA, version tag & GitHub sync ledger, open issues, next steps, and the full Stage Delivery Report.
4. **Provide a Step-by-Step Manual Verification & Feature Inspection Guide (`人工亲自验收与功能检测指南`)** in the response to the user, detailing the exact interactive actions (clicks, hovers, scrolls, keyboard shortcuts, viewport switches, and reduced-motion toggles) and expected visual/functional outcomes so the user can personally test every delivered capability.
5. Present the Stage Delivery Report to the user and **halt immediately**. Never advance to the next batch without explicit user approval.

### 1.4 Stage Version Protection & GitHub Private Backup Protocol
- **Confirmed Repository Baseline**:
  - Local workspace: `/home/csy/projects/personal_website`
  - Private GitHub remote (`origin`): `https://github.com/csycsycsy18/between-frames`
  - Default branch: `master` (tracking `origin/master`)
- **Stage Approval Tagging Rules**:
  1. After each Batch completes development, independent review fixes, and **final user acceptance**, create a stable annotated/lightweight Git Tag (`batch-a-approved`, `batch-b-approved`, `batch-c-approved`, `batch-d-approved`, `batch-e-approved`, `batch-f-approved`).
  2. Every `batch-*-approved` tag MUST point strictly to the **final user-approved Git commit** of that batch, never to unapproved intermediate commits.
  3. **Historical Tag Backfilling**: For already completed batches (e.g., `Batch A` and `Batch B`), never create tags automatically; first verify the exact final approved commit SHA and obtain explicit user confirmation.
  4. **Authorized Remote Sync**: Only after stage acceptance and explicit user authorization, push the current branch (`master`) and corresponding approved tag to the existing private GitHub repository (`origin`).
  5. **Progress Ledger**: Maintain in [`docs/progress.md`](file:///home/csy/projects/personal_website/docs/progress.md) for every batch: Final Approved Commit SHA, Git Tag, GitHub Sync Status, User Approval Status, and Recoverable Version Info.
  6. **Security & Backup Redlines**:
     - Never create public repositories, push private raw photography/unapproved personal assets, upload API keys/credentials/secrets, or execute destructive Git commands (`git push --force`, `git reset --hard`) without authorization.
     - High-resolution original artworks and photography RAW files must be backed up separately offline/cloud; GitHub is strictly for source code, configurations, lightweight web assets, and version history.

### 1.5 Post-V1.0 Handover & Scheme C Workflow (Codex Takeover)
- **V1.0 Baseline Archive**: Batches A through F (`batch-a-approved` to `batch-f-approved`) were completed and archived under the Gemini (Developer) + Claude Opus (Reviewer) protocol documented in Sections 1.1–1.4. Those historical rules and stage tags remain preserved.
- **Post-V1.0 Architecture (Scheme C)**:
  - **Primary Developer Agent**: OpenAI **Codex** takes over ongoing maintenance and post-V1.0 iterations (`ISSUE-1` through `ISSUE-4`, `FEAT-1`, `FEAT-2`, and future batches).
  - **Single Source of Truth (SSOT)**: The private GitHub repository (`https://github.com/csycsycsy18/between-frames`, default branch `master` + short-lived feature/fix branches) is the sole authoritative source code repository.
  - **Independent Test Environment**: **Codex Sites** is used exclusively for isolated branch preview, staging, and functional/mobile acceptance testing.
  - **Official Production Environment**: **Microsoft Azure** (`https://csyverse.dev` / `https://www.csyverse.dev`, managed via [`scripts/deploy-azure.sh`](./scripts/deploy-azure.sh) and [`scripts/rollback-azure.sh`](./scripts/rollback-azure.sh)) remains the sole official production site.
- **Production & Server Authorization Redlines**:
  - Without explicit user approval, **never** execute production deployments, rollbacks, DNS modifications, or any SSH/server operations against the Azure production host (`20.78.103.30`).
  - All V1.0 visual design standards (Section 3), TypeScript/GSAP/CSS engineering constraints (Section 4), stage gates (Section 5), and Azure server safety redlines (Section 6, including strict `sing-box` `8443` protection) remain in full force.
- **Mandatory Onboarding Reading for Codex**:
  - Upon first takeover, Codex MUST read the four handover documents in `docs/handover/` before performing any task:
    1. [`docs/handover/CODEX_HANDOVER.md`](./docs/handover/CODEX_HANDOVER.md)
    2. [`docs/handover/CODEX_SITES_MIGRATION.md`](./docs/handover/CODEX_SITES_MIGRATION.md)
    3. [`docs/handover/KNOWN_ISSUES_AND_BACKLOG.md`](./docs/handover/KNOWN_ISSUES_AND_BACKLOG.md)
    4. [`docs/handover/CODEX_FIRST_STEPS.md`](./docs/handover/CODEX_FIRST_STEPS.md)

### 1.6 Post-V1.0 Maintenance and Delivery
- Start with [project progress](./docs/progress.md) for the latest task state and [the maintenance guide](./docs/maintenance.md) for the product scope, module contracts, Git workflow, and acceptance checks. Historical onboarding documents preserve the original takeover snapshot.
- Check branch, HEAD, working-tree changes, and any existing task worktree before starting or resuming. One writer owns overlapping files. Record the exact revision and verification scope in the [task handoff](./docs/handover/TASK_HANDOFF_TEMPLATE.md) and link substantive handoffs from project progress.
- Use the checks in [CI](./.github/workflows/ci.yml) for type, lint, build, and production dependency audit. Apply the relevant browser, device, data, or release checks from the maintenance guide. Record unverified checks and the reason. Preview acceptance and Azure release authorization remain separate steps.
- Preserve approved tags and historical release evidence. Commits, remote writes, worktree creation and cleanup, and Azure operations follow the applicable user authorization.

- Keep visitor presentation independent of Between Frames Studio. Use the existing public content adapters for artwork, copy, visibility, order and media. Check pending Studio changes in overlapping visitor files before editing. Changes to the shared content format must support existing content or include a scoped migration and compatibility checks. See [Studio compatibility](./docs/maintenance.md#studio-兼容约定).

### 1.7 Between Frames — 跨对话集成与发布

- 仅适用于 GitHub 仓库 csycsycsy18/between-frames 及其关联工作树和明确指定的 Between Frames 运维任务。开始前核对仓库身份、工作树路径、分支、HEAD、未提交和未跟踪改动，按需检查忽略文件，读取当前交接和项目进度。
- 用户明确指定的「01 · Between Frames｜集成与发布中心」是唯一的集成与发布协调对话。以用户的角色指派为准，不凭标题自行取得权限。角色不明确时按普通开发对话处理。首次接管或移交先只读核验当前版本、负责人和待集成差异。
- 开发对话只在分配的独立工作树和分支内完成模块开发与测试。每个工作树同一时间只设一个主写入者。涉及共享文件或跨模块契约时先协调归属。保留其他对话的工作，不直接修改 master、集成候选、统一测试站或生产环境。
- 开发任务结束时提供交接记录，列明任务、对话、工作树、分支、基线、提交或未提交差异指纹、修改与新增文件、验证证据、用户验收状态、跨模块影响、风险及集成和回退方式。沿用仓库现有交接约定。用户授权后才向其他对话发送消息。
- 集成中心负责核对实际差异、维护工作树和版本台账、整合冲突、统一回归、管理私有 Sites 预览及协调 Azure 访客站与 Oracle Studio 的独立发布和回滚。GitHub 私有仓库是权威源码库。分开记录代码 SHA、内容修订、预览版本、生产版本、验收和回滚依据。当前状态写入项目交接文件。
- 创建工作树或分支、提交、推送、合并、标签操作、清理、服务器操作、部署、回滚及 DNS、Tunnel、Access 变更均须用户明确授权。已批准的完整工作单元按批准范围执行。正式发布前说明目标、影响、备份、验收与回滚方案，取得该次发布批准。测试站验收不自动授权生产发布。

---

## 2. Rule Precedence & Conflict Resolution

1. **Project Rules Override Generic Skill Templates**:
   - The workspace `.agents/skills/` directory contains third-party/reference skills (`gsap-*`, `frontend-design`, `creative-webgl-shaders`, `spatial-camera-gallery`, `smooth-scroll-horizontal`, `seamless-shared-transitions`).
   - Whenever code snippets in `.agents/skills/` show dark-mode backgrounds (`bg-neutral-950`), Tailwind utility classes, `framer-motion`, or `lenis` boilerplate that conflict with this document or `implementation_plan.md`, **`AGENTS.md` and `implementation_plan.md` strictly prevail**.
2. **Documentation Hygiene**:
   - Never write temporary debugging logs, unverified assumptions, or redundant chat transcripts into `AGENTS.md`.
   - Stage-specific status, known limitations, and commit logs belong exclusively in [`docs/progress.md`](file:///home/csy/projects/personal_website/docs/progress.md).

---

## 3. Visual Design System & Aesthetic Standards

### 3.1 Core Aesthetic Direction
- **Identity**: *Warm Cream Art Museum + Mist Blue Glass Atrium + Tactile Pearl White Frames*.
- **Inspirations**:
  - **Tomasz Szmajda**: Spatial depth, architectural framing, and progressive scroll narrative (`Entrance` → `Atrium` → `AI Art` / `Photography` → `About`).
  - **Justine Soulié**: Tactile, artwork-centered micro-interactions (subtle 3D frame tilt, morning glaze refraction, ambient color bleed).
- **Strict Anti-Patterns**:
  - No dark-mode/black gallery backgrounds or neon cyberpunk palettes.
  - No generic SaaS card grids, uniform heavy drop shadows, or default Vite purple (`#aa3bff`) / terracotta (`#D97757`) accents.
  - No scattered hardcoded hex colors in component styles; all colors, shadows, radii, and spacing scales must reference CSS custom properties defined in [`src/styles/tokens.css`](file:///home/csy/projects/personal_website/src/styles/tokens.css).

### 3.2 Canonical Color Tokens (`src/styles/tokens.css`)
- **Canvas & Surfaces**:
  - `--bg-cream-canvas: #F7F3EC` (Primary museum ground)
  - `--bg-warm-ivory: #F3EEE6` (Secondary architectural depth layer)
  - `--bg-pearl-surface: #F8F9FB` (Frame matboard & highlight surface)
- **Atmospheric Mist & Glass**:
  - `--space-mist-blue: #DCE7F2` (Morning skylight mist)
  - `--space-pale-sky: #EAF2F8` (Vault highlight & glass refraction)
  - `--space-soft-fog: #C9D7E6` (Far architectural contour)
- **Typography & Architectural Lines**:
  - `--text-charcoal: #2F3440` (Primary headings & body, WCAG AAA contrast)
  - `--text-warm-gray: #5E6573` (Subtitles & curatorial notes, WCAG AA contrast)
  - `--text-stone-muted: #6B7280` / `--text-stone-subtle: #5B6270` (Tombstone metadata & small auxiliary indices; small-font auxiliary text must satisfy WCAG AA contrast `>= 4.5:1` against its surface)
  - `--line-architectural: rgba(47, 52, 64, 0.09)` (1px structural hairline rules)
- **Restrained Wing Accents & Focus Indicators**:
  - `--accent-silver-blue: #9DB8D3` (`AI Art · NovelAI` wing decorative accent & soft ambient halo)
  - `--accent-pale-gold: #D8C7A6` (`Photography` wing decorative accent & matboard trim)
  - `--accent-active-ink: #3B495E` (Primary interactive ink & high-contrast `:focus-visible` outline color on light surfaces)

### 3.3 Typography System
- **Display Serif (`--font-display`)**: `'Cormorant Garamond'`, Georgia, serif — used for hero titles, exhibition headers, and artwork titles.
- **Sans-serif (`--font-sans`)**: `'Plus Jakarta Sans'`, `'Noto Sans SC'`, `'PingFang SC'`, sans-serif — used for curatorial body text, navigation, and tombstone labels.
- **Numeric Discipline**: Use `font-variant-numeric: tabular-nums` on `--font-sans` for catalog numbers, dates, and aspect ratios rather than raw code monospace fonts.

### 3.4 Tactile Artwork Frame (`ArtworkFrame`)
Every artwork frame must maintain the three-layer physical structure and (from Batch D onward) support dual-sided inspection:
1. **Outer Pearl Bevel**: Directional light gradient with top/left specular highlight and bottom/right mist-blue rim + multi-layer mist shadow.
2. **Inner Ivory Matboard (Passepartout)**: Adaptive mat thickness (`compact` for AI Art, `generous` for Photography, `hero` for Entrance focal work) with subtle inset bevel shadow.
3. **Canvas Viewport & Morning Glaze**: Exact `aspect-ratio` reservation, directional glaze overlay that shifts subtly on pointer hover, and archival SVG plate fallback on image load error.
4. **Dual-Sided Frame Flip & Fullscreen Viewer Separation (Batch D)**:
   - **Click Frame Body**: Flips the physical frame `180°` around its Y-axis (`rotateY(180deg)` with `backface-visibility: hidden` and `preserve-3d`, or instant/fade switch in `Motion: Reduced`) to reveal the pearl-white **Back Archive Card** (NovelAI generation specs or Photography story/EXIF, with internal scroll for long text and graceful fallback when optional fields are absent).
   - **Click Dedicated Expand/Zoom Control**: Opens the fullscreen `ArtworkViewer` modal via GSAP `Flip` shared transition (and supports inspecting metadata inside the viewer as well). Hover tilt (`±4.8deg`) must pause/reset while a frame is flipped, and GSAP `Flip` must capture the un-rotated outer container or reset rotation before expanding to prevent 3D matrix distortion.

---

## 4. Technical Stack & Engineering Constraints

### 4.1 Runtime & Build Baseline
- **Verified Baseline Stack**: React `19.3.x` + TypeScript `5.9.x` + Vite `8.3.x`.
- **WSL2 Node Path**: Node `v24.22.2` and npm `11.19.1` are installed via NVM at `/home/csy/.nvm/versions/node/v24.22.2/bin`. Non-interactive shells must prepend this directory to `PATH`.
- **Version Precedence**: Actual technology and dependency versions are governed by the current [`package.json`](file:///home/csy/projects/personal_website/package.json), [`package-lock.json`](file:///home/csy/projects/personal_website/package-lock.json), and live runtime environment checks; fixed version numbers in documentation serve only to record the verified baseline.

### 4.2 TypeScript Strictness (`tsconfig.app.json`)
- `noUnusedLocals: true`, `noUnusedParameters: true`, `verbatimModuleSyntax: true`, and `erasableSyntaxOnly: true` are enforced. The full `strict: true` setting is a documented target and is currently absent from the checked-in config. Treat enabling it as a separately scoped change.
- **Forbidden Syntax**: Never use TypeScript `enum` or namespaces. Use `as const` objects with derived union types.
- **Type Imports**: Always use explicit `import type { ... }` for type-only imports.

### 4.3 CSS Architecture
- Use native **CSS Modules (`*.module.css`)** + global design tokens ([`src/styles/tokens.css`](file:///home/csy/projects/personal_website/src/styles/tokens.css)) and animation rules ([`src/styles/animations.css`](file:///home/csy/projects/personal_website/src/styles/animations.css)).
- Do not install Tailwind CSS, styled-components, or Emotion.

### 4.4 Animation & Interaction Rules (v1.0 MVP)
- **Single Animation Engine**: Use **GSAP** (`gsap` + `@gsap/react` + `ScrollTrigger` + `Flip` + `ScrollToPlugin`) registered once in [`src/main.tsx`](file:///home/csy/projects/personal_website/src/main.tsx). Do not install or mix `framer-motion`.
- **Lifecycle Safety**: Wrap component animations in `useGSAP(() => { ... }, { scope })` so all Tweens, Timelines, and ScrollTriggers are automatically reverted on unmount.
- **Pointer Performance**: Use `gsap.quickTo()` for pointer parallax and frame tilt; never update React state on `pointermove`.
- **Motion Restraint**:
  - Keep all typography layers stationary (`0px` displacement) during mouse parallax.
  - Clamp `ArtworkFrame` 3D tilt within `±5deg` (`±4.8deg` standard).
  - Use `gsap.matchMedia()` to isolate desktop-only interactions (`min-width: 1024px` and `prefers-reduced-motion: no-preference`).
- **Phase Boundary**: Heavy 3D engines (`three`, `@react-three/fiber`, `@react-three/drei`, custom GLSL shaders) are strictly out of scope for v1.0 (Batches A–F) and reserved for Phase 2 (v2.0).

### 4.5 Image Loading, Performance & Accessibility
- **Layout Stability (`CLS <= 0.02` Target)**: Target a measurable Cumulative Layout Shift of `CLS <= 0.02`. Every `ArtworkFrame` viewport must still bind inline `aspect-ratio: ${width} / ${height}` from metadata before image decode to prevent layout shifts.
- **Fetch Priority Discipline**:
  - Hero LCP image (`priority={true}`): Set `loading="eager"` and `fetchPriority="high"`. Never combine `fetchPriority="high"` with `loading="lazy"`.
  - Standard below-the-fold images: Set `loading="lazy"` and `decoding="async"`, and omit `fetchPriority`.
- **Placeholder Transparency & Dynamic Collection Data**:
  - All placeholder artworks in `src/data/artworks.ts` must explicitly set `isPlaceholder: true` and reside under `public/artworks/placeholders/`.
  - The 12 initial SVG placeholders are test assets, never a fixed upper or lower limit. Components must dynamically render filtered/sorted collections (`published !== false`, ordered by `order` or array sequence) with stable unique `id`s, supporting 0, 1, few, or 20+ artworks without editing component code.
  - Back-of-frame metadata (`aiMeta`, `photoMeta`) must keep all non-essential fields optional, never fabricate fake parameters/stories for real works, never expose private notes or raw GPS coordinates, and support selective prompt disclosure.
- **Reduced Motion & Keyboard A11y**:
  - Respect both OS `prefers-reduced-motion: reduce` and the user-controlled `html[data-motion="reduced"]` attribute via [`useReducedMotion.ts`](file:///home/csy/projects/personal_website/src/hooks/useReducedMotion.ts).
  - Retain `--accent-silver-blue` for decorative accents/halos, but provide a high-contrast dark outline (such as `--accent-active-ink: #3B495E` or `--text-charcoal: #2F3440`) for `:focus-visible` keyboard focus on light backgrounds; ensure small-font auxiliary text meets WCAG AA contrast requirements (`>= 4.5:1`).
  - Maintain semantic landmarks, keyboard operation (`Tab`, `Enter`, `Space`, `Esc`, `←`/`→`), and focus restoration when closing `ArtworkViewer` or flipping `ArtworkFrame`.

---

## 5. Six-Stage Development Plan & Stage Gates (Batch A – Batch F)

The v1.0 roadmap is fixed into six sequential batches defined in [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md):

| Batch | Stage Scope | Gate Type | Key Deliverables |
| :--- | :--- | :--- | :--- |
| **Batch A** | Stage 1.0 + 1.1: Engineering Baseline & Visual Design System | Visual & Architecture Gate | Git baseline, GSAP setup, `tokens.css`, `gallery.ts`, `artworks.ts`, SVG placeholders, `AmbientArchitecture`, `GalleryHeader`, `ArtworkFrame`, `DesignSystemShowcase` |
| **Batch B** | Stage 1.2: Immersive Entrance & Atrium Hall | Mandatory Visual Gate 1 | `usePointerParallax`, `EntranceHero` (morning reveal + skip on scroll/click), `AtriumHall` (CSS 3D spatial scrub + wing portals) |
| **Batch C** | Stage 1.3: AI Art & Photography Dual Exhibition Wings | Mandatory Visual Gate 2 | Dynamic collection schema (`published`, `order`) + reserved backface metadata (`aiMeta`/`photoMeta`), `AiArtWing` (12-col asymmetric salon grid), `PhotographyWing` (desktop `ScrollTrigger` horizontal corridor + mobile horizontal touch-swipe scroll-snap corridor; vertical snap fallback) |
| **Batch D** | Stage 1.4: Dual-Sided Frame Flip, FLIP Artwork Viewer & Curator About Space | Functional Closure Gate | Dual-sided `ArtworkFrame` 3D Y-axis flip (front artwork / back archive card) + dedicated expand control, `useArtworkNavigation`, `ArtworkViewer` (GSAP `Flip` shared transition + keyboard/touch controls), `AboutSpace`, `GalleryFooter` |
| **Batch E** | Stage 1.5: Performance, Responsive, Accessibility & Mobile Gyroscope Parallax Polish | Release Candidate Gate | Multi-viewport tuning (`360px`–`1440px`), optional mobile `DeviceOrientationEvent` spatial parallax, SVG expand icon, focus trap & reduced-motion audit, bundle/FPS/LCP/CLS verification, updated `README.md` |
| **Batch F** | Stage 1.6: Azure Nginx Static Deployment | Production Safety Gate | `scripts/deploy-azure.sh`, `scripts/rollback-azure.sh`, `scripts/nginx-between-frames.conf`, Nginx 80/443 release (`https://csyverse.dev` / `https://www.csyverse.dev`), atomic `flock` + `mv -Tf` symlink switch & rollback, 3-tier cache policy, strict `sing-box` (`8443`) service protection |

### Mandatory Automated Verification Commands (Per Batch)
```bash
export PATH="/home/csy/.nvm/versions/node/v24.22.2/bin:$PATH"
npx tsc -b
npm run lint
npm run build
npm audit --omit=dev
```

---

## 6. Deployment & Server Safety Redlines (Azure Ubuntu 24.04)

1. **Local WSL2 Build Only (Azure Static Serving Only)**:
   - The target Azure VM (`csyfreemachine`, `20.78.103.30`) has only ~836 MiB physical RAM. All dependency installation, TypeScript compilation, and Vite bundling must execute locally in WSL2.
   - Azure runs exclusively the Nginx static site (`/etc/nginx/sites-available/between-frames`) serving compiled `dist/` files for `https://csyverse.dev` and `https://www.csyverse.dev`.
2. **Port Allocation (`sing-box` on `8443`, Nginx on `80/443`) & Live State Verification**:
   - The existing `sing-box` proxy node operates on TCP `8443`, and Nginx serves `https://csyverse.dev` / `https://www.csyverse.dev` on TCP `80` (HTTP → HTTPS 301 redirect) and `443` (HTTPS/TLS via Let's Encrypt / Certbot).
   - **Mandatory Pre-flight Verification**: Port status and service health must always be verified against the Azure server's actual listening state (`sudo ss -tlnp`) before any deployment or Nginx change.
3. **Strict `sing-box` Service Protection**:
   - Never modify, restart, stop, or disrupt the existing `sing-box` service or its `/etc/sing-box/` configurations.
4. **Nginx Backup, Cache Discipline & Certbot Preservation**:
   - Always back up `/etc/nginx/sites-available/between-frames` to `/etc/nginx/backups/` before modifying it, preserve Certbot's TLS directives and renewal capability, avoid duplicate `Cache-Control` headers (do not combine `expires` with `add_header Cache-Control`), and repeat security headers in every `location` block that uses `add_header`.
5. **Verified Semantic Release Directory & Atomic `mv -Tf` Symlink Workflow**:
   - Deploy static builds to immutable release directories under `/var/www/between-frames/releases/<release-id>` (e.g., `batch-d-05b8b4e`, `hotfix-1d18475`, `batch-e-1a18c05`) with `.release-meta.json` and `SHA256SUMS`; never overwrite or delete existing release directories.
   - Switch `/var/www/between-frames/current` atomically under an exclusive `flock` lock by creating a temporary symlink in `/var/www/between-frames/.current.tmp.$$` and executing `sudo mv -Tf` (never `ln -sfn`). Validate with `sudo nginx -t`, Nginx reload, HTTPS 200 checks on `/` and all referenced `/assets/*` files, and `sing-box` PID verification.
6. **Stage Gate Boundary for Interim / Release Candidate Deployments**:
   - Deploying `batch-d-approved`, `hotfix-1d18475`, or the `batch-e-1a18c05` Release Candidate for real-device testing does **not** automatically count as final user approval of `Batch E` (`batch-e-approved`) or `Batch F` (`batch-f-approved`).
