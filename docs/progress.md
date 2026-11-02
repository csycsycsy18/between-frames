# Between Frames — 项目进度与多 Agent 交接主控台 (`docs/progress.md`)

> **文档职责**：本文件是 **Gemini 开发 Agent** 与 **Claude Opus 审查 Agent (`between-frames-reviewer`)** 协同工作的实时进度与交付证据中心。每次完成一个交付批次（或完成审查修复）必须同步更新本文件；审查 Agent 每次审查前必须读取 [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md) 与本文件，对 [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md) 优先读取当前阶段相关章节（必要时才读全文），无需依赖任何聊天上下文记忆。

---

## 1. 当前开发阶段与门禁状态（Current Stage & Gate Status）

| 维度 | 当前状态 |
| :--- | :--- |
| **当前所处批次** | **交付 B（Batch B：沉浸式首页与中央展厅 / Stage 1.2 · 强制视觉关卡 1）+ 正式需求补充与文档同步** |
| **开发状态** | **已完成交付 B 编码、审查收口微调（`c579364`）及 Batch C/D 正式需求补充文档同步** |
| **审查状态 (`between-frames-reviewer`)** | **交付 B 审查收口微调已完成** |
| **用户验收状态** | **交付 A 已验收通过（`3b0bc30`，Tag: `batch-a-approved`）；交付 B 已验收通过（`c579364`，Tag: `batch-b-approved`），待用户明确批准启动交付 C** |
| **GitHub 私有仓库备份状态** | **已连接 `origin` (`https://github.com/csycsycsy18/between-frames`)，`master` 分支以及稳定版本标签 `batch-a-approved` (`3b0bc30`)、`batch-b-approved` (`c579364`) 均已同步推送至远程** |
| **阶段门禁（Stage Gate）** | 🔒 **LOCKED — 未获用户明确批准前，严禁提前进入交付 C（Batch C）或交付 D（Batch D）** |
| **最近更新日期** | `2026-11-02` |

---

## 2. 六阶段全局开发进度矩阵与版本保护台账（Batch A – Batch F）

### 2.1 六阶段全局开发进度矩阵

| 批次 | 对应阶段 | 核心范围 | 状态 | 对应 Git Commit | 审查结论 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **基线** | Pre-Stage 1.0 | 初始 Vite + React 19 + TS 5.9 模板与技能库归档 | ✅ 已完成 | `37cd7b8` | N/A |
| **交付 A** | Stage 1.0 + 1.1 | 工程基础、标准设计令牌、字体排版、空间光影背景、顶栏、珍珠白立体画框 `ArtworkFrame`、12 幅占位作品与视觉设计系统样板页 | ✅ **已完成（用户验收通过 · `batch-a-approved`）** | `8b53880`, `3161d61`, `3b0bc30` | 已通过 |
| **交付 B** | Stage 1.2 | 沉浸式首页 `EntranceHero`（入场仪式+跳过机制）、鼠标多层视差 `usePointerParallax` 与中央展厅 `AtriumHall`（强制视觉关卡 1） | ✅ **已完成（用户验收通过 · `batch-b-approved`）** | `9ed75a6`, `83f18ad`, `c579364` | 已通过 |
| **交付 C** | Stage 1.3 | **动态作品集合（增删/隐藏 `published`/排序 `order`）+ 背面元数据预留（`aiMeta`/`photoMeta`）**、`AiArtWing`（12 列非对称沙龙画廊）与 `PhotographyWing`（桌面端 `ScrollTrigger` 横向长廊 + **手机端横向触摸滑动 `scroll-snap-type: x mandatory` 摄影长廊**；纵向吸附备选）（强制视觉关卡 2） | ⏳ 未开始（门禁锁定） | — | — |
| **交付 D** | Stage 1.4 | **双面画框 3D 翻转（点击画框主体 `rotateY(180deg)` 查看背面档案卡）+ 专属放大按钮触发 `ArtworkViewer`（GSAP `Flip` 原位无缝放大/缩回检视器）** + `AboutSpace` 策展人空间与 `GalleryFooter` | ⏳ 未开始（门禁锁定） | — | — |
| **交付 E** | Stage 1.5 | 全站多视口响应式校准、无障碍焦点环与 `prefers-reduced-motion` 全面核验、性能实测与 `README.md` | ⏳ 未开始（门禁锁定） | — | — |
| **交付 F** | Stage 1.6 | Azure Ubuntu 24.04 Nginx 80 端口静态原子化发布、回滚脚本与 `sing-box` 443 严格隔离验证 | ⏳ 未开始（门禁锁定） | — | — |

### 2.2 每批次稳定版本 Git Tag 与 GitHub 私有仓库备份台账（Version Protection & GitHub Backup Ledger）

- **本地仓库路径**：`/home/csy/projects/personal_website`
- **GitHub 私有仓库（`origin`）**：`https://github.com/csycsycsy18/between-frames`（分支：`master` → `origin/master`）
- **版本打标与推送铁律**：
  1. 每个 Batch 仅在完成开发、审查修复及**用户最终验收批准**后创建稳定版本 Tag（`batch-x-approved`），严格指向最终验收通过的 Commit SHA，绝不指向未经批准的中间提交。
  2. 历史批次（Batch A、Batch B）补建 Tag 前必须先与用户核对最终验收提交并获得明确确认，绝不擅自自动打标。
  3. 仅在用户授权下将当前分支与对应 Tag 推送至 GitHub 私有仓库；严禁创建公开仓库、上传私人原图/API Key/敏感信息或执行 `git push --force`、`git reset --hard`。正式作品原图与摄影 RAW 文件需单独冷备份。

| 批次 | 最终验收 Commit SHA | 稳定版本 Git Tag | GitHub 同步状态 (`origin`) | 用户批准情况 | 可恢复版本信息（非破坏性回滚命令） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **基线 (Baseline)** | `37cd7b8` | — | ✅ 已同步至 `origin/master` | ✅ 已确认 | `git switch -c rollback/baseline 37cd7b8` |
| **交付 A (Batch A)** | `3b0bc30` | `batch-a-approved` *(✅ 已创建，指向 `3b0bc30`)* | ✅ Commit 与 `batch-a-approved` Tag 均已推送至 `origin` | ✅ 用户已验收通过并授权补建 Tag | `git switch -c rollback/batch-a batch-a-approved` |
| **交付 B (Batch B)** | `c579364` | `batch-b-approved` *(✅ 已创建，指向 `c579364`)* | ✅ Commit 与 `batch-b-approved` Tag 均已推送至 `origin` | ✅ 用户已验收通过并授权补建 Tag | `git switch -c rollback/batch-b batch-b-approved`（退回交付 A：`git switch -c rollback/to-batch-a batch-a-approved`） |
| **交付 C (Batch C)** | — *(待开发)* | `batch-c-approved` *(未创建)* | ⏳ 未开始 | ⏳ 待开发与验收 | — |
| **交付 D (Batch D)** | — *(待开发)* | `batch-d-approved` *(未创建)* | ⏳ 未开始 | ⏳ 待开发与验收 | — |
| **交付 E (Batch E)** | — *(待开发)* | `batch-e-approved` *(未创建)* | ⏳ 未开始 | ⏳ 待开发与验收 | — |
| **交付 F (Batch F)** | — *(待开发)* | `batch-f-approved` *(未创建)* | ⏳ 未开始 | ⏳ 待开发与验收 | — |

---

## 3. 已完成任务清单（Completed Tasks）

### 3.1 工程基线与协作机制（Pre-Stage & Stage 1.0）
- [x] **Git 仓库初始化与基线提交**：建立初始基线提交 `37cd7b8`，确保任意批次可精确回滚。
- [x] **核心动画依赖安装与插件注册**：安装 `gsap@3.15.0` 与 `@gsap/react@2.1.2`，在 [`src/main.tsx`](file:///home/csy/projects/personal_website/src/main.tsx) 顶层一次性注册 `useGSAP`、`ScrollTrigger`、`Flip`、`ScrollToPlugin`。
- [x] **多 Agent 协作与共享规则建立**：建立 [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md)、[`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md) 与本文件 [`docs/progress.md`](file:///home/csy/projects/personal_website/docs/progress.md)。

### 3.2 交付 A：视觉设计系统、数据契约、核心画框与审查微调（Stage 1.1 — 已验收完成）
- [x] **标准设计令牌与字体排版（[`index.html`](file:///home/csy/projects/personal_website/index.html)、[`src/styles/tokens.css`](file:///home/csy/projects/personal_website/src/styles/tokens.css)、[`src/styles/animations.css`](file:///home/csy/projects/personal_website/src/styles/animations.css)、[`src/index.css`](file:///home/csy/projects/personal_website/src/index.css)）**：落地 `AGENTS.md` 3.2 节全部标准色彩、间距、字阶与高对比 `:focus-visible`（`--accent-active-ink`）。
- [x] **完整 12 幅结构化占位作品库（[`src/types/gallery.ts`](file:///home/csy/projects/personal_website/src/types/gallery.ts)、[`src/data/artworks.ts`](file:///home/csy/projects/personal_website/src/data/artworks.ts)、`public/artworks/placeholders/*.svg`）**：提供 6 幅 AI Art + 6 幅 Photography 多宽高比占位作品（全部显式标记 `isPlaceholder: true`）。
- [x] **三层珍珠白画框与动效持久化（[`src/components/frame/ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx)、[`src/hooks/useReducedMotion.ts`](file:///home/csy/projects/personal_website/src/hooks/useReducedMotion.ts)、[`DesignSystemShowcase.tsx`](file:///home/csy/projects/personal_website/src/components/atelier/DesignSystemShowcase.tsx)）**：完成 `localStorage` (`bf-motion`) 持久化、桌面端 `gsap.matchMedia()` 倾角守卫、`pointerenter` 尺寸缓存与用户验收确认的 `±4.8°` 3D 悬停倾角。

### 3.3 交付 B：沉浸式首页、多层鼠标视差与中央展厅（Stage 1.2 · 强制视觉关卡 1）
- [x] **桌面端多层阻尼鼠标视差 Hook（[`src/hooks/usePointerParallax.ts`](file:///home/csy/projects/personal_website/src/hooks/usePointerParallax.ts)）**：
  - 使用 `gsap.matchMedia()` 严格限定在 `'(min-width: 1024px) and (prefers-reduced-motion: no-preference)'` 且 `isReducedMotion === false` 时启用。
  - 使用 `gsap.quickTo()`（`duration: 0.65, ease: 'power3.out'`）驱动三层空间位移：
    - 远景雾蓝天光层（`[data-parallax-layer="distant"]`）：`±8px`
    - 中景建筑透视拱线层（`[data-parallax-layer="mid-arch"]`）：`±16px`
    - 首屏主画框层（`heroFrameLayerRef`）：`±12px` 位移 + `±2.5deg` 3D 旋转
    - **所有文字排版层保持绝对稳定 (`0px`)**，不参与鼠标视差。
  - 当鼠标移出窗口（`pointerleave` / `blur`）或向下滚动离开首屏（`scrollY > innerHeight * 0.85`）时，平滑插值归零 `(0, 0)`。
- [x] **5.1 沉浸式首页与晨雾入场仪式（[`src/components/sections/EntranceHero.tsx`](file:///home/csy/projects/personal_website/src/components/sections/EntranceHero.tsx)、[`EntranceHero.module.css`](file:///home/csy/projects/personal_website/src/components/sections/EntranceHero.module.css)）**：
  - 实现 12 列非对称艺术馆入口构图：左侧为策展导言、错位衬线主标题 `Between Frames`、诗意副标题、`Enter Gallery` 主按钮、双展翼快捷入口与馆藏铭牌账本；右侧为悬浮焦点代表作画框（`ai-01` `Sanctuary of Morning Glass`，`priority={true}`）。
  - 实现 **6.1 首屏入场动画（Morning Reveal）**：等待首屏主图解码完成（或 `600ms` 超时兜底）后触发 `1.35s power3.out` 时间轴（`0.0s` 晨雾光晕渐显 → `0.15s` 主画框 `scale(0.96 → 1)` + 桌面端 `blur(8px → 0px)` → `0.35s` 标题与行动按钮错位浮现），移动端（`< 1024px`）自动取消 `blur()` 滤镜动画避免 GPU 掉帧。
  - **跳过机制与无障碍降级**：动画期间发生任何滚动（`wheel`/`touchmove`/`scroll`）、点击（`pointerdown`）或按键（`keydown`），立即执行 `tl.progress(1)` 跳过入场等待并清理 `filter` 与 `will-change`；`isReducedMotion` 开启时 `duration: 0` 直接呈现最终清晰状态。
- [x] **5.2 中央展厅与滚动空间推进（[`src/components/sections/AtriumHall.tsx`](file:///home/csy/projects/personal_website/src/components/sections/AtriumHall.tsx)、[`AtriumHall.module.css`](file:///home/csy/projects/personal_website/src/components/sections/AtriumHall.module.css)）**：
  - 实现 **6.4 滚动空间推进（Spatial Z-Scrub）**：桌面端通过 `ScrollTrigger (scrub: 0.8)` 在首屏向中央展厅滚动时，让首屏文案向上柔和退隐、背景建筑拱廊向外延展放大（`scale: 1 → 1.08`），同时中央展厅 3D 拱廊与左右双展翼门户从景深处渐次浮现（逆向滚动完全可逆）；移动端缩短行程并移除多层缩放；`isReducedMotion` 开启时保持自然文档流。
  - 构建左右双展翼立体门户卡片：
    - **Left Portal (`Wing I · AI Art · NovelAI`)**：陈列 `ai-02`（`Botanical Refraction No. 4`，`4:5` 竖幅）、银蓝顶部装饰线、6 幅 AI 插画馆藏目录索引与 `Enter AI Art Wing` 门户按钮。
    - **Right Portal (`Wing II · Photography`)**：陈列 `photo-01`（`First Light Over Silent Water`，`16:9` 宽画幅）、淡金顶部装饰线、6 幅摄影馆藏目录索引与 `Enter Photography Wing` 门户按钮。
- [x] **环境层省电暂停与主空间流整合（[`AmbientArchitecture.tsx`](file:///home/csy/projects/personal_website/src/components/layout/AmbientArchitecture.tsx)、[`GalleryHeader.tsx`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.tsx)、[`src/App.tsx`](file:///home/csy/projects/personal_website/src/App.tsx)）**：
  - 在 `AmbientArchitecture` 中补充独立的滚动推进层（`data-ambient-scroll-vault`）与鼠标视差层（`data-parallax-layer="distant" | "mid-arch"`），并监听 `visibilitychange` 在标签页后台隐藏时自动暂停环境漂移动画（6.7 规范）。
  - 在 `GalleryHeader` 与 `App` 中默认呈现 **Batch B 空间展厅主流程（Entrance + Atrium）**，采用 GSAP `ScrollToPlugin` 实现平滑巡航定位，并在顶栏提供 `Design Atelier` 按钮可随时一键切换回交付 A 视觉系统样板间。
  - **修复 `Motion: Active` 模式下滚动导航冲突与连续点击监听器清理**：移除 `src/index.css` 中 `html { scroll-behavior: smooth }`（改为 `auto`），消除原生 CSS 平滑滚动延迟触发 `ScrollToPlugin` `autoKillThreshold (7px)` 误杀补间的冲突；改用不受 `ScrollTrigger` 临时 `transform`（`scale` / `translateY`）影响的 `offsetTop` 链计算精确文档坐标，预留 Sticky Header 高度偏移；通过 `abortCleanupRef` 确保在 `0.85s` 滚动途中连续快速点击导航按钮、切换样板间或组件卸载时立即移除上一次绑定的 `wheel` / `touchmove` 监听器，零监听器泄漏。

### 3.4 2026-11-02 正式需求补充与文档同步（仅更新计划与协作文档，零业务代码修改）
- [x] **每阶段稳定版本 Git Tag 与 GitHub 私有仓库备份规范**：在 [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md)、[`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md)（第 13.5 节）与本文件（第 2.2 节）中建立 `batch-a-approved` 至 `batch-f-approved` 打标规范、历史 Tag 用户确认补建原则、`origin` (`https://github.com/csycsycsy18/between-frames`) 授权推送流程与原片冷备份安全红线。
- [x] **Batch C 动态作品集合规范（增删改查 / 隐藏 / 排序）**：确立 `published?: boolean`、`order?: number`、稳定唯一 `id` 与 `getPublishedArtworks()` 动态选择器规范，破除 12 幅硬编码限制，兼容 `0`、`1`、少量与 `20+` 幅作品规模。
- [x] **Batch C 摄影展区手机端横向滑动摄影长廊规范**：将 Photography 展区移动端（`< 1024px`）主方案更新为**横向触摸滑动摄影长廊（原生横向滚动 + `scroll-snap-type: x mandatory` 单张居中吸附 + `touch-action: pan-x pan-y`）**，保留纵向分段吸附作为设计回退预案。
- [x] **Batch C 作品背面元数据结构预留**：扩展 `AiArtworkMeta`（Prompt / Negative Prompt / Seed / Steps / Sampler / Model / CFG / `publicPromptVisible` 选择性公开）与 `PhotoArtworkMeta`（拍摄时间 / 公开地点 / 背后故事 / 机身镜头焦段光圈快门 ISO），确立全部非核心字段可选、严禁伪造真实作品数据及严禁暴露精确 GPS/私人备注红线。
- [x] **Batch D 双面画框 3D 翻转（`Artwork Frame Flip`）与全屏检视器（GSAP `Flip`）防冲突规范**：明确点击画框主体触发原位 `rotateY(180deg)` 背面档案卡翻转、点击角落专属放大按钮触发 GSAP `Flip` 全屏 `ArtworkViewer`，并制定事件冒泡隔离、正交状态、`inert` 焦点管理、翻转态暂停 `±4.8°` 悬停倾角及外层非旋转几何锚点采样的 5 维防冲突架构（见 [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md) 第 5.1 节）。

---

## 4. 当前批次阶段交付报告（【交付 B 完成报告】沉浸式首页与中央展厅）

### 4.1 仓库状态与前置核实
- **工作目录**：`/home/csy/projects/personal_website`
- **前置交付 A 验收完成 Commit**：`3b0bc30` (`style(batch-a): tune ArtworkFrame hover 3D tilt to ±4.8deg per user feedback`)
- **交付 B 功能主 Commit**：`9ed75a6` (`feat(batch-b): implement Entrance hero ritual, layered pointer parallax, and Atrium spatial hall`)
- **交付 B 导航滚动修复 Commit**：`83f18ad` (`fix(batch-b): resolve Active mode scroll navigation autoKill conflict and transform offset`)
- **交付 B 审查收口微调 Commit**：`c579364` (`fix(batch-b): prevent abort listener leak on rapid navigation and sync progress docs`)
- **实际安装依赖版本**：
  - 生产依赖：`react@19.3.1`、`react-dom@19.3.1`、`gsap@3.15.0`、`@gsap/react@2.1.2`
  - 开发依赖：`vite@8.3.5`、`typescript@5.9.3`、`eslint@10.14.0`、`typescript-eslint@8.72.1`

### 4.2 交付 B 实际修改 / 新增文件清单
| 操作 | 文件路径 | 核心职责与变更说明 |
| :--- | :--- | :--- |
| `MODIFY` | [`src/styles/tokens.css`](file:///home/csy/projects/personal_website/src/styles/tokens.css) | 补充 `--space-2xs` 至 `--space-3xl` 间距阶梯、`--duration-fast/base` 与边框别名令牌 |
| `MODIFY` | [`src/components/layout/AmbientArchitecture.tsx`](file:///home/csy/projects/personal_website/src/components/layout/AmbientArchitecture.tsx), [`AmbientArchitecture.module.css`](file:///home/csy/projects/personal_website/src/components/layout/AmbientArchitecture.module.css) | 增加 `data-parallax-layer`（远景/中景视差层）、`data-ambient-scroll-vault`（滚动推进层）及标签页不可见时自动暂停漂移动画 |
| `NEW` | [`src/hooks/usePointerParallax.ts`](file:///home/csy/projects/personal_website/src/hooks/usePointerParallax.ts) | 桌面端 `gsap.quickTo` 多层阻尼鼠标视差 Hook（远景 `±8px`、建筑 `±16px`、主画框 `±12px + ±2.5deg`，文字层 `0px`） |
| `NEW` | [`src/components/sections/EntranceHero.tsx`](file:///home/csy/projects/personal_website/src/components/sections/EntranceHero.tsx), [`EntranceHero.module.css`](file:///home/csy/projects/personal_website/src/components/sections/EntranceHero.module.css) | 5.1 沉浸式首页：1.35s 晨雾揭幕入场时间轴、任意滚动/点击立即跳过、代表作画框、行动按钮与底部 `Scroll to Explore` |
| `NEW` | [`src/components/sections/AtriumHall.tsx`](file:///home/csy/projects/personal_website/src/components/sections/AtriumHall.tsx), [`AtriumHall.module.css`](file:///home/csy/projects/personal_website/src/components/sections/AtriumHall.module.css) | 5.2 中央展厅：`ScrollTrigger (scrub: 0.8)` 空间推进、CSS 3D 拱廊透视、AI Art 与 Photography 双展翼立体门户画框与馆藏名录 |
| `MODIFY` | [`src/components/layout/GalleryHeader.tsx`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.tsx), [`GalleryHeader.module.css`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.module.css) | 支持主展厅空间导航（`Entrance` / `Atrium Hall` / `Wing I` / `Wing II`）与 `Design Atelier` 样板间一键切换 |
| `MODIFY` | [`src/data/artworks.ts`](file:///home/csy/projects/personal_website/src/data/artworks.ts) | 将 `ai-02` 设为 `featuredInAtrium: true`，使 Entrance（`ai-01`）与 Atrium 双门户（`ai-02`、`photo-01`）呈现 3 幅不同代表作 |
| `NEW` | [`src/App.module.css`](file:///home/csy/projects/personal_website/src/App.module.css) | 主空间流容器、展翼过渡预告卡与画框选中浮动状态条样式 |
| `MODIFY` | [`src/App.tsx`](file:///home/csy/projects/personal_website/src/App.tsx) | 串联 `EntranceHero`、`AtriumHall`、`ScrollToPlugin` 平滑巡航、滚动高亮监听与 `DesignSystemShowcase` 切换 |

### 4.3 本批交付成果与浏览器可视化验收步骤
- **本地预览地址**：`http://localhost:5173`（已验证返回 `HTTP/1.1 200 OK`）
- **人工视觉验收路径（强制视觉关卡 1）**：
  1. **首屏入场动画与跳过机制**：刷新页面观察 1.35s 晨雾揭幕动画（背景柔光 → 主画框去模糊浮现 → 标题与按钮错位浮现）；再次刷新并在动画途中滚动滚轮或点击任意位置，验证动画立即跳过且直接可交互。
  2. **桌面端鼠标多层视差（`>= 1024px`）**：在首屏移动鼠标，确认远景晨光、中景建筑拱线与右侧主画框产生层次分明的柔和阻尼位移，且**左侧所有文字标题保持绝对静止（`0px` 位移）**。
  3. **向下滚动步入 Atrium 中央展厅**：点击 `Enter Gallery` 或向下滚动，确认背景建筑拱廊轻微延展（`1 → 1.08`），中央展厅的 **Wing I · AI Art** 与 **Wing II · Photography** 双门户画框从远景自然推进浮现，向上滚回可逆。
  4. **顶栏导航与样板间切换**：测试顶栏 `Entrance`、`Atrium Hall`、`Wing I`、`Wing II` 平滑滚动定位，点击 `Design Atelier` 可随时切换查看 Batch A 视觉样板间，点击 `Motion: Reduced` 可关闭视差与 scrub 位移。
  5. **视口截图说明**：由于 WSL2 终端内未安装无头浏览器二进制程序，如需交由 Claude Opus Reviewer 审查视觉呈现，请用户在浏览器中截取 `1440×900`（桌面端）与 `375×812`（移动端）截图。

### 4.4 自动化验证真实结果
- **TypeScript 类型检查 (`npx tsc -b`)**：通过（`0 errors`，零输出）。
- **ESLint 静态检查 (`npm run lint`)**：通过（`0 errors, 0 warnings`）。
- **生产构建 (`npm run build`)**：通过（耗时 `217ms`）：
  - `dist/index.html`：`1.12 kB` (`gzip: 0.60 kB`)
  - `dist/assets/index-Dc49uXja.css`：`41.16 kB` (`gzip: 8.57 kB`)
  - `dist/assets/index-B-PKXgTB.js`：`423.41 kB` (`gzip: 141.22 kB` — 列入第 5 节包体积优化跟踪项)
- **生产依赖安全审计 (`npm audit --omit=dev`)**：通过（`found 0 vulnerabilities`）。

---

## 5. 待解决问题与已知限制（Open Issues & Known Limitations）

1. **WSL2 浏览器截图与真实 CLS 实测限制（需用户或宿主浏览器配合）**：
   - **现状**：WSL2 命令行环境无浏览器二进制文件，无法自动生成 `1440×900` 与 `375×812` 截图或运行浏览器内 CLS 测量。代码层面所有 `ArtworkFrame` 均通过元数据 `width / height` 锁定内联 `aspect-ratio`，请用户通过 `http://localhost:5173` 预览并在需要时提供视口截图。
2. **首屏 JS 包体积待优化跟踪（`gzip: 141.22 kB` vs 目标 `< 95 KB`）**：
   - **现状**：当前单入口包 `dist/assets/index-B-PKXgTB.js` 的 gzip 体积为 **`141.22 kB`**（未压缩 `423.41 kB`，包含 React 19、GSAP Core、`ScrollTrigger`、`Flip`、`ScrollToPlugin`、主展厅组件与 `DesignSystemShowcase` 样板间）。
   - **解决路径**：在后续批次及交付 E（Stage 1.5 性能调优）中通过 `React.lazy` 按需动态导入（拆分 `DesignSystemShowcase` 与 `ArtworkViewer`）及 Vite `manualChunks` 策略将首屏主包降至目标区间。
3. **开发依赖 `minimatch` 低危告警（零生产影响）**：
   - **现状**：全量 `npm audit` 存在开发期 ESLint 传递依赖 `minimatch` 告警；生产环境审计 `npm audit --omit=dev` 实测为 `0 vulnerabilities`。
4. **后续双展区画廊、双面画框翻转与全屏检视器尚未实现（严格遵守阶段边界）**：
   - **现状**：交付 B 严格限定于沉浸式首页 `EntranceHero`、多层鼠标视差 `usePointerParallax` 与中央展厅 `AtriumHall`；**交付 C** 将实现动态作品集合（增删/隐藏/排序）、背面元数据预留、`AiArtWing` 与 `PhotographyWing`（桌面横向长廊 + 手机端横向触摸滑动吸附长廊）；**交付 D** 将实现点击画框主体 3D 180° 翻转背面档案卡、点击专属放大按钮触发 `ArtworkViewer`（GSAP `Flip`）及 `AboutSpace`。

---

## 6. 最近 Git 提交记录与安全回滚说明（Recent Git Commits & Safe Rollback）

| Commit SHA | 提交时间 | Commit Message | 变更规模 | 阶段角色 |
| :--- | :--- | :--- | :--- | :--- |
| `7270b25` | `2026-11-02 09:06:41 +0800` | `docs(plan): supplement Git tag backup protocol, dynamic artworks, mobile photo snap corridor, and dual-sided frame flip` | `3 files changed, 325 insertions(+), 96 deletions(-)` | **2026-11-02 正式需求补充与文档同步** |
| `c579364` | `2026-11-01 21:58:02 +0800` | `fix(batch-b): prevent abort listener leak on rapid navigation and sync progress docs` | `2 files changed, 29 insertions(+), 8 deletions(-)` | **交付 B 审查收口微调（`batch-b-approved` 终态）** |
| `c75413f` | `2026-11-01 21:47:02 +0800` | `docs(rules): require step-by-step manual verification guide after every stage delivery` | `2 files changed, 4 insertions(+), 2 deletions(-)` | **协作规范补充：强制附带人工验收指南** |
| `83f18ad` | `2026-11-01 21:43:11 +0800` | `fix(batch-b): resolve Active mode scroll navigation autoKill conflict and transform offset` | `3 files changed, 133 insertions(+), 34 deletions(-)` | **交付 B 导航滚动冲突定点修复** |
| `9ed75a6` | `2026-11-01 21:27:49 +0800` | `feat(batch-b): implement Entrance hero ritual, layered pointer parallax, and Atrium spatial hall` | `14 files changed, 2470 insertions(+), 128 deletions(-)` | **交付 B 功能主提交** |
| `3b0bc30` | `2026-11-01 21:15:29 +0800` | `style(batch-a): tune ArtworkFrame hover 3D tilt to ±4.8deg per user feedback` | `5 files changed, 36 insertions(+), 36 deletions(-)` | **交付 A 画框 `±4.8°` 倾角微调提交（`batch-a-approved` 终态）** |
| `3161d61` | `2026-11-01 20:55:56 +0800` | `fix(batch-a): resolve review findings for tokens, motion persistence, frame tilt, and 12 placeholders` | `26 files changed, 754 insertions(+), 322 deletions(-)` | **交付 A 审查定点修复原子提交** |
| `676faa0` | `2026-11-01 20:31:11 +0800` | `docs(progress): sync CLS wording, 6-vs-12 placeholder deviation, safe rollback, and bundle tracking` | `2 files changed, 40 insertions(+), 29 deletions(-)` | **进度文档事实同步提交** |
| `5043f60` | `2026-11-01 20:24:55 +0800` | `docs(rules): refine AGENTS.md review context, a11y contrast, CLS target, and release rules` | `4 files changed, 35 insertions(+), 31 deletions(-)` | **规则与约束微调提交** |
| `d12c15e` | `2026-11-01 20:05:43 +0800` | `docs(handoff): establish AGENTS.md, docs/progress.md, and multi-agent collaboration protocol` | `4 files changed, 1203 insertions(+)` | **协作与交接文档基线** |
| `8b53880` | `2026-11-01 19:40:06 +0800` | `feat(batch-a): establish design tokens, pearl frame component, and visual system showcase` | `28 files changed, 2844 insertions(+), 394 deletions(-)` | **交付 A 功能主提交** |
| `37cd7b8` | `2026-11-01 19:31:34 +0800` | `chore: initial Vite + React + TypeScript project baseline` | `31 files changed, 5450 insertions(+)` | **初始工程基线** |

- **安全回滚说明（避免使用破坏性的 `git reset --hard`）**：
  1. **前置检查**：执行任何回滚前，先运行 `git status` 确认工作区无未保存更改（如有未提交修改，先执行 `git stash push -u -m "wip-backup"`）。
  2. **方式一：基于交付 A 验收基线（`3b0bc30`）切出独立恢复分支（推荐，完整退回交付 A 终态）**：
     ```bash
     git switch -c rollback/batch-b 3b0bc30
     ```
  3. **方式二：在当前分支反向撤销交付 B 全部功能/修复提交（保留协作文档提交历史）**：
     ```bash
     git revert --no-edit c579364 83f18ad 9ed75a6
     ```

---

## 7. 下一步计划（Next Steps）

1. **确认本轮正式需求补充文档与历史版本 Tag 补建（可选）**：
   - 请用户审阅本轮更新的 [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md)、[`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md) 与 [`docs/progress.md`](file:///home/csy/projects/personal_website/docs/progress.md)。
   - 如需为已验收阶段补建稳定版本 Git Tag 并推送到 GitHub 私有仓库（`origin`），请用户明确确认：
     - `batch-a-approved` → 指向 `3b0bc30`
     - `batch-b-approved` → 指向 `c579364`
2. **等待用户明确批准解锁交付 C（Batch C — Stage 1.3 · 强制视觉关卡 2）**：
   - 在用户正式批准进入 **交付 C** 后，按最新计划实施：
     1. 扩展 [`src/types/gallery.ts`](file:///home/csy/projects/personal_website/src/types/gallery.ts) 与 [`src/data/artworks.ts`](file:///home/csy/projects/personal_website/src/data/artworks.ts)：支持动态集合管理（`published`、`order`、稳定唯一 `id`、`getPublishedArtworks` 选择器）及预留作品背面元数据结构（`AiArtworkMeta` 与 `PhotoArtworkMeta`）。
     2. 实现 `AiArtWing`（12 列非对称沙龙网格，支持动态数量 0 / 1 / 少量 / 20+ 幅自适应排布，绝不硬编码 12）。
     3. 实现 `PhotographyWing`（桌面端 `ScrollTrigger` 动态宽度横向平滑长廊 + **手机端原生横向触摸滑动 `scroll-snap-type: x mandatory` 摄影长廊**）。

---

## 8. 以后每阶段交付的强制进度文档维护要求（Per-Stage Handoff Checklist）

从交付 A 起，**每一个交付批次（Batch A – Batch F）以及每一次审查修复完成后**，开发 Agent 必须在提交给用户和 Reviewer 之前完成以下动作：
1. [x] 更新本文件 **第 1 节（当前开发阶段与门禁状态）**、**第 2.1 节（六阶段全局开发进度矩阵）** 与 **第 2.2 节（每批次稳定版本 Git Tag 与 GitHub 私有仓库备份台账）**。
2. [x] 在 **第 3 节（已完成任务清单）** 勾选并补充本批次实际完成的任务项与关键文件链接。
3. [x] 在 **第 4 节（当前批次阶段交付报告）** 写入最新批次的完整交付报告（含真实文件变更表、`tsc` / `lint` / `build` / `audit` 实测数据、本地预览与验收路径）。
4. [x] 在 **第 5 节（待解决问题与已知限制）** 如实更新已关闭的问题、范围/数量偏差、性能待跟踪指标或 Claude Opus Reviewer 指出的待修复项。
5. [x] 在 **第 6 节（最近 Git 提交记录与安全回滚说明）** 记录最新 Commit SHA、Commit Message 与非破坏性安全回滚方式（`git revert` 或分支恢复）。
6. [x] 在 **第 7 节（下一步计划）** 明确下一阶段目标，并在回复用户的报告中附带分步式 **《人工亲自验收与功能检测指南》**，保持阶段门禁为 `LOCKED` 直至用户明确批准。
