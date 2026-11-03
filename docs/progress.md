# Between Frames — 项目进度与多 Agent 交接主控台 (`docs/progress.md`)

> **文档职责**：本文件是 **Gemini 开发 Agent** 与 **Claude Opus 审查 Agent (`between-frames-reviewer`)** 协同工作的实时进度与交付证据中心。每次完成一个交付批次（或完成审查修复）必须同步更新本文件；审查 Agent 每次审查前必须读取 [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md) 与本文件，对 [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md) 优先读取当前阶段相关章节（必要时才读全文），无需依赖任何聊天上下文记忆。

---

## 1. 当前开发阶段与门禁状态（Current Stage & Gate Status）

| 维度 | 当前状态 |
| :--- | :--- |
| **当前所处批次** | **交付 D（Batch D：双面画框 3D 翻转、`ArtworkViewer` FLIP 全屏检视器、`AboutSpace` 策展人空间与 `GalleryFooter` / Stage 1.4 · 功能闭环关卡）** |
| **开发状态** | **已完成交付 D 全部功能编码（`0ea26a3`）、核心交互修正（`e6bd4d6`）、独立审查 6 项定点修复（`253b82a`）与画框上沿操作栏统一修复（`7efd2a1`），于 `2026-11-02` 通过用户最终验收并归档 `batch-d-approved`（`05b8b4e`）；于 `2026-11-03` 完成上线后 Android 真机 3 项移动端独立 Hotfix（`a7bb5f2`，未改动 `batch-d-approved` 标签）** |
| **审查状态 (`between-frames-reviewer`)** | **已完成交付 D 独立审查并落实全部修复项（`P1-1`, `P1-2`, `P1-3`, `P2-1`, `P2-7`, `P2-8`）、上沿操作栏 UI/UX 统一及真机移动端 Hotfix** |
| **用户验收状态** | **交付 A 已验收（`3b0bc30`，Tag: `batch-a-approved`）；交付 B 已验收（`c579364`，Tag: `batch-b-approved`）；交付 C 已验收（`0271745`，Tag: `batch-c-approved`）；交付 D 已最终验收通过（`2026-11-02`，基线 Tag: `batch-d-approved` → `05b8b4e`；移动端 Hotfix `a7bb5f2` 待用户真机复测验收）** |
| **GitHub 私有仓库备份状态** | **已连接 `origin` (`https://github.com/csycsycsy18/between-frames`)；`batch-a-approved`、`batch-b-approved`、`batch-c-approved`、`batch-d-approved`（`05b8b4e`）均已归档；最新移动端 Hotfix 仅在本地提交，不自动推送远程或自动部署** |
| **阶段门禁（Stage Gate）** | 🔒 **LOCKED — 已完成 Batch D 归档（`batch-d-approved`）与上线后移动端 Hotfix（`a7bb5f2`）；严禁未获授权进入交付 E（Batch E）或交付 F（Batch F）** |
| **最近更新日期** | `2026-11-03` |

---

## 2. 六阶段全局开发进度矩阵与版本保护台账（Batch A – Batch F）

### 2.1 六阶段全局开发进度矩阵

| 批次 | 对应阶段 | 核心范围 | 状态 | 对应 Git Commit | 审查结论 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **基线** | Pre-Stage 1.0 | 初始 Vite + React 19 + TS 5.9 模板与技能库归档 | ✅ 已完成 | `37cd7b8` | N/A |
| **交付 A** | Stage 1.0 + 1.1 | 工程基础、标准设计令牌、字体排版、空间光影背景、顶栏、珍珠白立体画框 `ArtworkFrame`、12 幅占位作品与视觉设计系统样板页 | ✅ **已完成（用户验收通过 · `batch-a-approved`）** | `8b53880`, `3161d61`, `3b0bc30` | 已通过 |
| **交付 B** | Stage 1.2 | 沉浸式首页 `EntranceHero`（入场仪式+跳过机制）、鼠标多层视差 `usePointerParallax` 与中央展厅 `AtriumHall`（强制视觉关卡 1） | ✅ **已完成（用户验收通过 · `batch-b-approved`）** | `9ed75a6`, `83f18ad`, `c579364` | 已通过 |
| **交付 C** | Stage 1.3 | **动态作品集合（增删/隐藏 `published`/排序 `order`）+ 背面元数据预留（`aiMeta`/`photoMeta`）**、`AiArtWing`（12 列非对称沙龙画廊）与 `PhotographyWing`（桌面端 `ScrollTrigger` 横向长廊 + **手机端横向触摸滑动 `scroll-snap-type: x mandatory` 摄影长廊**）（强制视觉关卡 2） | ✅ **已完成（用户验收通过 · `batch-c-approved`）** | `3565d7c`, `0271745` | 已通过 |
| **交付 D** | Stage 1.4 | **双面画框对称 3D 翻转（正反面直接单击翻转 `rotateY(180deg)` + 滚动/复制防误触）+ 统一画框上沿操作栏（`Frame Top Rail` 移出画面零遮挡、正反面 `Expand` 位置尺寸样式完全一致）+ 触发 `ArtworkViewer`（GSAP `Flip` 原位放大 + `cqw`/`cqh` 容器自适应最大化 + 1×~3× 细节缩放/Pointer Capture 拖拽/双指捏合）** + `AboutSpace` 策展人空间与 `GalleryFooter`（功能闭环关卡） | ✅ **已完成（用户最终验收通过 · `batch-d-approved`）** | `0ea26a3`, `e6bd4d6`, `253b82a`, `7efd2a1` | 已通过 |
| **交付 E** | Stage 1.5 | 全站多视口响应式校准、无障碍焦点环与 `prefers-reduced-motion` 全面核验、性能实测与 `README.md` | ⏳ 未开始（门禁锁定） | — | — |
| **交付 F** | Stage 1.6 | Azure Ubuntu 24.04 Nginx `80/443` 静态发布（先验证 HTTP `80`，证书配置成功后再启用 HTTPS `443`）、版本目录与可验证软链接切换/回滚流程，以及 `sing-box`（`8443`）实际监听与代理连通性严格保护验证 | ⏳ 未开始（门禁锁定；计划先行提前部署 `batch-d-approved` 稳定版，不自动计入 Batch F 完成） | — | — |

### 2.2 每批次稳定版本 Git Tag 与 GitHub 私有仓库备份台账（Version Protection & GitHub Backup Ledger）

- **本地仓库路径**：`/home/csy/projects/personal_website`
- **GitHub 私有仓库（`origin`）**：`https://github.com/csycsycsy18/between-frames`（分支：`master` → `origin/master`）
- **版本打标与推送铁律**：
  1. 每个 Batch 仅在完成开发、审查修复及**用户最终验收批准**后创建稳定版本 Tag（`batch-x-approved`），严格指向最终验收通过的 Commit SHA，绝不指向未经批准的中间提交。
  2. 历史批次（Batch A、Batch B）已获用户授权补建 Tag 并同步至远程；Batch C（`batch-c-approved` → `0271745`）与 Batch D（`batch-d-approved`，于 `2026-11-02` 最终验收批准，代码终态 `7efd2a1`）已在本地完成稳定版本归档。
  3. 仅在用户明确授权下将当前分支与对应 Tag 推送至 GitHub 私有仓库；严禁创建公开仓库、上传私人原图/API Key/敏感信息或执行 `git push --force`、`git reset --hard`。正式作品原图与摄影 RAW 文件需单独冷备份。

| 批次 | 最终验收 Commit SHA | 稳定版本 Git Tag | GitHub 同步状态 (`origin`) | 用户批准情况 | 可恢复版本信息（非破坏性回滚命令） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **基线 (Baseline)** | `37cd7b8` | — | ✅ 已同步至 `origin/master` | ✅ 已确认 | `git switch -c rollback/baseline 37cd7b8` |
| **交付 A (Batch A)** | `3b0bc30` | `batch-a-approved` *(✅ 已创建，指向 `3b0bc30`)* | ✅ Commit 与 `batch-a-approved` Tag 均已推送至 `origin` | ✅ 用户已验收通过并授权补建 Tag | `git switch -c rollback/batch-a batch-a-approved` |
| **交付 B (Batch B)** | `c579364` | `batch-b-approved` *(✅ 已创建，指向 `c579364`)* | ✅ Commit 与 `batch-b-approved` Tag 均已推送至 `origin` | ✅ 用户已验收通过并授权补建 Tag | `git switch -c rollback/batch-b batch-b-approved` |
| **交付 C (Batch C)** | `0271745` | `batch-c-approved` *(✅ 本地已创建，指向 `0271745`)* | ⏳ 本地已打标（待用户另行授权后推送至 `origin`） | ✅ 用户已正式批准通过验收 | `git switch -c rollback/batch-c batch-c-approved` |
| **交付 D (Batch D)** | `7efd2a1` *(代码终态 + 验收归档)* | `batch-d-approved` *(✅ 本地已创建，指向 Batch D 最终验收归档提交)* | ⏳ 本地已打标（待用户授权后推送至 `origin`） | ✅ **用户已正式批准最终验收通过（`2026-11-02`）** | `git switch -c rollback/batch-d batch-d-approved` |
| **交付 E (Batch E)** | — *(待开发)* | `batch-e-approved` *(未创建)* | ⏳ 未开始 | ⏳ 待开发与验收 | — |
| **交付 F (Batch F)** | — *(待开发)* | `batch-f-approved` *(未创建)* | ⏳ 未开始 | ⏳ 待开发与验收 | — |

---

## 3. 已完成任务清单（Completed Tasks）

### 3.1 工程基线与协作机制（Pre-Stage & Stage 1.0）
- [x] **Git 仓库初始化与基线提交**：建立初始基线提交 `37cd7b8`，确保任意批次可精确回滚。
- [x] **核心动画依赖安装与插件注册**：安装 `gsap@3.15.0` 与 `@gsap/react@2.1.2`，在 [`src/main.tsx`](file:///home/csy/projects/personal_website/src/main.tsx) 顶层一次性注册 `useGSAP`、`ScrollTrigger`、`Flip`、`ScrollToPlugin`。
- [x] **多 Agent 协作与共享规则建立**：建立 [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md)、[`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md) 与本文件 [`docs/progress.md`](file:///home/csy/projects/personal_website/docs/progress.md)。

### 3.2 交付 A：视觉设计系统、数据契约、核心画框与审查微调（Stage 1.1 — 已验收完成 · `batch-a-approved`）
- [x] **标准设计令牌与字体排版（[`index.html`](file:///home/csy/projects/personal_website/index.html)、[`src/styles/tokens.css`](file:///home/csy/projects/personal_website/src/styles/tokens.css)、[`src/styles/animations.css`](file:///home/csy/projects/personal_website/src/styles/animations.css)、[`src/index.css`](file:///home/csy/projects/personal_website/src/index.css)）**：落地 `AGENTS.md` 3.2 节全部标准色彩、间距、字阶与高对比 `:focus-visible`（`--accent-active-ink`）。
- [x] **完整 12 幅结构化占位作品库（[`src/types/gallery.ts`](file:///home/csy/projects/personal_website/src/types/gallery.ts)、[`src/data/artworks.ts`](file:///home/csy/projects/personal_website/src/data/artworks.ts)、`public/artworks/placeholders/*.svg`）**：提供 6 幅 AI Art + 6 幅 Photography 多宽高比占位作品（全部显式标记 `isPlaceholder: true`）。
- [x] **三层珍珠白画框与动效持久化（[`src/components/frame/ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx)、[`src/hooks/useReducedMotion.ts`](file:///home/csy/projects/personal_website/src/hooks/useReducedMotion.ts)、[`DesignSystemShowcase.tsx`](file:///home/csy/projects/personal_website/src/components/atelier/DesignSystemShowcase.tsx)）**：完成 `localStorage` (`bf-motion`) 持久化、桌面端 `gsap.matchMedia()` 倾角守卫、`pointerenter` 尺寸缓存与用户验收确认的 `±4.8°` 3D 悬停倾角。

### 3.3 交付 B：沉浸式首页、多层鼠标视差与中央展厅（Stage 1.2 · 强制视觉关卡 1 — 已验收完成 · `batch-b-approved`）
- [x] **桌面端多层阻尼鼠标视差 Hook（[`src/hooks/usePointerParallax.ts`](file:///home/csy/projects/personal_website/src/hooks/usePointerParallax.ts)）**：远景 `±8px`、建筑 `±16px`、主画框 `±12px + ±2.5deg`、文字层 `0px` 静止。
- [x] **5.1 沉浸式首页与晨雾入场仪式（[`src/components/sections/EntranceHero.tsx`](file:///home/csy/projects/personal_website/src/components/sections/EntranceHero.tsx)）**：1.35s 晨雾揭幕时间轴与任意滚动/点击/按键立即跳过机制。
- [x] **5.2 中央展厅与滚动空间推进（[`src/components/sections/AtriumHall.tsx`](file:///home/csy/projects/personal_website/src/components/sections/AtriumHall.tsx)）**：`ScrollTrigger (scrub: 0.8)` 空间推进与左右双展翼立体门户卡片。
- [x] **滚动导航冲突修复与连续点击监听器清理（[`src/App.tsx`](file:///home/csy/projects/personal_website/src/App.tsx)）**：`getLayoutOffsetTop` 静态偏移计算与 `abortCleanupRef` 零泄漏清理。

### 3.4 交付 C：动态馆藏数据契约、背面元数据预留与 AI Art / Photography 双展翼画廊（Stage 1.3 · 强制视觉关卡 2 — 已验收完成 · `batch-c-approved`）
- [x] **动态作品集合管理与背面元数据结构预留（[`src/types/gallery.ts`](file:///home/csy/projects/personal_website/src/types/gallery.ts)、[`src/data/artworks.ts`](file:///home/csy/projects/personal_website/src/data/artworks.ts)）**：支持 `published`、`order`、`spatialLayout` 与完整 `aiMeta` / `photoMeta` 可选字段契约。
- [x] **5.3 Wing I — AI Art · NovelAI 12 列非对称沙龙展区（[`src/components/sections/AiArtWing.tsx`](file:///home/csy/projects/personal_website/src/components/sections/AiArtWing.tsx)、[`AiArtWing.module.css`](file:///home/csy/projects/personal_website/src/components/sections/AiArtWing.module.css)）**：12 列非对称错落矩阵、比例筛选器（联动 `ScrollTrigger.refresh()`）、环境色晕底座与 0/1/N 自适应排布。
- [x] **5.4 Wing II — Photography 个人摄影水平典藏长廊（[`src/components/sections/PhotographyWing.tsx`](file:///home/csy/projects/personal_website/src/components/sections/PhotographyWing.tsx)、[`PhotographyWing.module.css`](file:///home/csy/projects/personal_website/src/components/sections/PhotographyWing.module.css)）**：桌面端 `ScrollTrigger` 纵向驱动横向长廊 + 手机端/减弱动态模式原生横向触摸滑动 `scroll-snap-type: x mandatory` 长廊 + 实时页码同步。
- [x] **审查 4 项定点修复与版本归档（Commit `0271745`，Tag `batch-c-approved`）**：补齐 CSS 令牌、绑定 `resolveArtworkSpatialLayout`、优化摄影轨道 Pin 条件与 ARIA 角色，并在本地归档 `batch-c-approved`。

### 3.5 交付 D：双面画框 3D 翻转、`ArtworkViewer` FLIP 全屏检视器、`AboutSpace` 策展人空间与 `GalleryFooter`（Stage 1.4 · 功能闭环关卡）
- [x] **归档解析与邻居图片静默预加载工具（[`src/utils/imageAssets.ts`](file:///home/csy/projects/personal_website/src/utils/imageAssets.ts)）**：
  - 实现 [`resolveArtworkArchive()`](file:///home/csy/projects/personal_website/src/utils/imageAssets.ts#L78-L216)，严格从实际作品数据（`aiMeta` / `photoMeta`）提取创作档案字段，遵守 `publicPromptVisible === false` 隐私开关（如 `ai-05`），绝不编造任何不存在的参数，并在可选字段全部缺省时提供得体的展览档案说明降级。
  - 实现 [`preloadImageUrl()`](file:///home/csy/projects/personal_website/src/utils/imageAssets.ts#L19-L36) 与 [`preloadArtworkNeighbors()`](file:///home/csy/projects/personal_website/src/utils/imageAssets.ts#L42-L67)，当打开或切换 `ArtworkViewer` 时自动预热当前及前后相邻作品的高清图片。
- [x] **双面画框 3D 180° 翻转与全屏检视入口解耦（[`src/components/frame/ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx)、[`ArtworkFrame.module.css`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.module.css)）**：
  - **正反双面 3D 结构**：新增外层不旋转锚点 `.frameViewportAnchor`（绑定 `data-artwork-frame-id={artwork.id}` 供 GSAP `Flip` 捕获无 3D 畸变边界）、内层悬停倾角舞台 `.hoverTiltStage` 与翻转转子 `.flipRotor`（`transform-style: preserve-3d`）。
  - **正面（`.frontFace`）与背面档案卡（`.backFace`）**：两面均设置 `backface-visibility: hidden`，背面初始 `transform: rotateY(180deg)`，确保翻转至 `180°` 时文字完全正向清晰、绝不镜像；通过 `inert` 与 `aria-hidden` 严格隔离非当前面的键盘焦点。
  - **对称点击翻转与防误触保护（Commit `e6bd4d6`）**：
    1. **单击画框正面** → 驱动 `.frameFlipper` 执行 `rotateY(180deg)`（`0.68s power3.inOut`）翻转至珍珠白创作档案背面；**单击画框背面** → 对称翻回正面（`0°`），移除所有冗余专用翻面按钮（仅保留独立 `⤢ Expand` 放大按钮），并通过 `isFlippingRef` 动画锁防止翻转途中连续点击造成状态错乱。
    2. **背面三重防误触保护**：通过 `backGestureRef` 追踪指针位移（`> 7px`）、`.backScrollBody` 滚动偏移（`didScroll`）以及 `window.getSelection()` 文本选中状态，确保滚动背面长文本、选中/复制 Prompt 文本或点击内部按钮时绝不误触翻面。
    3. **点击右上角专属 `⤢ Expand` 按钮（`event.stopPropagation()`）**：独立触发全屏 `ArtworkViewer` 原位放大，不误触画框翻转。
  - **背面独立滚动与 `Motion: Reduced` 降级**：背面 `.backScrollBody` 配备 `overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y`，长 Prompt 或摄影故事可在画框内独立平滑滚动；在 `Motion: Reduced` 模式下通过 `data-reduced-motion="true"` 切换为无 3D 旋转的原地透明度切换。
- [x] **动态集合导航 Hook（[`src/hooks/useArtworkNavigation.ts`](file:///home/csy/projects/personal_website/src/hooks/useArtworkNavigation.ts)）**：
  - 基于作品稳定唯一 `id` 定位与循环切换上一幅/下一幅，不依赖固定的 `12` 幅数量。
  - 支持传入当前可见子集（如 `AiArtWing` 处于画幅比例筛选状态时的 `filteredArtworks` 或 `PhotographyWing` 的摄影序列），使检视器内 `Prev`/`Next` 与当前展厅可见列表严格一致。
  - 实现 [`findBestFrameAnchorForId()`](file:///home/csy/projects/personal_website/src/hooks/useArtworkNavigation.ts#L10-L44)，当同一幅代表作同时出现在首屏/中庭与展翼时，自动优先匹配最靠近当前视口中心的画框锚点，避免重复 `data-flip-id` 冲突。
- [x] **GSAP `Flip` 全屏作品检视器与 `1×`–`3×` 细节缩放（[`src/components/viewer/ArtworkViewer.tsx`](file:///home/csy/projects/personal_website/src/components/viewer/ArtworkViewer.tsx)、[`ArtworkViewer.module.css`](file:///home/csy/projects/personal_website/src/components/viewer/ArtworkViewer.module.css)）**：
  - 使用原生 HTML `<dialog>` 结合 `showModal()` 打开顶层模态框，遵循 `modern-web-guidance` 规范（不添加冗余 `role="dialog"` / `aria-modal`，使用纯 CSS `overscroll-behavior: contain` 锁定背景滚动，避免修改 `body.style.overflow` 破坏 GSAP `ScrollTrigger` Pin 计算）。
  - **视口空间最大化与保持原始宽高比（Commit `e6bd4d6`）**：通过 `--viewer-aspect-num` 与 `width: min(92vw, calc(81dvh * var(--viewer-aspect-num)))` 结合紧凑顶底栏，使打开检视器后的 `1.0×` 基准画幅立即填满可用视口空间（相比画廊原尺寸显著放大，且严格保持原始宽高比、不裁切不拉伸）。
  - **内层 `1.0×`–`3.0×` 细节缩放与拖拽平移（与外层 GSAP `Flip` 完全解耦）**：支持顶栏 `−` / `1.0×` / `+` / `Reset` 按钮、键盘 `+`/`-`/`0`、鼠标滚轮缩放、双击切换 `1×`/`2×`、放大后鼠标拖拽平移（带边界钳制 `clampPanOffset`），以及手机端双指捏合缩放（Pinch-to-Zoom）与单指平移观察（放大或刚结束捏合时自动屏蔽左右切图/下滑关闭手势，防止误触）；切换上一幅/下一幅或关闭检视器执行 `Flip.fit()` 前自动归零缩放状态。
- [x] **5.5 Room 05 — 策展人空间与页脚收束（[`src/data/profile.ts`](file:///home/csy/projects/personal_website/src/data/profile.ts)、[`src/components/sections/AboutSpace.tsx`](file:///home/csy/projects/personal_website/src/components/sections/AboutSpace.tsx)、[`AboutSpace.module.css`](file:///home/csy/projects/personal_website/src/components/sections/AboutSpace.module.css)、[`src/components/layout/GalleryFooter.tsx`](file:///home/csy/projects/personal_website/src/components/layout/GalleryFooter.tsx)、[`GalleryFooter.module.css`](file:///home/csy/projects/personal_website/src/components/layout/GalleryFooter.module.css)）**：
  - 实现 `#about` 策展人展馆：左侧展示策展理念引文、NovelAI 插画与光学摄影的双媒介对话卡片；右侧采用珍珠白立体画框语言呈现策展人档案卡（含实时动态馆藏计数、创作方向、GitHub 链接与显式标记 `Editable Slot` 的可编辑联系入口，零虚构履历或奖项）。
  - 下方展示三大技术与创作工艺矩阵及 Phase 2 `Room 06 · Creative Lab` 预告横幅，并由 [`GalleryFooter`](file:///home/csy/projects/personal_website/src/components/layout/GalleryFooter.tsx) 提供五大展厅快速跳转与 `↑ Return to Entrance` 收束。
  - 在 [`GalleryHeader.tsx`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.tsx) 与 [`src/App.tsx`](file:///home/csy/projects/personal_website/src/App.tsx) 中接入 `Curator · About` 顶栏导航与五展区滚动高亮监听（Scroll Spy）。
- [x] **交付 D 独立审查 6 项定点修复（Commit `253b82a`）**：
  - **[P1-1] `ArtworkViewer` 原生非被动滚轮监听与页面滚动备用锁（[`ArtworkViewer.tsx`](file:///home/csy/projects/personal_website/src/components/viewer/ArtworkViewer.tsx)、[`src/index.css`](file:///home/csy/projects/personal_website/src/index.css)）**：移除 React 被动 `onWheel`，在 `useEffect` 中对 `viewportRef` 绑定 `addEventListener('wheel', handler, { passive: false })` 并调用 `preventDefault()`，同时支持鼠标滚轮与 `ctrlKey` 触控板双指缩放；在 [`src/index.css`](file:///home/csy/projects/personal_website/src/index.css) 增加 `html:has(dialog:modal) { overflow: hidden; scrollbar-gutter: stable; }`（并在 `html` 常驻 `scrollbar-gutter: stable`），确保打开/关闭模态框时 `PhotographyWing` 的 `ScrollTrigger` Pin 不发生水平跳动且 `scrollY` 保持不变。
  - **[P1-2] 容器查询尺寸最大化与高倍率矢量/位图清晰度（[`ArtworkViewer.module.css`](file:///home/csy/projects/personal_website/src/components/viewer/ArtworkViewer.module.css)）**：移除 `.viewerZoomCanvas` 常驻的 `will-change: transform`（仅在 `data-dragging='true'` 或 `data-pinching='true'` 时临时启用），避免浏览器将 1× 位图栅格化缓存后模糊放大；将 `.canvasStageColumn` 设为 `flex: 1; min-height: 0; container-type: size`，`.viewerImageViewport` 改为 `width: min(calc(100cqw - 24px), calc((100cqh - 24px) * var(--viewer-aspect-num)))`，动态填满顶底栏之间的精确剩余空间且永不裁切顶栏或底栏。
  - **[P1-3] Pointer Capture 越界拖拽与防误触关闭（[`ArtworkViewer.tsx`](file:///home/csy/projects/personal_website/src/components/viewer/ArtworkViewer.tsx)）**：将鼠标拖拽升级为 Pointer Events + `setPointerCapture(event.pointerId)`，允许拖拽越过画框边缘继续顺畅平移；当本次拖拽发生位移（`moved === true`）时设置 `suppressBackdropClickRef`，屏蔽松手后紧随其后的 backdrop `click`，彻底消除越界拖放误关查看器问题。
  - **[P2-1] `ArtworkFrame` 背面无障碍语义与键盘滚动（[`ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx)）**：将 `.backArchiveMatboard` 从 `role="button"` 改为 `role="group"` + `aria-label`（保留 `Enter`/`Space`/`Esc` 键盘翻回），并为 `.backScrollBody` 增加 `tabIndex={0}` 与 `role="region"`，使纯键盘用户可聚焦并上下滚动阅读背面长文本。
  - **[P2-7] 数据文件隐私边界注释（[`src/data/artworks.ts`](file:///home/csy/projects/personal_website/src/data/artworks.ts)）**：在文件头部注释明确说明 `publicPromptVisible: false` 仅控制前端 UI 显示，真正私密的 Prompt、未公开笔记或原始 GPS 坐标切勿写入该文件。
  - **[P2-8] `AboutSpace` 占位联系槽位非链接化（[`AboutSpace.tsx`](file:///home/csy/projects/personal_website/src/components/sections/AboutSpace.tsx)、[`AboutSpace.module.css`](file:///home/csy/projects/personal_website/src/components/sections/AboutSpace.module.css)、[`src/data/profile.ts`](file:///home/csy/projects/personal_website/src/data/profile.ts)）**：将 `isPlaceholder: true` 的联系方式占位项渲染为不可点击的静态 `.linkCardStatic` + `"Editable Slot"` 标签（移除自指 `href="#about"`），同时保留 `profile.ts` 第一人称策展陈述原样等待用户确认。
- [x] **交付 D 画框上沿操作栏（`Frame Top Rail`）UI/UX 统一修复（Commit `7efd2a1`）**：
  - **彻底消除正面遮挡作品画面**：将 `⤢ Expand` 按钮与 `Placeholder · {aspectRatio}` 标签从 `.canvasViewport` 图像层移出至画框上沿专属操作栏 `.frameTopRail`（预留真实布局高度 `min-height: 2.35rem`），使 `.canvasViewport` 100% 纯净展示作品画面、零覆盖物。
  - **正反面 `Expand` 位置、尺寸与视觉样式 100% 一致**：正面 `.frontFrameSurface` 与背面 `.backArchiveMatboard` 均紧贴 `.outerBevelFrame`（`padding: 10px`）内侧，在各自顶部首行共享同一个 `.frameTopRail` 与 `.frameExpandBtn` 样式结构，不受 `data-variant`（`hero-museum` / `salon-compact` / `collector-mat`）卡纸厚度或作品宽高比影响，翻转前后 `Expand` 处于完全相同的像素坐标且背面滚动时保持固定。
- [x] **交付 D 上线后 Android 真机移动端 3 项独立 Hotfix（Commit `a7bb5f2`）**：
  - **[P1-1] 消除画框触摸异常大面积蓝色高亮（[`src/index.css`](file:///home/csy/projects/personal_website/src/index.css)、[`ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx)、[`ArtworkFrame.module.css`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.module.css)）**：为交互元素与画框正反面容器显式设置 `-webkit-tap-highlight-color: transparent`，对正面图像与结构标签设置 `user-select: none` 及 `<img draggable={false}>`，同时保留背面 `.backNarrativeText`、`.backPromptBox`、`.backSpecVal`、`.backTitle` 的 `user-select: text` 可复制能力与键盘 `:focus-visible` 焦点环；翻转时仅在键盘触发（`viaKeyboard === true`）下转移焦点，避免触屏点击强制聚焦整卡。
  - **[P1-2] 修复连续翻转后背面锁死无法翻回正面（[`ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx)、[`ArtworkFrame.module.css`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.module.css)）**：移除阻塞点击 `0.68s` 的 `isFlippingRef` 锁，改为 `45ms` 合成重复事件去重 + GSAP `overwrite: true`（`0.58s power3.out`）支持中途平滑反向翻转；修复快速连点触发浏览器双击自动选词导致 `window.getSelection()` 永久阻塞背面点击的问题（仅在长按 `>= 420ms` 选中文本、拖拽位移 `> 14px` 或发生滚动时保留背面不翻转，普通短按 `< 420ms` 自动清理双击误选并稳定翻回正面）；根据 `data-flipped` 显式切换正反面 `z-index` 与 `pointer-events`，并将常驻 `will-change: transform` 限定于桌面端 `@media (min-width: 1024px)`。
  - **[P1-3] 修复移动端顶部导航冗余透字与主体布局偏右/横向溢出（[`src/index.css`](file:///home/csy/projects/personal_website/src/index.css)、[`src/styles/tokens.css`](file:///home/csy/projects/personal_website/src/styles/tokens.css)、[`GalleryHeader.module.css`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.module.css)、[`AiArtWing.module.css`](file:///home/csy/projects/personal_website/src/components/sections/AiArtWing.module.css)、[`AtriumHall.module.css`](file:///home/csy/projects/personal_website/src/components/sections/AtriumHall.module.css)、[`EntranceHero.module.css`](file:///home/csy/projects/personal_website/src/components/sections/EntranceHero.module.css)、[`PhotographyWing.module.css`](file:///home/csy/projects/personal_website/src/components/sections/PhotographyWing.module.css)、[`AboutSpace.module.css`](file:///home/csy/projects/personal_website/src/components/sections/AboutSpace.module.css)、[`src/App.module.css`](file:///home/csy/projects/personal_website/src/App.module.css)）**：在 `html`、`body`、`#root`、`.galleryMain` 统一增加 `overflow-x: clip`，并将 `scrollbar-gutter: stable` 限定于桌面端 `@media (min-width: 1024px)`；移除 `AiArtWing.module.css` 移动端（`<= 767px`）对 Slot 1/4 施加的左内边距偏移并重置所有高优先级 `grid-column` 选择器为 `1 / -1 !important`；收敛移动端光晕（`.heroHalo`、`.pedestalAura`、`.slideAmbientHalo`）边界防止撑宽 `documentElement.scrollWidth`；将移动端 `GalleryHeader` 重构为高遮蔽度（`rgba(248, 249, 251, 0.95)` + `blur(18px)`）紧凑双行布局（高度由 `173.7px` 降至 `81.5px`）。

---

## 4. 当前批次阶段交付报告（【交付 D 完成报告】双面画框、`ArtworkViewer` 与 `AboutSpace`）

### 4.1 仓库状态与前置核实
- **工作目录**：`/home/csy/projects/personal_website`
- **前置交付 C 验收完成 Commit**：`0271745`（Tag: `batch-c-approved`，已在本地创建）
- **前置进度文档同步 Commit**：`0166a66` (`docs(progress): record Batch C review repair pass and verification results`)
- **交付 D 功能主 Commit**：`0ea26a3` (`feat(batch-d): implement dual-sided 3D frame flip, GSAP Flip ArtworkViewer, AboutSpace, and GalleryFooter`)
- **交付 D 核心交互修正 Commit**：`e6bd4d6` (`fix(batch-d): maximize ArtworkViewer stage with 1x-3x detail zoom/pan and implement symmetrical click-to-flip on ArtworkFrame`)
- **交付 D 独立审查定点修复 Commit**：`253b82a` (`fix(batch-d): apply review fixes P1-1..P1-3 and P2-1/P2-7/P2-8 for viewer wheel/sizing/drag, backface a11y, and about slot`)
- **交付 D 画框上沿操作栏 UI/UX 统一 Commit**：`7efd2a1` (`fix(batch-d): unify ArtworkFrame top rail and move Expand outside artwork canvas`)
- **实际安装依赖版本**：
  - 生产依赖：`react@19.3.1`、`react-dom@19.3.1`、`gsap@3.15.0`、`@gsap/react@2.1.2`
  - 开发依赖：`vite@8.3.5`、`typescript@5.9.3`、`eslint@10.14.0`、`typescript-eslint@8.72.1`

### 4.2 交付 D 实际修改 / 新增文件清单
| 操作 | 文件路径 | 核心职责与变更说明 |
| :--- | :--- | :--- |
| `NEW` | [`src/utils/imageAssets.ts`](file:///home/csy/projects/personal_website/src/utils/imageAssets.ts) | `resolveArtworkArchive` 零虚构背面元数据提取（含 `publicPromptVisible === false` 与缺省降级）及 `preloadArtworkNeighbors` 邻居高清图预加载 |
| `MODIFY` | [`src/components/frame/ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx), [`ArtworkFrame.module.css`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.module.css) | 双面画框 3D `rotateY(180deg)` 翻转、背面珍珠白档案卡（独立滚动 `.backScrollBody`）、翻转时暂停悬停倾角、`inert` 焦点隔离、`Motion: Reduced` 透明度切换，以及独立 `⤢ Expand` 全屏触发按钮 |
| `NEW` | [`src/hooks/useArtworkNavigation.ts`](file:///home/csy/projects/personal_website/src/hooks/useArtworkNavigation.ts) | 基于稳定 `id` 的动态作品集合切换 Hook，支持当前筛选子集、视口最近画框锚点解析与关闭焦点恢复 |
| `NEW` | [`src/components/viewer/ArtworkViewer.tsx`](file:///home/csy/projects/personal_website/src/components/viewer/ArtworkViewer.tsx), [`ArtworkViewer.module.css`](file:///home/csy/projects/personal_website/src/components/viewer/ArtworkViewer.module.css) | 原生 `<dialog>` 顶层模态检视器：GSAP `Flip.from()` 原位放大、`Flip.fit()` 缩回原画框、可折叠创作档案抽屉、键盘（`Esc`/`←`/`→`/`I`）与移动端触摸滑动支持 |
| `MODIFY` | [`src/types/gallery.ts`](file:///home/csy/projects/personal_website/src/types/gallery.ts), [`src/data/profile.ts`](file:///home/csy/projects/personal_website/src/data/profile.ts) | 为 `CuratorProfile` 增加 `dualPracticeEssay` 与链接 `isPlaceholder` 标识，完善可编辑策展自述与双媒介创作说明 |
| `NEW` | [`src/components/sections/AboutSpace.tsx`](file:///home/csy/projects/personal_website/src/components/sections/AboutSpace.tsx), [`AboutSpace.module.css`](file:///home/csy/projects/personal_website/src/components/sections/AboutSpace.module.css) | 5.5 `Room 05 · Curator Pavilion`：策展理念、AI 插画与摄影双媒介对话、珍珠白策展人档案卡、技术工艺矩阵与 Phase 2 实验室预告 |
| `NEW` | [`src/components/layout/GalleryFooter.tsx`](file:///home/csy/projects/personal_website/src/components/layout/GalleryFooter.tsx), [`GalleryFooter.module.css`](file:///home/csy/projects/personal_website/src/components/layout/GalleryFooter.module.css) | 展馆页脚：五大空间节点快捷跳转、`↑ Return to Entrance`、动态馆藏计数与动效模式台账 |
| `MODIFY` | [`src/components/layout/GalleryHeader.tsx`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.tsx) | 在顶栏 `GALLERY_ZONES` 中新增 `Curator · About` (`#about`) 导航项 |
| `MODIFY` | [`src/components/sections/EntranceHero.tsx`](file:///home/csy/projects/personal_website/src/components/sections/EntranceHero.tsx), [`AtriumHall.tsx`](file:///home/csy/projects/personal_website/src/components/sections/AtriumHall.tsx), [`AiArtWing.tsx`](file:///home/csy/projects/personal_website/src/components/sections/AiArtWing.tsx), [`PhotographyWing.tsx`](file:///home/csy/projects/personal_website/src/components/sections/PhotographyWing.tsx) | 转发画框触发按钮 `triggerEl`（以及 `AiArtWing` 当前筛选后的可见作品列表 `filteredArtworks`）至 `ArtworkViewer` |
| `MODIFY` | [`src/App.tsx`](file:///home/csy/projects/personal_website/src/App.tsx), [`src/App.module.css`](file:///home/csy/projects/personal_website/src/App.module.css) | 串联 `EntranceHero` → `AtriumHall` → `AiArtWing` → `PhotographyWing` → `AboutSpace` → `GalleryFooter` 与全局 `ArtworkViewer`，更新五展区 Scroll Spy |

### 4.3 自动化验证真实结果
- **TypeScript 类型检查 (`npx tsc -b`)**：通过（`0 errors`，零输出）。
- **ESLint 静态检查 (`npm run lint`)**：通过（`0 errors, 0 warnings`）。
- **生产构建 (`npm run build`)**：通过（耗时 `311ms`）：
  - `dist/index.html`：`1.12 kB` (`gzip: 0.59 kB`)
  - `dist/assets/index-Cdr6aegD.css`：`99.77 kB` (`gzip: 16.94 kB`)
  - `dist/assets/index-Hu-cptYY.js`：`489.38 kB` (`gzip: 159.54 kB` — 列入第 5 节交付 E 拆包优化跟踪项)
- **生产依赖安全审计 (`npm audit --omit=dev`)**：通过（`found 0 vulnerabilities`）。

---

## 5. 待解决问题与已知限制（Open Issues & Non-Blocking Items Tracked for Batch E）

> **说明**：以下 3 项均为**非阻塞性跟踪项（Non-Blocking Issues）**，不影响交付 D（Stage 1.4）最终验收与本地稳定版本归档，统一纳入交付 E（Stage 1.5：性能、响应式与无障碍全面打磨）或开发期已知约束管理。

1. **WSL2 浏览器截图与真实 CLS 实测限制（非阻塞环境限制，需宿主浏览器配合）**：
   - **现状**：WSL2 命令行环境无浏览器二进制文件，无法自动生成 `1440×900` 与 `375×812` 截图或运行浏览器内 CLS 测量。代码层面所有 `ArtworkFrame` 均通过元数据 `width / height` 锁定内联 `aspect-ratio`（零布局偏移）。
2. **首屏 JS 包体积待在交付 E（Stage 1.5）拆包优化（`gzip: 159.33 kB` vs 目标 `< 95 KB`，非阻塞后续阶段任务）**：
   - **现状**：当前单入口包 `dist/assets/index-Dg-dltt1.js` 的 gzip 体积为 **`159.33 kB`**（未压缩 `488.53 kB`，包含 React 19、GSAP 全插件、五大展厅、`ArtworkViewer` 与 `DesignSystemShowcase` 样板间）。
   - **解决路径**：在交付 E（Stage 1.5 性能调优）中通过 `React.lazy` 按需动态导入（拆分 `DesignSystemShowcase`、`ArtworkViewer` 及非首屏区块）与 Vite `manualChunks` 策略将首屏主包降至目标区间。
3. **开发依赖 `minimatch` 低危告警（零生产影响，非阻塞）**：
   - **现状**：全量 `npm audit` 存在开发期 ESLint 传递依赖 `minimatch` 告警；生产环境审计 `npm audit --omit=dev` 实测为 `0 vulnerabilities`。

---

## 6. 最近 Git 提交记录与安全回滚说明（Recent Git Commits & Safe Rollback）

| Commit SHA | 提交时间 | Commit Message | 变更规模 | 阶段角色 |
| :--- | :--- | :--- | :--- | :--- |
| `a7bb5f2` | `2026-11-03 12:04:21 +0800` | `fix(batch-d): resolve mobile blue tap highlight, backface flip lock, and mobile layout alignment` | `11 files changed, 314 insertions(+), 79 deletions(-)` | **交付 D 上线后 Android 真机 3 项移动端独立 Hotfix** |
| `1431608` | `2026-11-02 19:21:14 +0800` | `docs: update Azure Nginx 80/443 and sing-box 8443 deployment rules` | `3 files changed, 71 insertions(+), 39 deletions(-)` | **Azure `80/443` 与 `sing-box` `8443` 部署规则同步** |
| `05b8b4e` | `2026-11-02 19:01:47 +0800` | `docs(progress): mark Batch D as approved and archive final acceptance status` | `1 file changed, 28 insertions(+), 23 deletions(-)` | **交付 D 用户最终验收归档提交（Tag: `batch-d-approved`）** |
| `cda3499` | `2026-11-02 17:37:41 +0800` | `docs(progress): record ArtworkFrame top rail UI/UX unification and build metrics` | `1 file changed, 16 insertions(+), 10 deletions(-)` | **交付 D 上沿操作栏修复进度同步** |
| `7efd2a1` | `2026-11-02 17:36:24 +0800` | `fix(batch-d): unify ArtworkFrame top rail and move Expand outside artwork canvas` | `2 files changed, 225 insertions(+), 191 deletions(-)` | **交付 D 画框上沿操作栏统一与零遮挡修复（代码终态）** |
| `2da29c2` | `2026-11-02 17:26:12 +0800` | `docs(progress): record Batch D review fixes and updated verification metrics` | `1 file changed, 23 insertions(+), 16 deletions(-)` | **交付 D 审查修复进度同步** |
| `253b82a` | `2026-11-02 17:23:58 +0800` | `fix(batch-d): apply review fixes P1-1..P1-3 and P2-1/P2-7/P2-8 for viewer wheel/sizing/drag, backface a11y, and about slot` | `8 files changed, 196 insertions(+), 89 deletions(-)` | **交付 D 独立审查 6 项定点修复** |
| `695e62a` | `2026-11-02 17:02:00 +0800` | `docs(progress): record Batch D interaction refinements and updated build metrics` | `1 file changed, 20 insertions(+), 16 deletions(-)` | **交付 D 交互修正进度同步** |
| `e6bd4d6` | `2026-11-02 16:59:36 +0800` | `fix(batch-d): maximize ArtworkViewer stage with 1x-3x detail zoom/pan and implement symmetrical click-to-flip on ArtworkFrame` | `4 files changed, 859 insertions(+), 308 deletions(-)` | **交付 D 核心交互修正（检视器放大缩放 + 对称翻转）** |
| `dd627f0` | `2026-11-02 16:26:50 +0800` | `docs(progress): record Batch C approval tag and Batch D stage delivery report` | `1 file changed, 75 insertions(+), 72 deletions(-)` | **交付 D 进度文档记录** |
| `0ea26a3` | `2026-11-02 16:23:49 +0800` | `feat(batch-d): implement dual-sided 3D frame flip, GSAP Flip ArtworkViewer, AboutSpace, and GalleryFooter` | `19 files changed, 3792 insertions(+), 364 deletions(-)` | **交付 D 功能主提交** |
| `0166a66` | `2026-11-02 16:00:12 +0800` | `docs(progress): record Batch C review repair pass and verification results` | `1 file changed, 26 insertions(+), 15 deletions(-)` | **交付 C 审查修复进度同步** |
| `0271745` | `2026-11-02 15:58:39 +0800` | `fix(batch-c): define missing CSS tokens, bind spatialLayout in AiArtWing, and refine PhotographyWing pin/a11y` | `4 files changed, 95 insertions(+), 20 deletions(-)` | **交付 C 审查定点修复（`batch-c-approved` 终态）** |
| `3565d7c` | `2026-11-02 13:36:27 +0800` | `feat(batch-c): implement dynamic collection, AiArtWing salon, and PhotographyWing corridor` | `12 files changed, 2652 insertions(+), 123 deletions(-)` | **交付 C 功能主提交** |
| `c579364` | `2026-11-01 21:58:02 +0800` | `fix(batch-b): prevent abort listener leak on rapid navigation and sync progress docs` | `2 files changed, 29 insertions(+), 8 deletions(-)` | **交付 B 审查收口微调（`batch-b-approved` 终态）** |
| `3b0bc30` | `2026-11-01 21:15:29 +0800` | `style(batch-a): tune ArtworkFrame hover 3D tilt to ±4.8deg per user feedback` | `5 files changed, 36 insertions(+), 36 deletions(-)` | **交付 A 画框 `±4.8°` 倾角微调提交（`batch-a-approved` 终态）** |

- **安全回滚说明（避免使用破坏性的 `git reset --hard`）**：
  1. **前置检查**：执行任何回滚前，先运行 `git status` 确认工作区无未保存更改（如有未提交修改，先执行 `git stash push -u -m "wip-backup"`）。
  2. **方式一：基于交付 D 最终验收稳定标签（`batch-d-approved`）或交付 C 稳定标签（`batch-c-approved`）切出独立恢复分支（推荐）**：
     ```bash
     # 恢复至 Batch D 最终验收稳定版本
     git switch -c rollback/batch-d batch-d-approved

     # 或退回至 Batch C 最终验收稳定版本
     git switch -c rollback/to-batch-c batch-c-approved
     ```
  3. **方式二：在当前分支反向撤销交付 D 全部功能/修正提交（保留协作文档提交历史）**：
     ```bash
     git revert --no-edit 7efd2a1 253b82a e6bd4d6 0ea26a3
     ```

---

## 7. 下一步计划（Next Steps）

1. **已验收 Batch D 稳定版（`batch-d-approved`）的提前部署准备（不改变阶段门禁）**：
   - 长期部署规则已更新为：`sing-box` 使用 `8443`，Nginx 计划使用 `80/443`；迁移状态以 Azure 服务器实际监听状态与代理连通性检查为准；严禁修改、重启、停止或破坏现有 `sing-box` 服务；本地 WSL2 构建、Azure 仅运行 Nginx 静态站点；采用版本目录（`/var/www/between-frames/releases/<timestamp>`）、可验证的软链接切换（`current`）与回滚流程；先验证 HTTP（`80`），证书配置成功后再启用 HTTPS（`443`）。
   - 本次属于 `Batch D` 稳定版的提前部署，**不自动视为交付 E（Batch E）或交付 F（Batch F）完成**。在未获用户明确指令前，不自动更改服务器配置，也不自动推送 GitHub。
2. **等待用户明确批准启动交付 E（Batch E — Stage 1.5 · 性能、响应式与无障碍全面打磨）**：
   - 在用户正式下达进入 **交付 E** 的指令前，严格保持阶段门禁 `LOCKED`，不提前修改任何业务代码。

---

## 8. 以后每阶段交付的强制进度文档维护要求（Per-Stage Handoff Checklist）

从交付 A 起，**每一个交付批次（Batch A – Batch F）以及每一次审查修复完成后**，开发 Agent 必须在提交给用户和 Reviewer 之前完成以下动作：
1. [x] 更新本文件 **第 1 节（当前开发阶段与门禁状态）**、**第 2.1 节（六阶段全局开发进度矩阵）** 与 **第 2.2 节（每批次稳定版本 Git Tag 与 GitHub 私有仓库备份台账）**。
2. [x] 在 **第 3 节（已完成任务清单）** 勾选并补充本批次实际完成的任务项与关键文件链接。
3. [x] 在 **第 4 节（当前批次阶段交付报告）** 写入最新批次的完整交付报告（含真实文件变更表、`tsc` / `lint` / `build` / `audit` 实测数据、本地预览与验收路径）。
4. [x] 在 **第 5 节（待解决问题与已知限制）** 如实更新已关闭的问题、范围/数量偏差、性能待跟踪指标或 Claude Opus Reviewer 指出的待修复项。
5. [x] 在 **第 6 节（最近 Git 提交记录与安全回滚说明）** 记录最新 Commit SHA、Commit Message 与非破坏性安全回滚方式（`git revert` 或分支恢复）。
6. [x] 在 **第 7 节（下一步计划）** 明确下一阶段目标，并在回复用户的报告中附带分步式 **《人工亲自验收与功能检测指南》**，保持阶段门禁为 `LOCKED` 直至用户明确批准。
