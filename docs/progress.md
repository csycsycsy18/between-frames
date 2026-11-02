# Between Frames — 项目进度与多 Agent 交接主控台 (`docs/progress.md`)

> **文档职责**：本文件是 **Gemini 开发 Agent** 与 **Claude Opus 审查 Agent (`between-frames-reviewer`)** 协同工作的实时进度与交付证据中心。每次完成一个交付批次（或完成审查修复）必须同步更新本文件；审查 Agent 每次审查前必须读取 [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md) 与本文件，对 [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md) 优先读取当前阶段相关章节（必要时才读全文），无需依赖任何聊天上下文记忆。

---

## 1. 当前开发阶段与门禁状态（Current Stage & Gate Status）

| 维度 | 当前状态 |
| :--- | :--- |
| **当前所处批次** | **交付 C（Batch C：AI 插画与个人摄影双展区画廊 / Stage 1.3 · 强制视觉关卡 2）** |
| **开发状态** | **已完成交付 C 功能编码（`3565d7c`）与独立审查 4 项定点修复（`0271745`），等待复查与用户验收** |
| **审查状态 (`between-frames-reviewer`)** | **已完成首轮独立审查并落实全部修复项（`P1-1`, `P1-2`, `P2-1`, `P2-2`），待复核确认** |
| **用户验收状态** | **交付 A 已验收通过（`3b0bc30`，Tag: `batch-a-approved`）；交付 B 已验收通过（`c579364`，Tag: `batch-b-approved`）；交付 C 待用户亲自验收** |
| **GitHub 私有仓库备份状态** | **已连接 `origin` (`https://github.com/csycsycsy18/between-frames`)；`batch-a-approved` 与 `batch-b-approved` 已同步；`batch-c-approved` 待用户验收批准后创建并推送** |
| **阶段门禁（Stage Gate）** | 🔒 **LOCKED — 未获用户明确批准前，严禁提前进入交付 D（Batch D）** |
| **最近更新日期** | `2026-11-02` |

---

## 2. 六阶段全局开发进度矩阵与版本保护台账（Batch A – Batch F）

### 2.1 六阶段全局开发进度矩阵

| 批次 | 对应阶段 | 核心范围 | 状态 | 对应 Git Commit | 审查结论 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **基线** | Pre-Stage 1.0 | 初始 Vite + React 19 + TS 5.9 模板与技能库归档 | ✅ 已完成 | `37cd7b8` | N/A |
| **交付 A** | Stage 1.0 + 1.1 | 工程基础、标准设计令牌、字体排版、空间光影背景、顶栏、珍珠白立体画框 `ArtworkFrame`、12 幅占位作品与视觉设计系统样板页 | ✅ **已完成（用户验收通过 · `batch-a-approved`）** | `8b53880`, `3161d61`, `3b0bc30` | 已通过 |
| **交付 B** | Stage 1.2 | 沉浸式首页 `EntranceHero`（入场仪式+跳过机制）、鼠标多层视差 `usePointerParallax` 与中央展厅 `AtriumHall`（强制视觉关卡 1） | ✅ **已完成（用户验收通过 · `batch-b-approved`）** | `9ed75a6`, `83f18ad`, `c579364` | 已通过 |
| **交付 C** | Stage 1.3 | **动态作品集合（增删/隐藏 `published`/排序 `order`）+ 背面元数据预留（`aiMeta`/`photoMeta`）**、`AiArtWing`（12 列非对称沙龙画廊）与 `PhotographyWing`（桌面端 `ScrollTrigger` 横向长廊 + **手机端横向触摸滑动 `scroll-snap-type: x mandatory` 摄影长廊**）（强制视觉关卡 2） | 🔍 **已完成审查修复待复核（Review Fixes Applied）** | `3565d7c`, `0271745` | 审查修复已完成 |
| **交付 D** | Stage 1.4 | **双面画框 3D 翻转（点击画框主体 `rotateY(180deg)` 查看背面档案卡）+ 专属放大按钮触发 `ArtworkViewer`（GSAP `Flip` 原位无缝放大/缩回检视器）** + `AboutSpace` 策展人空间与 `GalleryFooter` | ⏳ 未开始（门禁锁定） | — | — |
| **交付 E** | Stage 1.5 | 全站多视口响应式校准、无障碍焦点环与 `prefers-reduced-motion` 全面核验、性能实测与 `README.md` | ⏳ 未开始（门禁锁定） | — | — |
| **交付 F** | Stage 1.6 | Azure Ubuntu 24.04 Nginx 80 端口静态原子化发布、回滚脚本与 `sing-box` 443 严格隔离验证 | ⏳ 未开始（门禁锁定） | — | — |

### 2.2 每批次稳定版本 Git Tag 与 GitHub 私有仓库备份台账（Version Protection & GitHub Backup Ledger）

- **本地仓库路径**：`/home/csy/projects/personal_website`
- **GitHub 私有仓库（`origin`）**：`https://github.com/csycsycsy18/between-frames`（分支：`master` → `origin/master`）
- **版本打标与推送铁律**：
  1. 每个 Batch 仅在完成开发、审查修复及**用户最终验收批准**后创建稳定版本 Tag（`batch-x-approved`），严格指向最终验收通过的 Commit SHA，绝不指向未经批准的中间提交。
  2. 历史批次（Batch A、Batch B）已获用户授权补建 Tag 并同步至远程。
  3. 仅在用户授权下将当前分支与对应 Tag 推送至 GitHub 私有仓库；严禁创建公开仓库、上传私人原图/API Key/敏感信息或执行 `git push --force`、`git reset --hard`。正式作品原图与摄影 RAW 文件需单独冷备份。

| 批次 | 最终验收 Commit SHA | 稳定版本 Git Tag | GitHub 同步状态 (`origin`) | 用户批准情况 | 可恢复版本信息（非破坏性回滚命令） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **基线 (Baseline)** | `37cd7b8` | — | ✅ 已同步至 `origin/master` | ✅ 已确认 | `git switch -c rollback/baseline 37cd7b8` |
| **交付 A (Batch A)** | `3b0bc30` | `batch-a-approved` *(✅ 已创建，指向 `3b0bc30`)* | ✅ Commit 与 `batch-a-approved` Tag 均已推送至 `origin` | ✅ 用户已验收通过并授权补建 Tag | `git switch -c rollback/batch-a batch-a-approved` |
| **交付 B (Batch B)** | `c579364` | `batch-b-approved` *(✅ 已创建，指向 `c579364`)* | ✅ Commit 与 `batch-b-approved` Tag 均已推送至 `origin` | ✅ 用户已验收通过并授权补建 Tag | `git switch -c rollback/batch-b batch-b-approved` |
| **交付 C (Batch C)** | `0271745` *(待最终验收)* | `batch-c-approved` *(未创建，待用户验收批准)* | ⏳ 本地已提交（待验收后推送） | 🔍 待用户手动验收与复查 | `git switch -c rollback/to-batch-b batch-b-approved` |
| **交付 D (Batch D)** | — *(待开发)* | `batch-d-approved` *(未创建)* | ⏳ 未开始 | ⏳ 待开发与验收 | — |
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

### 3.4 交付 C：动态馆藏数据契约、背面元数据预留与 AI Art / Photography 双展翼画廊（Stage 1.3 · 强制视觉关卡 2）
- [x] **动态作品集合管理与背面元数据结构预留（[`src/types/gallery.ts`](file:///home/csy/projects/personal_website/src/types/gallery.ts)、[`src/data/artworks.ts`](file:///home/csy/projects/personal_website/src/data/artworks.ts)）**：
  - 在 `ArtworkItem` 中新增 `published?: boolean`（默认 `true`，设 `false` 立即从全站展厅、门户与计数器中隐藏）、`order?: number`（展厅内自定义排序权重）与可选 `spatialLayout?: ArtworkSpatialLayout`。
  - 实现 [`getPublishedArtworks()`](file:///home/csy/projects/personal_website/src/data/artworks.ts#L347-L361)、[`getPublishedArtworksByCategory()`](file:///home/csy/projects/personal_website/src/data/artworks.ts#L366-L371)、[`resolveArtworkSpatialLayout()`](file:///home/csy/projects/personal_website/src/data/artworks.ts#L377-L384) 与 [`formatArchiveNumber()`](file:///home/csy/projects/personal_website/src/data/artworks.ts#L389-L391)，彻底消除 `6` 或 `12` 的硬编码限制。
  - 扩展 [`AiArtworkMeta`](file:///home/csy/projects/personal_website/src/types/gallery.ts#L48-L75)（`generator`、`model`、`themeTag`、`aspectSpec`、`prompt`、`negativePrompt`、`publicPromptVisible`、`seed`、`steps`、`sampler`、`cfgScale`、`generatedAt`、`curatorNote`）与 [`PhotoArtworkMeta`](file:///home/csy/projects/personal_website/src/types/gallery.ts#L82-L105)（`capturedAt`、`location`、`story`、`camera`、`lens`、`focalLength`、`aperture`、`shutterSpeed`、`iso`、`lensOrFocal`、`photographerNote`），并为 12 幅占位作品补充完整示例数据（其中 `ai-05` 演示 `publicPromptVisible: false` 选择性公开策略）。
  - 在 [`ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx) 中增强正面铭牌摘要拼接逻辑，当任何可选字段缺省时自动优雅回退，绝不渲染 `undefined`。
- [x] **5.3 Wing I — AI Art · NovelAI 12 列非对称沙龙展区（[`src/components/sections/AiArtWing.tsx`](file:///home/csy/projects/personal_website/src/components/sections/AiArtWing.tsx)、[`AiArtWing.module.css`](file:///home/csy/projects/personal_website/src/components/sections/AiArtWing.module.css)）**：
  - 实现桌面端 12 列黄金比例非对称错落画廊（`data-salon-slot="0..5"` 6 槽循环节奏，自动兼容任意数量作品）、平板端 6 列双栏错落与手机端单列微错位流。
  - 实现画幅比例筛选栏（`All Works`、`Portrait`、`Panoramic`、`Square 1:1`），切换筛选时自动调用 `requestAnimationFrame(() => ScrollTrigger.refresh())`，保证下方摄影长廊 Pin 坐标始终精确。
  - 每个画框底座配备环境主色调柔光光晕（`--pedestal-tint`）、策展导读、生成参数速览条与 Prompt 索引状态标识，并支持 `ScrollTrigger.batch()` 渐次入场揭示（`Motion: Reduced` 下直接静态呈现）。
  - 完备支持 `0` 幅作品/空筛选（珍珠白档案空状态卡 + 一键重置按钮）与 `1` 幅作品（居中独展基座 `.salonMatrixSingle`）边界情况。
- [x] **5.4 Wing II — Photography 个人摄影水平典藏长廊（[`src/components/sections/PhotographyWing.tsx`](file:///home/csy/projects/personal_website/src/components/sections/PhotographyWing.tsx)、[`PhotographyWing.module.css`](file:///home/csy/projects/personal_website/src/components/sections/PhotographyWing.module.css)）**：
  - **桌面端（`>= 1024px` 且 `Motion: Active` 且作品数 `> 1`）**：通过 `ScrollTrigger`（`pin: true` 绑定在内部 `.corridorPinStage` 容器上，`scrub: 0.65`，`invalidateOnRefresh: true`）将纵向滚动转化为横向典藏长廊推进，根据 `track.scrollWidth - scroller.clientWidth` 动态计算行程，同步更新顶部 `PLATE 01 / N` 计数器、当前作品地标与底部进度标尺。
  - **手机端 / 平板端（`< 1024px`）与 `Motion: Reduced` 模式（主方案）**：采用**原生横向触摸滑动摄影长廊**（`overflow-x: auto; scroll-snap-type: x mandatory; scroll-snap-align: center; touch-action: pan-x pan-y; overscroll-behavior-x: contain`），单张作品居中吸附并在两侧自然露出相邻画框边缘引导滑动，垂直滑动可顺畅离开摄影区，绝不卡死页面滚动。
  - **常驻铭牌与实时吸附状态同步（`scroll-snap-state-sync`）**：所有摄影画框下方常驻展示典藏卡纸铭牌、拍摄故事摘录与相机/镜头/光圈/快门/ISO 参数条（无需悬停）；结合原生 `scrollsnapchange` 事件与 `IntersectionObserver (threshold: [0.55, 0.75])` 双重保障，在滑动时实时同步 `01 / N` 序号与页码胶囊的 `aria-current="true"` 无障碍状态。
  - **双向按钮与键盘巡航**：支持点击 `01..N` 页码胶囊、`← Prev` / `Next →` 按钮以及聚焦长廊后按键盘 `←` / `→` 方向键切换作品（桌面端平滑驱动 `ScrollTrigger` 窗口滚动进度，移动端/减弱动态模式直接平滑滚动横向轨道 `scrollerEl.scrollTo({ left })`，绝不引发页面纵向乱跳）。
- [x] **全站空间流串联与导航同步（[`src/App.tsx`](file:///home/csy/projects/personal_website/src/App.tsx)、[`GalleryHeader.tsx`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.tsx)、[`EntranceHero.tsx`](file:///home/csy/projects/personal_website/src/components/sections/EntranceHero.tsx)、[`AtriumHall.tsx`](file:///home/csy/projects/personal_website/src/components/sections/AtriumHall.tsx)）**：
  - 顶栏导航、首屏展翼胶囊、中央展厅左右双门户按钮与滚动监听（Scroll Spy）全部精确接入 `#ai-art` 与 `#photography`。
- [x] **交付 C 独立审查 4 项定点修复（Commit `0271745`）**：
  - **[P1-1] 补齐 CSS 令牌（[`src/styles/tokens.css`](file:///home/csy/projects/personal_website/src/styles/tokens.css)）**：正式定义 `--glass-gallery-surface`、`--shadow-ambient-sm`、`--radius-md` (`10px`) 与 `--radius-lg` (`16px`)。
  - **[P1-2] 绑定 `resolveArtworkSpatialLayout` 空间排布（[`AiArtWing.tsx`](file:///home/csy/projects/personal_website/src/components/sections/AiArtWing.tsx)、[`AiArtWing.module.css`](file:///home/csy/projects/personal_website/src/components/sections/AiArtWing.module.css)）**：在 `.salonGridItem` 上绑定 `data-col-span={layout.colSpan}`、`data-offset-y={layout.offsetY}` 与 `data-single-item`，由 `--pedestal-col-span`（`hero: 6`、`wide: 7`、`medium: 5`、`compact: 4`）与 `--pedestal-offset-y` 驱动网格跨度与垂直错位，同时保留 6 槽位左右交替韵律与比例筛选后的跨度适配。
  - **[P2-1] 桌面端摄影轨道未溢出视口时跳过 Pin（[`PhotographyWing.tsx`](file:///home/csy/projects/personal_website/src/components/sections/PhotographyWing.tsx)）**：仅在 `artworks.length > 1 && getScrollDistance() > 0` 时启用横向 `ScrollTrigger` Pin，移除固定 `480px` 空滚下限。
  - **[P2-2] 修正摄影底栏索引条 ARIA 角色（[`PhotographyWing.tsx`](file:///home/csy/projects/personal_website/src/components/sections/PhotographyWing.tsx)）**：将 `.hudIndexStrip` 的 `role="tablist"` 修正为 `role="group"`，与内部 `aria-current="true"` 按钮语义一致。

---

## 4. 当前批次阶段交付报告（【交付 C 完成报告】AI 插画与个人摄影双展区画廊）

### 4.1 仓库状态与前置核实
- **工作目录**：`/home/csy/projects/personal_website`
- **前置交付 B 验收完成 Commit**：`c579364`（Tag: `batch-b-approved`）
- **前置文档与标签同步 Commit**：`bac925f` (`docs(progress): record batch-a-approved and batch-b-approved tags and GitHub sync status`)
- **交付 C 功能主 Commit**：`3565d7c` (`feat(batch-c): implement dynamic collection, AiArtWing salon, and PhotographyWing corridor`)
- **交付 C 审查定点修复 Commit**：`0271745` (`fix(batch-c): define missing CSS tokens, bind spatialLayout in AiArtWing, and refine PhotographyWing pin/a11y`)
- **实际安装依赖版本**：
  - 生产依赖：`react@19.3.1`、`react-dom@19.3.1`、`gsap@3.15.0`、`@gsap/react@2.1.2`
  - 开发依赖：`vite@8.3.5`、`typescript@5.9.3`、`eslint@10.14.0`、`typescript-eslint@8.72.1`

### 4.2 交付 C 实际修改 / 新增文件清单
| 操作 | 文件路径 | 核心职责与变更说明 |
| :--- | :--- | :--- |
| `MODIFY` | [`src/types/gallery.ts`](file:///home/csy/projects/personal_website/src/types/gallery.ts) | 新增 `ArtworkSpatialLayout`、扩展 `AiArtworkMeta` 与 `PhotoArtworkMeta` 背面元数据契约，为 `ArtworkItem` 增加 `published`、`order` 与可选 `spatialLayout` |
| `MODIFY` | [`src/data/artworks.ts`](file:///home/csy/projects/personal_website/src/data/artworks.ts) | 为 12 幅占位作品补全 `published`、`order` 及完整 `aiMeta` / `photoMeta` 示例（含 `ai-05` `publicPromptVisible: false`），新增 `getPublishedArtworks` 等 4 个动态选择器 |
| `MODIFY` | [`src/components/frame/ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx) | 增强铭牌元数据可选字段安全拼接，防止真实作品省略参数时出现 `undefined` |
| `MODIFY` | [`src/components/layout/GalleryHeader.tsx`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.tsx) | 将顶栏 `Wing I · AI Art` 与 `Wing II · Photography` 导航目标更新为 `#ai-art` 与 `#photography` |
| `MODIFY` | [`src/components/sections/EntranceHero.tsx`](file:///home/csy/projects/personal_website/src/components/sections/EntranceHero.tsx) | 接入动态 `totalPublishedCount` 替代硬编码 `12 Plates`，并将双展翼快捷入口直连 `ai-art` 与 `photography` |
| `MODIFY` | [`src/components/sections/AtriumHall.tsx`](file:///home/csy/projects/personal_website/src/components/sections/AtriumHall.tsx) | 使用 `formatArchiveNumber` 与动态画幅比例集合替换硬编码 `06 PLATES`，兼容 0 幅作品门户守卫 |
| `NEW` | [`src/components/sections/AiArtWing.tsx`](file:///home/csy/projects/personal_website/src/components/sections/AiArtWing.tsx), [`AiArtWing.module.css`](file:///home/csy/projects/personal_website/src/components/sections/AiArtWing.module.css) | 5.3 NovelAI 插画展区：12 列非对称沙龙矩阵、画幅比例筛选器（含 `ScrollTrigger.refresh()`）、环境色晕底座、参数摘要条与 0/1/N 幅自适应布局 |
| `NEW` | [`src/components/sections/PhotographyWing.tsx`](file:///home/csy/projects/personal_website/src/components/sections/PhotographyWing.tsx), [`PhotographyWing.module.css`](file:///home/csy/projects/personal_website/src/components/sections/PhotographyWing.module.css) | 5.4 摄影展区：桌面端 `ScrollTrigger` 纵向驱动横向长廊 + 手机端/减弱动态模式原生横向触摸滑动 `scroll-snap-type: x mandatory` 长廊 + `scrollsnapchange` / `IntersectionObserver` 实时索引同步 |
| `MODIFY` | [`src/App.tsx`](file:///home/csy/projects/personal_website/src/App.tsx), [`src/App.module.css`](file:///home/csy/projects/personal_website/src/App.module.css) | 串联 `EntranceHero` → `AtriumHall` → `AiArtWing` → `PhotographyWing`，接入动态馆藏选择器与四展区滚动高亮监听 |

### 4.3 自动化验证真实结果
- **TypeScript 类型检查 (`npx tsc -b`)**：通过（`0 errors`，零输出）。
- **ESLint 静态检查 (`npm run lint`)**：通过（`0 errors, 0 warnings`）。
- **生产构建 (`npm run build`)**：通过（耗时 `202ms`）：
  - `dist/index.html`：`1.12 kB` (`gzip: 0.60 kB`)
  - `dist/assets/index-Bfd7Lqfv.css`：`65.95 kB` (`gzip: 12.07 kB`)
  - `dist/assets/index-CpoAfYze.js`：`449.44 kB` (`gzip: 148.85 kB` — 列入第 5 节包体积优化跟踪项)
- **生产依赖安全审计 (`npm audit --omit=dev`)**：通过（`found 0 vulnerabilities`）。

---

## 5. 待解决问题与已知限制（Open Issues & Known Limitations）

1. **WSL2 浏览器截图与真实 CLS 实测限制（需用户或宿主浏览器配合）**：
   - **现状**：WSL2 命令行环境无浏览器二进制文件，无法自动生成 `1440×900` 与 `375×812` 截图或运行浏览器内 CLS 测量。代码层面所有 `ArtworkFrame` 均通过元数据 `width / height` 锁定内联 `aspect-ratio`，请用户通过 `http://localhost:5173` 预览并在需要时提供视口截图。
2. **首屏 JS 包体积待优化跟踪（`gzip: 148.85 kB` vs 目标 `< 95 KB`）**：
   - **现状**：当前单入口包 `dist/assets/index-CpoAfYze.js` 的 gzip 体积为 **`148.85 kB`**（未压缩 `449.44 kB`，包含 React 19、GSAP Core、`ScrollTrigger`、`Flip`、`ScrollToPlugin`、四大展厅组件与 `DesignSystemShowcase` 样板间）。
   - **解决路径**：在交付 E（Stage 1.5 性能调优）中通过 `React.lazy` 按需动态导入（拆分 `DesignSystemShowcase` 与 `ArtworkViewer`）及 Vite `manualChunks` 策略将首屏主包降至目标区间。
3. **开发依赖 `minimatch` 低危告警（零生产影响）**：
   - **现状**：全量 `npm audit` 存在开发期 ESLint 传递依赖 `minimatch` 告警；生产环境审计 `npm audit --omit=dev` 实测为 `0 vulnerabilities`。
4. **双面画框 3D 翻转（180° 背面档案卡）、全屏 FLIP 检视器与策展人空间尚未实现（严格遵守阶段边界）**：
   - **现状**：交付 C 已完成背面元数据结构预留（`aiMeta` / `photoMeta`）与双展翼画廊；**交付 D（Stage 1.4）** 将实现点击画框主体 3D `rotateY(180deg)` 翻转背面档案卡、点击角落专属放大按钮触发 `ArtworkViewer`（GSAP `Flip`）以及 `AboutSpace` 策展人空间与 `GalleryFooter`。

---

## 6. 最近 Git 提交记录与安全回滚说明（Recent Git Commits & Safe Rollback）

| Commit SHA | 提交时间 | Commit Message | 变更规模 | 阶段角色 |
| :--- | :--- | :--- | :--- | :--- |
| `0271745` | `2026-11-02 15:58:39 +0800` | `fix(batch-c): define missing CSS tokens, bind spatialLayout in AiArtWing, and refine PhotographyWing pin/a11y` | `4 files changed, 95 insertions(+), 20 deletions(-)` | **交付 C 审查定点修复（`P1-1`, `P1-2`, `P2-1`, `P2-2`）** |
| `446e008` | `2026-11-02 13:38:17 +0800` | `docs(progress): record Batch C stage delivery report and verification results` | `1 file changed, 73 insertions(+), 95 deletions(-)` | **交付 C 进度报告记录** |
| `3565d7c` | `2026-11-02 13:36:27 +0800` | `feat(batch-c): implement dynamic collection, AiArtWing salon, and PhotographyWing corridor` | `12 files changed, 2652 insertions(+), 123 deletions(-)` | **交付 C 功能主提交** |
| `bac925f` | `2026-11-02 13:19:08 +0800` | `docs(progress): record batch-a-approved and batch-b-approved tags and GitHub sync status` | `1 file changed, 13 insertions(+), 13 deletions(-)` | **历史稳定版本 Tag 与远程同步台账记录** |
| `7270b25` | `2026-11-02 09:06:43 +0800` | `docs(plan): supplement Git tag backup protocol, dynamic artworks, mobile photo snap corridor, and dual-sided frame flip` | `3 files changed, 325 insertions(+), 96 deletions(-)` | **2026-11-02 正式需求补充与文档同步** |
| `c579364` | `2026-11-01 21:58:02 +0800` | `fix(batch-b): prevent abort listener leak on rapid navigation and sync progress docs` | `2 files changed, 29 insertions(+), 8 deletions(-)` | **交付 B 审查收口微调（`batch-b-approved` 终态）** |
| `c75413f` | `2026-11-01 21:47:02 +0800` | `docs(rules): require step-by-step manual verification guide after every stage delivery` | `2 files changed, 4 insertions(+), 2 deletions(-)` | **协作规范补充：强制附带人工验收指南** |
| `83f18ad` | `2026-11-01 21:43:11 +0800` | `fix(batch-b): resolve Active mode scroll navigation autoKill conflict and transform offset` | `3 files changed, 133 insertions(+), 34 deletions(-)` | **交付 B 导航滚动冲突定点修复** |
| `9ed75a6` | `2026-11-01 21:27:49 +0800` | `feat(batch-b): implement Entrance hero ritual, layered pointer parallax, and Atrium spatial hall` | `14 files changed, 2470 insertions(+), 128 deletions(-)` | **交付 B 功能主提交** |
| `3b0bc30` | `2026-11-01 21:15:29 +0800` | `style(batch-a): tune ArtworkFrame hover 3D tilt to ±4.8deg per user feedback` | `5 files changed, 36 insertions(+), 36 deletions(-)` | **交付 A 画框 `±4.8°` 倾角微调提交（`batch-a-approved` 终态）** |

- **安全回滚说明（避免使用破坏性的 `git reset --hard`）**：
  1. **前置检查**：执行任何回滚前，先运行 `git status` 确认工作区无未保存更改（如有未提交修改，先执行 `git stash push -u -m "wip-backup"`）。
  2. **方式一：基于交付 B 验收稳定标签（`batch-b-approved` / `c579364`）切出独立恢复分支（推荐，完整退回交付 B 终态）**：
     ```bash
     git switch -c rollback/batch-c batch-b-approved
     ```
  3. **方式二：在当前分支反向撤销交付 C 全部功能/修复提交（保留协作文档提交历史）**：
     ```bash
     git revert --no-edit 0271745 3565d7c
     ```

---

## 7. 下一步计划（Next Steps）

1. **用户手动视觉与交互验收 + Claude Opus Reviewer (`between-frames-reviewer`) 独立审查**：
   - 请用户按照随附的 **《人工亲自验收与功能检测指南》** 在浏览器（`http://localhost:5173`）体验 **Wing I · AI Art 12 列非对称沙龙** 与 **Wing II · Photography 水平典藏长廊（桌面端纵向滚动驱动横向平移 + 手机端横向触摸滑动居中吸附）**。
   - 如需触发独立审查，可调用 `between-frames-reviewer` 对交付 C 进行全面代码与设计规范审计。
2. **验收通过后的版本打标与 GitHub 备份（需待用户明确批准）**：
   - 待交付 C 审查与用户验收全部通过后，在用户明确授权下创建 `batch-c-approved` 标签并推送至 `origin` (`https://github.com/csycsycsy18/between-frames`)。
3. **等待用户明确批准解锁交付 D（Batch D — Stage 1.4 · 功能闭环关卡）**：
   - 在用户正式批准进入 **交付 D** 前，严格停留在当前阶段，绝不提前编写交付 D 代码。

---

## 8. 以后每阶段交付的强制进度文档维护要求（Per-Stage Handoff Checklist）

从交付 A 起，**每一个交付批次（Batch A – Batch F）以及每一次审查修复完成后**，开发 Agent 必须在提交给用户和 Reviewer 之前完成以下动作：
1. [x] 更新本文件 **第 1 节（当前开发阶段与门禁状态）**、**第 2.1 节（六阶段全局开发进度矩阵）** 与 **第 2.2 节（每批次稳定版本 Git Tag 与 GitHub 私有仓库备份台账）**。
2. [x] 在 **第 3 节（已完成任务清单）** 勾选并补充本批次实际完成的任务项与关键文件链接。
3. [x] 在 **第 4 节（当前批次阶段交付报告）** 写入最新批次的完整交付报告（含真实文件变更表、`tsc` / `lint` / `build` / `audit` 实测数据、本地预览与验收路径）。
4. [x] 在 **第 5 节（待解决问题与已知限制）** 如实更新已关闭的问题、范围/数量偏差、性能待跟踪指标或 Claude Opus Reviewer 指出的待修复项。
5. [x] 在 **第 6 节（最近 Git 提交记录与安全回滚说明）** 记录最新 Commit SHA、Commit Message 与非破坏性安全回滚方式（`git revert` 或分支恢复）。
6. [x] 在 **第 7 节（下一步计划）** 明确下一阶段目标，并在回复用户的报告中附带分步式 **《人工亲自验收与功能检测指南》**，保持阶段门禁为 `LOCKED` 直至用户明确批准。
