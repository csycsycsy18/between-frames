# Between Frames — 项目进度与多 Agent 交接主控台 (`docs/progress.md`)

> **文档职责**：本文件是 **Gemini 开发 Agent** 与 **Claude Opus 审查 Agent (`between-frames-reviewer`)** 协同工作的实时进度与交付证据中心。每次完成一个交付批次（或完成审查修复）必须同步更新本文件；审查 Agent 每次审查前必须读取 [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md) 与本文件，对 [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md) 优先读取当前阶段相关章节（必要时才读全文），无需依赖任何聊天上下文记忆。

---

## 1. 当前开发阶段与门禁状态（Current Stage & Gate Status）

| 维度 | 当前状态 |
| :--- | :--- |
| **当前所处批次** | **交付 A（Batch A：工程基础与视觉设计系统 / Stage 1.0 + Stage 1.1）** |
| **开发状态** | **已完成交付 A 编码、审查定点修复与画框 `±4.8°` 倾角微调** |
| **审查状态 (`between-frames-reviewer`)** | **已完成审查定点修复与倾角微调，待最终复核（Pending Final Review）** |
| **用户验收状态** | **整体色调、排版与按钮交互已验收满意，待确认 `±4.8°` 倾角手感并正式批准进入 Batch B** |
| **阶段门禁（Stage Gate）** | 🔒 **LOCKED — 未获用户明确批准前，严禁提前进入交付 B（Batch B）** |
| **最近更新日期** | `2026-11-01` |

---

## 2. 六阶段全局开发进度矩阵（Batch A – Batch F）

| 批次 | 对应阶段 | 核心范围 | 状态 | 对应 Git Commit | 审查结论 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **基线** | Pre-Stage 1.0 | 初始 Vite + React 19 + TS 5.9 模板与技能库归档 | ✅ 已完成 | `37cd7b8` | N/A |
| **交付 A** | Stage 1.0 + 1.1 | 工程基础、标准设计令牌、字体排版、空间光影背景、顶栏、珍珠白立体画框 `ArtworkFrame`、12 幅占位作品与视觉设计系统样板页 | 🟡 **视觉验收微调完成 / 待确认手感** | `8b53880` + `3161d61` + `HEAD` | 待确认 |
| **交付 B** | Stage 1.2 | 沉浸式首页 `EntranceHero`（入场仪式+跳过机制）、鼠标多层视差 `usePointerParallax` 与中央展厅 `AtriumHall`（强制视觉关卡 1） | ⏳ 未开始（门禁锁定） | — | — |
| **交付 C** | Stage 1.3 | `AiArtWing`（12 列非对称沙龙画廊）与 `PhotographyWing`（桌面端横向长廊 + 移动端纵向画册流）（强制视觉关卡 2） | ⏳ 未开始（门禁锁定） | — | — |
| **交付 D** | Stage 1.4 | `ArtworkViewer`（GSAP `Flip` 原位无缝放大/缩回检视器、键盘/触控导航）与 `AboutSpace` 策展人空间 | ⏳ 未开始（门禁锁定） | — | — |
| **交付 E** | Stage 1.5 | 全站多视口响应式校准、无障碍焦点环与 `prefers-reduced-motion` 全面核验、性能实测与 `README.md` | ⏳ 未开始（门禁锁定） | — | — |
| **交付 F** | Stage 1.6 | Azure Ubuntu 24.04 Nginx 80 端口静态原子化发布、回滚脚本与 `sing-box` 443 严格隔离验证 | ⏳ 未开始（门禁锁定） | — | — |

---

## 3. 已完成任务清单（Completed Tasks）

### 3.1 工程基线与协作机制（Pre-Stage & Stage 1.0）
- [x] **Git 仓库初始化与基线提交**：在修改业务代码前建立干净的初始基线提交 `37cd7b8`，确保任意批次可精确回滚。
- [x] **核心动画依赖安装与插件注册**：安装 `gsap@3.15.0` 与 `@gsap/react@2.1.2`，在 [`src/main.tsx`](file:///home/csy/projects/personal_website/src/main.tsx) 顶层一次性注册 `useGSAP`、`ScrollTrigger`、`Flip`、`ScrollToPlugin`。
- [x] **多 Agent 协作与共享规则建立**：
  - 建立项目级长期规范 [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md)。
  - 将正式开发计划同步至工作区根目录 [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md) 并纳入每阶段进度维护要求。
  - 建立本进度文档 [`docs/progress.md`](file:///home/csy/projects/personal_website/docs/progress.md) 并更新 [`.agents/agents/between-frames-reviewer/agent.md`](file:///home/csy/projects/personal_website/.agents/agents/between-frames-reviewer/agent.md) 审查读取协议。

### 3.2 交付 A：视觉设计系统、数据契约、核心画框与审查定点修复（Stage 1.1）
- [x] **HTML 入口与字体排版加载（[`index.html`](file:///home/csy/projects/personal_website/index.html)、[`public/favicon.svg`](file:///home/csy/projects/personal_website/public/favicon.svg)）**：
  - 配置页面标题、奶油白 `#F7F3EC` 主题色、Google Fonts 预连接（`Cormorant Garamond` 展示衬线体 + `Plus Jakarta Sans` 无衬线体）及画框几何图标。
- [x] **标准视觉设计令牌与全局样式（[`src/styles/tokens.css`](file:///home/csy/projects/personal_website/src/styles/tokens.css)、[`src/styles/animations.css`](file:///home/csy/projects/personal_website/src/styles/animations.css)、[`src/index.css`](file:///home/csy/projects/personal_website/src/index.css)）**：
  - 严格对齐 [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md) 第 3.2 节标准令牌命名：`--bg-cream-canvas: #F7F3EC`、`--bg-warm-ivory: #F3EEE6`、`--bg-pearl-surface: #F8F9FB`、`--space-mist-blue: #DCE7F2`、`--space-pale-sky: #EAF2F8`、`--space-soft-fog: #C9D7E6`、`--text-charcoal: #2F3440`、`--text-warm-gray: #5E6573`、`--text-stone-muted: #6B7280`、`--text-stone-subtle: #5B6270`、`--line-architectural: rgba(47, 52, 64, 0.09)`、`--accent-silver-blue: #9DB8D3`、`--accent-pale-gold: #D8C7A6`、`--accent-active-ink: #3B495E`。
  - 全组件 CSS Modules 与 SVG 均已切换至上述标准令牌名；奶油白/暖白底色上的小字辅助文本统一使用满足 WCAG AA 对比度（`≥ 4.5:1`）的 `--text-stone-subtle: #5B6270` 或 `--text-warm-gray: #5E6573`，不再将 `#6B7280` 用作奶油白上的小字颜色。
  - `--font-sans` 在 `'Plus Jakarta Sans'` 之后紧接补齐 `'Noto Sans SC'`。
  - [`src/index.css`](file:///home/csy/projects/personal_website/src/index.css) 中 `:focus-visible` 焦点环统一设为高对比深色 `outline: 2px solid var(--accent-active-ink)`。
- [x] **严格类型模型与完整 12 幅结构化占位作品数据（[`src/types/gallery.ts`](file:///home/csy/projects/personal_website/src/types/gallery.ts)、[`src/data/artworks.ts`](file:///home/csy/projects/personal_website/src/data/artworks.ts)、[`src/data/profile.ts`](file:///home/csy/projects/personal_website/src/data/profile.ts)）**：
  - 遵循 `erasableSyntaxOnly: true`（使用 `as const` 字面量与联合类型，零 `enum`）。
  - 已完整提供 **12 幅**初始藏品元数据（**6 幅 AI Art** `ai-01`–`ai-06` + **6 幅 Photography** `photo-01`–`photo-06`，涵盖 `3:4`、`4:5`、`1:1`、`16:9`、`2:3`、`3:2` 多样宽高比，全部显式标记 `isPlaceholder: true`）及对应的 **12 幅**晨雾建筑/光影 SVG 占位版画（`public/artworks/placeholders/*.svg`）。
- [x] **减少动画偏好持久化 Hook 与布局底座（[`src/hooks/useReducedMotion.ts`](file:///home/csy/projects/personal_website/src/hooks/useReducedMotion.ts)、[`AmbientArchitecture.tsx`](file:///home/csy/projects/personal_website/src/components/layout/AmbientArchitecture.tsx)、[`GalleryHeader.tsx`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.tsx)）**：
  - 手动动效选择持久化到 `localStorage`（`key: 'bf-motion'`，值 `'full' | 'reduced'`），初始化时读取并包含 `try / catch` 存储异常容错。
  - 严格执行系统无障碍优先级规则：当操作系统 `prefers-reduced-motion: reduce` 开启时，即使手动切换为 `Motion: Active`（`data-motion="full"`），也**仅恢复背景环境漫射漂移动画**（`isAmbientReduced = false`），**绝不启用 `ArtworkFrame` 3D 倾角动画**（`isReducedMotion = osPrefersReduced || isAmbientReduced` 保持 `true`）。
  - [`AmbientArchitecture.tsx`](file:///home/csy/projects/personal_website/src/components/layout/AmbientArchitecture.tsx) 中 SVG 的 `stopColor` 与 `stroke` 全部通过 `style={{ stopColor: 'var(--...)' }}` / `style={{ stroke: 'var(--...)' }}` 绑定设计令牌，消除硬编码十六进制色值。
- [x] **三层物理结构珍珠白画框（[`src/components/frame/ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx)）**：
  - 实现外层珍珠白斜面边框 + 中层象牙白卡纸内衬（`compact` / `generous` / `hero` 三种规格）+ 内层玻璃晨光微折射层。
  - 使用 `gsap.matchMedia()` 将 3D 倾角严格限定在 `'(min-width: 1024px) and (prefers-reduced-motion: no-preference)'` 且 `isReducedMotion === false` 时才启用。
  - 在 `pointerenter` 时读取并缓存静止外层容器 `perspectiveStage` 的尺寸（`DOMRect`），不在 `pointermove` 中对正在旋转的画框元素反复测量；画框旋转（系数 `9.6`，最大倾角 `±4.8°`，上限约束 `±5°`）、抬升位移 `y: -7px`、图片反向视差 `-relX * 8` / `-relY * 8` 与 `scale: 1.032` 以及光泽层 `glazeEl`（`xPercent`, `yPercent`, `opacity`）全部使用 `gsap.quickTo()` 驱动。
  - 首屏 `priority={true}` 分支显式设置 `loading="eager"` 与 `fetchPriority="high"`；普通画框设置 `loading="lazy"` 与 `decoding="async"`。
  - 断链兜底提示文案统一为 `"Archive Plate Preparing"`。
- [x] **可视化设计系统与画框材质样板页（[`src/components/atelier/DesignSystemShowcase.tsx`](file:///home/csy/projects/personal_website/src/components/atelier/DesignSystemShowcase.tsx)）**：
  - 在 [`src/App.tsx`](file:///home/csy/projects/personal_website/src/App.tsx) 挂载样板间，提供背景光影强度切换、11 色标准令牌色板展示、排版字阶标本、多画幅画框悬停实测（文案同步为 `±4.8°`）与断链兜底模拟开关。

---

## 4. 当前批次阶段交付报告（【交付 A 审查修复与倾角微调完成报告】工程基础与视觉设计系统）

### 4.1 仓库状态与前置核实
- **工作目录**：`/home/csy/projects/personal_website`
- **前置 Git 基线 Commit**：`37cd7b8` (`chore: initial Vite + React + TypeScript project baseline`)
- **交付 A 初始功能 Commit**：`8b53880` (`feat(batch-a): establish design tokens, pearl frame component, and visual system showcase`)
- **交付 A 审查定点修复 Commit**：`3161d61` (`fix(batch-a): resolve review findings for tokens, motion persistence, frame tilt, and 12 placeholders`)
- **交付 A 画框 `±4.8°` 倾角微调 Commit**：见第 6 节最新提交（`style(batch-a): tune ArtworkFrame hover 3D tilt to ±4.8deg per user feedback`）
- **实际安装依赖版本**：
  - 生产依赖：`react@19.3.1`、`react-dom@19.3.1`、`gsap@3.15.0`、`@gsap/react@2.1.2`
  - 开发依赖：`vite@8.3.5`、`typescript@5.9.3`、`eslint@10.14.0`、`typescript-eslint@8.72.1`

### 4.2 交付 A 审查修复与倾角微调实际修改 / 新增文件清单
| 操作 | 文件路径 | 核心职责与变更说明 |
| :--- | :--- | :--- |
| `MODIFY` | [`src/styles/tokens.css`](file:///home/csy/projects/personal_website/src/styles/tokens.css) | 补齐/改名为 `AGENTS.md` 3.2 节标准令牌，补充 `--font-sans` 中的 `'Noto Sans SC'` |
| `MODIFY` | [`src/styles/animations.css`](file:///home/csy/projects/personal_website/src/styles/animations.css) | 将系统 `prefers-reduced-motion: reduce` 样式限定为 `html:not([data-motion='full'])` 以支持手动恢复背景漂移 |
| `MODIFY` | [`src/index.css`](file:///home/csy/projects/personal_website/src/index.css) | 将 `:focus-visible` 改为 `outline: 2px solid var(--accent-active-ink)` 并同步标准令牌名 |
| `MODIFY` | [`src/components/layout/AmbientArchitecture.module.css`](file:///home/csy/projects/personal_website/src/components/layout/AmbientArchitecture.module.css), [`GalleryHeader.module.css`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.module.css), [`ArtworkFrame.module.css`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.module.css), [`DesignSystemShowcase.module.css`](file:///home/csy/projects/personal_website/src/components/atelier/DesignSystemShowcase.module.css) | 全部替换为标准令牌名；奶油白底上的辅助小字改用 `--text-stone-subtle` (`#5B6270`) 或 `--text-warm-gray` (`#5E6573`) |
| `MODIFY` | [`src/hooks/useReducedMotion.ts`](file:///home/csy/projects/personal_website/src/hooks/useReducedMotion.ts), [`src/App.tsx`](file:///home/csy/projects/personal_website/src/App.tsx) | 持久化手动选择到 `localStorage` (`key: 'bf-motion'`)；区分环境漂移状态 `isAmbientReduced` 与画框倾角禁用状态 `isReducedMotion` |
| `MODIFY` | [`src/components/frame/ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx) | `gsap.matchMedia()` 限定桌面端无减少动画、缓存 `perspectiveStage` 尺寸、`scale` 与光泽层改用 `quickTo`、`priority` 显式加 `loading="eager"`、兜底文案改为 `"Archive Plate Preparing"`；按用户反馈将倾角系数调为 `9.6` (`±4.8°`)、`frameYTo(-7)`、内图反向位移 `-relX * 8` / `-relY * 8` |
| `MODIFY` | [`src/components/layout/AmbientArchitecture.tsx`](file:///home/csy/projects/personal_website/src/components/layout/AmbientArchitecture.tsx) | SVG `stopColor` 与 `stroke` 改为 `style={{ stopColor: 'var(--...)' }}` 引用标准令牌 |
| `MODIFY` | [`src/components/atelier/DesignSystemShowcase.tsx`](file:///home/csy/projects/personal_website/src/components/atelier/DesignSystemShowcase.tsx) | 将画框微倾角说明文案更新为 `"±4.8°"` |
| `MODIFY` | [`src/data/artworks.ts`](file:///home/csy/projects/personal_website/src/data/artworks.ts) | 补齐 12 幅占位作品元数据（6 AI Art + 6 Photography，全部 `isPlaceholder: true`），同步色板标准令牌名 |
| `MODIFY` | `public/artworks/placeholders/*.svg` (原有 6 幅) | 将 SVG 内小字颜色从 `#6B7280` 更新为 `#5B6270` |
| `NEW` | `public/artworks/placeholders/ai-vesper-16x9.svg`, `ai-cloister-2x3.svg`, `ai-celadon-3x4.svg`, `photo-courtyard-4x5.svg`, `photo-tide-1x1.svg`, `photo-veranda-16x9.svg` | 新增 6 幅多宽高比 SVG 占位作品（共凑齐 12 幅：6 AI Art + 6 Photography） |
| `MODIFY` | [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md), [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md) | 同步更新画框 3D 倾角约束（上限放宽至 `±5deg`，标准值 `±4.8deg`） |

### 4.3 自动化验证真实结果
- **TypeScript 类型检查 (`npx tsc -b`)**：通过（`0 errors`，零输出）。
- **ESLint 静态检查 (`npm run lint`)**：通过（`0 errors, 0 warnings`）。
- **生产构建 (`npm run build`)**：通过（耗时 `176ms`）：
  - `dist/index.html`：`1.12 kB` (`gzip: 0.59 kB`)
  - `dist/assets/index-CrDUiGIn.css`：`22.12 kB` (`gzip: 5.52 kB`)
  - `dist/assets/index-CBOkRdrn.js`：`398.87 kB` (`gzip: 134.70 kB` — 超出计划第 9.2 节 `< 95 KB` 目标，列入第 5 节待跟踪优化指标)
- **生产依赖安全审计 (`npm audit --omit=dev`)**：通过（`found 0 vulnerabilities`）。
- **用户浏览器视觉验收结果**：
  - 用户已完成 Batch A 浏览器视觉验收，确认整体色调、排版与按钮交互均满意，并要求将 `ArtworkFrame` 悬停 3D 倾角从 `±3.6°` 微调至 `±4.8°`（已完成调整，待用户确认最终手感）。

---

## 5. 待解决问题与已知限制（Open Issues & Known Limitations）

### 5.1 本轮已解决关闭的问题（Resolved in Batch A Review Fix）
- [x] **已解决：标准色彩令牌命名与小字对比度问题**：`src/styles/tokens.css` 与全部组件 CSS 已统一为 `AGENTS.md` 3.2 节标准令牌名，`#6B7280` 不再用于奶油白底色上的小字，`--font-sans` 已补齐 `'Noto Sans SC'`，`:focus-visible` 已改为 `2px solid var(--accent-active-ink)`。
- [x] **已解决：`useReducedMotion.ts` 的 `localStorage` 持久化与系统 `reduce` 优先级规则**：已实现 `localStorage` (`bf-motion`) 读写，并在系统 `prefers-reduced-motion: reduce` 时保证手动 `Active` 仅恢复背景漂移而不启用画框 3D 倾角。
- [x] **已解决：`ArtworkFrame.tsx` 桌面端 `matchMedia` 守卫、尺寸缓存与 `quickTo` 性能**：已通过 `gsap.matchMedia()` 限定 `(min-width: 1024px) and (prefers-reduced-motion: no-preference)`，在 `pointerenter` 缓存 `perspectiveStage` 尺寸，`scale` 与光泽层改用 `quickTo`，`priority` 分支显式加上 `loading="eager"`，兜底文案改为 `"Archive Plate Preparing"`。
- [x] **已解决：12 幅占位作品补齐（6 AI Art + 6 Photography）**：已新增 6 幅多宽高比 SVG 并补全 `src/data/artworks.ts` 至 12 幅（全部 `isPlaceholder: true`）。
- [x] **已解决：`DesignSystemShowcase.tsx` 文案与 `AmbientArchitecture.tsx` SVG 令牌引用**：已将画框倾角与说明文案按用户视觉验收反馈调整为 `"±4.8°"`（上限 `±5deg`），并将 SVG 的 `stopColor`/`stroke` 改为 `style={{ stopColor: 'var(--...)' }}` 引用标准令牌。

### 5.2 当前仍待跟踪事项（Active Open Items）
1. **首屏 JS 包体积待优化跟踪（`gzip: 134.70 kB` vs 目标 `< 95 KB`）**：
   - **现状**：当前生产构建单入口包 `dist/assets/index-CBOkRdrn.js` 的 gzip 体积为 **`134.70 kB`**，超出 [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md#L537) 第 9.2 节设定的首屏 `< 95 KB (gzip)` 目标约 `39.70 kB`。
   - **解决路径**：在后续批次及交付 E（Stage 1.5 性能调优）中通过按需动态导入（`React.lazy`）及 Vite `manualChunks` 拆分策略优化首屏加载体积。
2. **开发依赖 `minimatch` 低危告警（零生产影响）**：
   - **现状**：全量 `npm audit` 存在开发期 ESLint 传递依赖 `minimatch` 告警；生产环境审计 `npm audit --omit=dev` 实测为 `0 vulnerabilities`。
3. **后续展厅组件尚未实现（严格遵守阶段边界）**：
   - **现状**：交付 A 严格限定于工程基础、视觉设计系统、核心画框与样板间验证；`EntranceHero`、`AtriumHall`、`AiArtWing`、`PhotographyWing`、`ArtworkViewer`、`AboutSpace` 留待交付 B – D 实施。

---

## 6. 最近 Git 提交记录与安全回滚说明（Recent Git Commits & Safe Rollback）

| Commit SHA | 提交时间 | Commit Message | 变更规模 | 阶段角色 |
| :--- | :--- | :--- | :--- | :--- |
| `HEAD` (本提交) | `2026-11-01` | `style(batch-a): tune ArtworkFrame hover 3D tilt to ±4.8deg per user feedback` | `5 files changed` | **交付 A 画框 `±4.8°` 倾角微调提交** |
| `3161d61` | `2026-11-01 20:55:56 +0800` | `fix(batch-a): resolve review findings for tokens, motion persistence, frame tilt, and 12 placeholders` | `26 files changed, 754 insertions(+), 322 deletions(-)` | **交付 A 审查定点修复原子提交** |
| `676faa0` | `2026-11-01 20:31:11 +0800` | `docs(progress): sync CLS wording, 6-vs-12 placeholder deviation, safe rollback, and bundle tracking` | `2 files changed, 40 insertions(+), 29 deletions(-)` | **进度文档事实同步提交** |
| `5043f60` | `2026-11-01 20:24:55 +0800` | `docs(rules): refine AGENTS.md review context, a11y contrast, CLS target, and release rules` | `4 files changed, 35 insertions(+), 31 deletions(-)` | **规则与约束微调提交** |
| `d12c15e` | `2026-11-01 20:05:43 +0800` | `docs(handoff): establish AGENTS.md, docs/progress.md, and multi-agent collaboration protocol` | `4 files changed, 1203 insertions(+)` | **协作与交接文档基线** |
| `8b53880` | `2026-11-01 19:40:06 +0800` | `feat(batch-a): establish design tokens, pearl frame component, and visual system showcase` | `28 files changed, 2844 insertions(+), 394 deletions(-)` | **交付 A 功能主提交** |
| `37cd7b8` | `2026-11-01 19:31:34 +0800` | `chore: initial Vite + React + TypeScript project baseline` | `31 files changed, 5450 insertions(+)` | **初始工程基线** |

- **安全回滚说明（避免使用破坏性的 `git reset --hard`）**：
  1. **前置检查**：执行任何回滚前，先运行 `git status` 确认工作区无未保存更改（如有未提交修改，先执行 `git stash push -u -m "wip-backup"`）。
  2. **方式一：仅撤销本次交付 A 审查修复提交（保留历史）**：
     ```bash
     git revert --no-edit HEAD
     ```
  3. **方式二：基于目标基线切出独立恢复分支**：
     ```bash
     git switch -c rollback/pre-batch-a 37cd7b8
     ```

---

## 7. 下一步计划（Next Steps）

1. **用户提供视口截图与 Claude Opus Reviewer 复核交付 A**：
   - 请用户在浏览器访问 `http://localhost:5173`，提供 `1440×900`（桌面端）与 `375×812`（移动端）截图。
   - 由 Claude Opus Reviewer (`between-frames-reviewer`) 对本次审查修复提交及视觉截图进行独立复核。
2. **等待用户批准解锁交付 B（Batch B — Stage 1.2）**：
   - 在用户正式确认并批准交付 A 后，启动 **交付 B：沉浸式首页（`EntranceHero`）+ 桌面端多层阻尼鼠标视差（`usePointerParallax`）+ 中央展厅（`AtriumHall`）** 开发。

---

## 8. 以后每阶段交付的强制进度文档维护要求（Per-Stage Handoff Checklist）

从交付 A 起，**每一个交付批次（Batch A – Batch F）以及每一次审查修复完成后**，开发 Agent 必须在提交给用户和 Reviewer 之前完成以下动作：
1. [x] 更新本文件 **第 1 节（当前开发阶段与门禁状态）** 与 **第 2 节（六阶段全局开发进度矩阵）**。
2. [x] 在 **第 3 节（已完成任务清单）** 勾选并补充本批次实际完成的任务项与关键文件链接。
3. [x] 在 **第 4 节（当前批次阶段交付报告）** 写入最新批次的完整交付报告（含真实文件变更表、`tsc` / `lint` / `build` / `audit` 实测数据、本地预览与验收路径）。
4. [x] 在 **第 5 节（待解决问题与已知限制）** 如实更新已关闭的问题、范围/数量偏差、性能待跟踪指标或 Claude Opus Reviewer 指出的待修复项。
5. [x] 在 **第 6 节（最近 Git 提交记录与安全回滚说明）** 记录最新 Commit SHA、Commit Message 与非破坏性安全回滚方式（`git revert` 或分支恢复）。
6. [x] 在 **第 7 节（下一步计划）** 明确下一阶段目标，并保持阶段门禁为 `LOCKED` 直至用户明确批准。
