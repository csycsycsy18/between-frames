# Between Frames — 项目进度与多 Agent 交接主控台 (`docs/progress.md`)

> **文档职责**：本文件是 **Gemini 开发 Agent** 与 **Claude Opus 审查 Agent (`between-frames-reviewer`)** 协同工作的实时进度与交付证据中心。每次完成一个交付批次（或完成审查修复）必须同步更新本文件；审查 Agent 每次审查前必须读取 [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md) 与本文件，对 [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md) 优先读取当前阶段相关章节（必要时才读全文），无需依赖任何聊天上下文记忆。

---

## 1. 当前开发阶段与门禁状态（Current Stage & Gate Status）

| 维度 | 当前状态 |
| :--- | :--- |
| **当前所处批次** | **交付 E（Batch E：全站响应式校准、移动端可选陀螺仪空间视差、数据驱动性能优化、无障碍与文档收口 / Stage 1.5 · 候选发布关卡）** |
| **开发状态** | **已完成交付 E（`E0` 版本前置核对与 SVG 图标替换、`E1` 全站 7 视口响应式校准、`E2` 移动端可选陀螺仪空间视差 `useGyroscopeParallax`、`E3` 字体/拆包/CLS=0.0000 性能优化、`E4` 回归验证与 `README.md` 重写，Commit `1a18c05`），等待审查与用户验收** |
| **审查状态 (`between-frames-reviewer`)** | **待启动交付 E 独立审查（已完成交付 A–D 独立审查与上线后移动端 Hotfix `a7bb5f2`/`1d18475`）** |
| **用户验收状态** | **交付 A 已验收（`3b0bc30`，Tag: `batch-a-approved`）；交付 B 已验收（`c579364`，Tag: `batch-b-approved`）；交付 C 已验收（`0271745`，Tag: `batch-c-approved`）；交付 D 已最终验收通过（`05b8b4e`，Tag: `batch-d-approved`；含移动端 Hotfix `a7bb5f2`/`1d18475`）；交付 E（`1a18c05`）待审查与用户验收（暂不创建 `batch-e-approved` Tag）** |
| **GitHub 私有仓库备份状态** | **已连接 `origin` (`https://github.com/csycsycsy18/between-frames`)；`batch-a-approved`、`batch-b-approved`、`batch-c-approved`、`batch-d-approved`（`05b8b4e`）均保留不变；本地保留 `hotfix/mobile-1d18475` 分支指针与最新 Batch E 提交，未经授权不自动推送远程或更改服务器配置** |
| **阶段门禁（Stage Gate）** | 🔒 **LOCKED — 已完成交付 E 全部功能与优化提交，等待 Reviewer 独立审查与用户验收；严禁提前进入交付 F（Batch F）或 G/H** |
| **最近更新日期** | `2026-11-07` |

---

## 2. 六阶段全局开发进度矩阵与版本保护台账（Batch A – Batch F）

### 2.1 六阶段全局开发进度矩阵

| 批次 | 对应阶段 | 核心范围 | 状态 | 对应 Git Commit | 审查结论 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **基线** | Pre-Stage 1.0 | 初始 Vite + React 19 + TS 5.9 模板与技能库归档 | ✅ 已完成 | `37cd7b8` | N/A |
| **交付 A** | Stage 1.0 + 1.1 | 工程基础、标准设计令牌、字体排版、空间光影背景、顶栏、珍珠白立体画框 `ArtworkFrame`、12 幅占位作品与视觉设计系统样板页 | ✅ **已完成（用户验收通过 · `batch-a-approved`）** | `8b53880`, `3161d61`, `3b0bc30` | 已通过 |
| **交付 B** | Stage 1.2 | 沉浸式首页 `EntranceHero`（入场仪式+跳过机制）、鼠标多层视差 `usePointerParallax` 与中央展厅 `AtriumHall`（强制视觉关卡 1） | ✅ **已完成（用户验收通过 · `batch-b-approved`）** | `9ed75a6`, `83f18ad`, `c579364` | 已通过 |
| **交付 C** | Stage 1.3 | **动态作品集合（增删/隐藏 `published`/排序 `order`）+ 背面元数据预留（`aiMeta`/`photoMeta`）**、`AiArtWing`（12 列非对称沙龙画廊）与 `PhotographyWing`（桌面端 `ScrollTrigger` 横向长廊 + **手机端横向触摸滑动 `scroll-snap-type: x mandatory` 摄影长廊**）（强制视觉关卡 2） | ✅ **已完成（用户验收通过 · `batch-c-approved`）** | `3565d7c`, `0271745` | 已通过 |
| **交付 D** | Stage 1.4 | **双面画框对称 3D 翻转 + 统一画框上沿操作栏（`Frame Top Rail` 移出画面零遮挡）+ `ArtworkViewer`（GSAP `Flip` 原位放大 + `cqw`/`cqh` 容器自适应最大化 + 1×~3× 细节缩放/Pointer Capture 拖拽/双指捏合）** + `AboutSpace` 策展人空间与 `GalleryFooter` + 上线后 Android 真机 Hotfix（功能闭环关卡） | ✅ **已完成（用户最终验收通过 · `batch-d-approved`，含移动端 Hotfix `a7bb5f2`）** | `0ea26a3`, `e6bd4d6`, `253b82a`, `7efd2a1`, `05b8b4e`, `a7bb5f2` | 已通过 |
| **交付 E** | Stage 1.5 | **版本前置核对与 `Expand` 矢量 SVG 替换（`E0`）、全站 7 视口响应式与安全区校准（`E1`）、移动端可选陀螺仪空间视差 `useGyroscopeParallax`（`E2`）、数据驱动性能优化（`React.lazy` + Vendor 拆包 + 非阻塞字体 + `CLS = 0.0000`，`E3`）、无障碍回归验证与完整 `README.md`（`E4`）**（候选发布关卡） | 🔄 **已开发完成（待审查与用户验收）** | `1a18c05` | 待审查 |
| **交付 F** | Stage 1.6 | Azure Ubuntu 24.04 (`https://csyverse.dev`) Nginx `80/443` 静态发布脚本化收口（已先行上线 `batch-d-approved` + Hotfix；正式标准化发布脚本、版本目录软链接切换/回滚验证与 `sing-box` `8443` 保护审计） | ⏳ 未开始（门禁锁定） | — | — |

### 2.2 每批次稳定版本 Git Tag 与 GitHub 私有仓库备份台账（Version Protection & GitHub Backup Ledger）

- **本地仓库路径**：`/home/csy/projects/personal_website`
- **GitHub 私有仓库（`origin`）**：`https://github.com/csycsycsy18/between-frames`（分支：`master` → `origin/master`）
- **版本打标与推送铁律**：
  1. 每个 Batch 仅在完成开发、审查修复及**用户最终验收批准**后创建稳定版本 Tag（`batch-x-approved`），严格指向最终验收通过的 Commit SHA，绝不指向未经批准的中间提交。
  2. 历史批次 `batch-a-approved`（`3b0bc30`）、`batch-b-approved`（`c579364`）、`batch-c-approved`（`0271745`）、`batch-d-approved`（`05b8b4e`）保持完好不变；移动端独立 Hotfix 已额外保存本地保护分支 `hotfix/mobile-1d18475`（指向 `1d18475` / 代码 `a7bb5f2`）。
  3. 交付 E 当前处于待审查与用户验收阶段，**暂不创建 `batch-e-approved` 标签**，且在获得用户明确授权前不自动执行 `git push`。

| 批次 | 最终验收 Commit SHA | 稳定版本 Git Tag | GitHub 同步状态 (`origin`) | 用户批准情况 | 可恢复版本信息（非破坏性回滚命令） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **基线 (Baseline)** | `37cd7b8` | — | ✅ 已同步至 `origin/master` | ✅ 已确认 | `git switch -c rollback/baseline 37cd7b8` |
| **交付 A (Batch A)** | `3b0bc30` | `batch-a-approved` *(✅ 已创建，指向 `3b0bc30`)* | ✅ Commit 与 `batch-a-approved` Tag 均已推送至 `origin` | ✅ 用户已验收通过 | `git switch -c rollback/batch-a batch-a-approved` |
| **交付 B (Batch B)** | `c579364` | `batch-b-approved` *(✅ 已创建，指向 `c579364`)* | ✅ Commit 与 `batch-b-approved` Tag 均已推送至 `origin` | ✅ 用户已验收通过 | `git switch -c rollback/batch-b batch-b-approved` |
| **交付 C (Batch C)** | `0271745` | `batch-c-approved` *(✅ 本地已创建，指向 `0271745`)* | ✅ Commit 已在 `origin/master`（Tag 待授权推送） | ✅ 用户已正式批准通过验收 | `git switch -c rollback/batch-c batch-c-approved` |
| **交付 D (Batch D)** | `05b8b4e` *(代码 `7efd2a1`)* | `batch-d-approved` *(✅ 本地已创建，指向 `05b8b4e`)* | ✅ `05b8b4e` 与 `1431608` 已在 `origin/master`（Tag 待授权推送） | ✅ 用户已正式批准最终验收通过（`2026-11-02`） | `git switch -c rollback/batch-d batch-d-approved` |
| **交付 D 移动端 Hotfix** | `1d18475` *(代码 `a7bb5f2`)* | 分支保护: `hotfix/mobile-1d18475` | ⏳ 本地已保存（包含在当前 `master` 历史中） | ✅ 已部署验证并完整保留于 Batch E 基线 | `git switch -c rollback/mobile-hotfix hotfix/mobile-1d18475` |
| **交付 E (Batch E)** | `1a18c05` *(待审查与验收)* | `batch-e-approved` *(⏳ 待审查与用户最终批准后创建)* | ⏳ 本地已提交（待用户授权后推送） | ⏳ 待审查与用户验收 | `git switch -c rollback/pre-batch-e hotfix/mobile-1d18475` |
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

### 3.5 交付 D：双面画框 3D 翻转、`ArtworkViewer` FLIP 全屏检视器、`AboutSpace` 策展人空间、`GalleryFooter` 与真机移动端 Hotfix（Stage 1.4 — 已验收完成 · `batch-d-approved` + `a7bb5f2`）
- [x] **归档解析与邻居图片静默预加载工具（[`src/utils/imageAssets.ts`](file:///home/csy/projects/personal_website/src/utils/imageAssets.ts)）**：实现 `resolveArtworkArchive()` 与 `preloadArtworkNeighbors()`。
- [x] **双面画框 3D 180° 翻转与画框上沿操作栏统一（[`src/components/frame/ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx)、[`ArtworkFrame.module.css`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.module.css)）**：正反面直接单击对称翻转、背面防误触、专属 `.frameTopRail` 上沿操作栏零遮挡且正反面 `Expand` 位置尺寸完全一致。
- [x] **GSAP `Flip` 全屏作品检视器与 `1×`–`3×` 细节缩放（[`src/components/viewer/ArtworkViewer.tsx`](file:///home/csy/projects/personal_website/src/components/viewer/ArtworkViewer.tsx)、[`ArtworkViewer.module.css`](file:///home/csy/projects/personal_website/src/components/viewer/ArtworkViewer.module.css)）**：原生 `<dialog>` 顶层模态框、容器自适应最大化、1×~3× 缩放/拖拽/捏合、原生非被动滚轮监听与 Pointer Capture 越界防误关。
- [x] **5.5 Room 05 — 策展人空间与页脚收束（[`src/data/profile.ts`](file:///home/csy/projects/personal_website/src/data/profile.ts)、[`src/components/sections/AboutSpace.tsx`](file:///home/csy/projects/personal_website/src/components/sections/AboutSpace.tsx)、[`src/components/layout/GalleryFooter.tsx`](file:///home/csy/projects/personal_website/src/components/layout/GalleryFooter.tsx)）**。
- [x] **上线后 Android 真机移动端 3 项独立 Hotfix（Commit `a7bb5f2` / `1d18475`）**：消除触摸大面积蓝色高亮、修复连续翻转背面锁死与双击选词阻塞、修复移动端顶栏冗余透字与页面右偏/横向溢出。

### 3.6 交付 E：全站响应式校准、移动端可选陀螺仪空间视差、数据驱动性能优化与文档收口（Stage 1.5 · 候选发布关卡 — Commit `1a18c05`）
- [x] **`E0` 前置版本核对、Hotfix 保护与 `Expand` 矢量 SVG 替换（[`ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx)、[`ArtworkFrame.module.css`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.module.css)、[`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md)、[`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md)）**：
  - 核实 `master` 已完整包含移动端 Hotfix（`a7bb5f2` / `1d18475`），并建立本地保护分支 `hotfix/mobile-1d18475`，未执行任何破坏性同步，严格保持 `batch-a-approved` ~ `batch-d-approved` 四个历史标签不变。
  - 将 `ArtworkFrame` 正反面顶部栏（`.frameTopRail`）中的旧字体字符 `⤢` 替换为内联矢量组件 `<FrameExpandSvgIcon />`（`11×11` `strokeWidth="1.65"` 对角双箭头 `<svg>`），彻底消除 Android/iOS/Windows 跨平台字体缺字与基线漂移问题，实测翻转前后 `Expand` 按钮位置差为 `0px`。
  - 同步更新 `AGENTS.md` 与 `implementation_plan.md` 中的最新 Azure 部署架构说明（`https://csyverse.dev`、Nginx `80/443`、`sing-box` `8443`）与 Batch E 陀螺仪任务范围。
- [x] **`E1` 全站 7 视口响应式与交互体验精调（[`index.html`](file:///home/csy/projects/personal_website/index.html)、[`src/styles/tokens.css`](file:///home/csy/projects/personal_website/src/styles/tokens.css)、[`GalleryHeader.tsx`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.tsx)、[`GalleryHeader.module.css`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.module.css)、[`EntranceHero.module.css`](file:///home/csy/projects/personal_website/src/components/sections/EntranceHero.module.css)、[`ArtworkViewer.module.css`](file:///home/csy/projects/personal_website/src/components/viewer/ArtworkViewer.module.css)）**：
  - 在 `index.html` 补充 `viewport-fit=cover`，并在 `ArtworkViewer.module.css` 顶栏与底栏绑定 `env(safe-area-inset-top/bottom/left/right)`，确保全面屏手机全屏查看器不被刘海或底部手势条遮挡。
  - 在 `src/styles/tokens.css` 增加响应式 `--header-height`（桌面端 `4.5rem`、`<= 960px` 为 `5.25rem`、`<= 640px` 为 `4.9rem`），确保所有锚点滚动偏移与 Sticky Header 实际高度精确匹配。
  - 针对 `360×800`、`375×812`、`390×844`、`412×915`、`768×1024`、`1024×768`、`1440×900` 七组标准视口进行 Headless Chrome 实测校准：全部 7 视口 `overflowPx = 0`、左右边距对称性偏差 `0px`、移动端顶栏稳定保持 `79.6px` 紧凑双行高度且控件零挤压。
- [x] **`E2` 移动端可选陀螺仪空间视差（[`src/hooks/useGyroscopeParallax.ts`](file:///home/csy/projects/personal_website/src/hooks/useGyroscopeParallax.ts)、[`GalleryHeader.tsx`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.tsx)、[`ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx)、[`src/App.tsx`](file:///home/csy/projects/personal_website/src/App.tsx)）**：
  - 采用浏览器原生 `DeviceOrientationEvent` 结合现有 GSAP `quickTo` 打造零第三方依赖的 `useGyroscopeParallax.ts` 协调器。
  - **默认关闭 + 用户显式授权**：初始状态为 `Tilt: Off`，绝不在页面加载时自动弹窗请求权限；仅在用户主动点击顶栏 `Tilt` 胶囊按钮时调用 `DeviceOrientationEvent.requestPermission()`（适配 iOS 13+ Safari），若被拒绝或非安全上下文则优雅降级为 `Tilt: Blocked`，若 `1400ms` 内无有效传感器数值则降级为 `Tilt: N/A`（并修复桌面端 Chromium 初始派发 `{ beta: null, gamma: null }` 空事件导致的提前误判）。
  - **参考姿态校准、横竖屏重映射、死区与低通滤波平滑**：开启瞬间或切换横竖屏时自动采集初始参考姿态 `(beta0, gamma0)`；支持 `0° / 90° / -90° / 180°` 屏幕方向轴向重映射；内置 `±1.1°` 死区过滤手部微抖、指数移动平均低通滤波（`smoothing = 0.22`）与严格角度钳制（画框最大倾角 `±4.2deg`，严格小于项目 `±4.8deg` 上限；背景光影层轻量位移，所有文字层保持 `0px` 静止）。
  - **视口可见性守卫与全场景冲突隔离**：通过共享单例 `IntersectionObserver (threshold: 0.05)` 仅驱动视口内可见且未翻转的画框，通过 `gsap.quickTo` 直接更新 DOM 变换（60fps 下零 React `setState` 重渲染）；当画框翻到背面（`isFlipped`）、打开 `ArtworkViewer`（`isViewerOpen`）、开启 `Motion: Reduced`、页面切后台（`visibilitychange`）或手动关闭开关时，立即暂停监听并平滑归零倾角。
- [x] **`E3` 数据驱动性能优化（[`vite.config.ts`](file:///home/csy/projects/personal_website/vite.config.ts)、[`src/App.tsx`](file:///home/csy/projects/personal_website/src/App.tsx)、[`index.html`](file:///home/csy/projects/personal_website/index.html)、[`PhotographyWing.tsx`](file:///home/csy/projects/personal_website/src/components/sections/PhotographyWing.tsx)、[`GalleryHeader.module.css`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.module.css)）**：
  - **按需懒加载与长效缓存拆包**：使用 `React.lazy` + `Suspense` 按需加载非默认视图 `DesignSystemShowcase`（独立拆出 `12.61 kB` JS + `9.29 kB` CSS），并在 `vite.config.ts` 中配置 `manualChunks` 将 `react-vendor`（`210.90 kB` / `gzip: 65.85 kB`）与 `gsap-vendor`（`149.44 kB` / `gzip: 57.53 kB`）拆分为独立长效缓存块，使高频迭代的业务主包 `index.js` 从 `489.38 kB` (`gzip: 159.54 kB`) 降至 **`125.94 kB` (`gzip: 36.77 kB`)**（体积缩减 **77%**）。
  - **消除字体阻塞与优化 LCP**：在 `index.html` 将 Google Fonts 样式表升级为 `rel="preload" as="style"` + `media="print" onload="this.media='all'"` 异步非阻塞加载（保留 `display=swap` 与 `<noscript>` 回退），实测 `1440×900` 首屏 `LCP = 528ms`（远优于 `< 1.5s` 目标）。
  - **ScrollSpy `rAF` 节流与零布局偏移（`CLS = 0.0000`）**：将 `App.tsx` 的滚动监听升级为 `requestAnimationFrame` 节流 + 静态缓存展区偏移量（避免每帧重算 DOM 布局）；为 `.navLink` 预留 `border: 1px solid transparent; font-weight: 500`、合并 `PhotographyWing` 页码状态文本节点并启用 `pinType: 'transform'` + `anticipatePin: 1`，使正常加载与全页滚动的实测 **CLS 从优化前的 `2.1566` 降至 `0.0000`**（远优于 `<= 0.02` 目标）。
- [x] **`E4` 无障碍、回归验证与项目文档（[`README.md`](file:///home/csy/projects/personal_website/README.md)、[`docs/progress.md`](file:///home/csy/projects/personal_website/docs/progress.md)）**：
  - 完成 24 次快速正反面连点翻转压力测试（`24/24` 零卡死）、20 次 `ArtworkViewer` 连续开关与焦点恢复测试（`20/20` 通过，平均交互延迟 `16.6ms`–`17.5ms`，`focusRestored: true`）、`Motion: Active / Reduced` 切换测试、陀螺仪全状态机测试及动态集合边界核验。
  - 重写完整 [`README.md`](file:///home/csy/projects/personal_website/README.md)，涵盖项目美学与架构、核心功能、WSL2 本地开发命令、动态新增/替换作品与正反面元数据配置指南，以及 Azure `https://csyverse.dev`（Nginx `80/443` + `sing-box` `8443`）部署与回滚规范。

---

## 4. 当前批次阶段交付报告（【交付 E 完成报告】响应式、陀螺仪视差、性能与无障碍打磨）

### 4.1 仓库状态与前置核实（`E0` 核查结果）
- **工作目录**：`/home/csy/projects/personal_website`
- **前置提交与分支保护核实**：
  - `batch-a-approved` → `3b0bc30`（保持不变）
  - `batch-b-approved` → `c579364`（保持不变）
  - `batch-c-approved` → `0271745`（保持不变）
  - `batch-d-approved` → `05b8b4e`（保持不变）
  - 移动端 Hotfix 保护分支 `hotfix/mobile-1d18475` → `1d18475`（包含代码提交 `a7bb5f2`，完整保留于当前 `master` 历史中，未用旧远程覆盖）
- **交付 E 功能与优化主 Commit**：`1a18c05` (`feat(batch-e): implement mobile gyroscope parallax, multi-viewport responsive polish, SVG expand icon, and bundle/CLS optimization`)

### 4.2 交付 E 实际修改 / 新增文件清单
| 操作 | 文件路径 | 核心职责与变更说明 |
| :--- | :--- | :--- |
| `NEW` | [`src/hooks/useGyroscopeParallax.ts`](file:///home/csy/projects/personal_website/src/hooks/useGyroscopeParallax.ts) | 原生 `DeviceOrientationEvent` 陀螺仪空间视差协调器：默认关闭、iOS 点击授权、1.4s 传感器检测、姿态校准与横竖屏轴向重映射、`±1.1°` 死区、`0.22` 低通滤波、`±4.2deg` 倾角钳制、共享 `IntersectionObserver` 及翻转/弹窗/减弱动态自动暂停归零 |
| `MODIFY` | [`src/components/frame/ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx), [`ArtworkFrame.module.css`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.module.css) | 将正反面顶部栏旧字符 `⤢` 替换为内联矢量 `<FrameExpandSvgIcon />`（翻转前后 `0px` 位置偏差），并接入 `useArtworkFrameGyroscope` |
| `MODIFY` | [`src/components/layout/GalleryHeader.tsx`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.tsx), [`GalleryHeader.module.css`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.module.css) | 新增顶栏 `Tilt: Off / Active / Blocked / N/A` 陀螺仪控制胶囊按钮，优化 `<= 640px` 紧凑标签文案与 `.navLink` 固定字重/透明边框以消除 ScrollSpy 布局偏移 |
| `MODIFY` | [`src/App.tsx`](file:///home/csy/projects/personal_website/src/App.tsx), [`vite.config.ts`](file:///home/csy/projects/personal_website/vite.config.ts) | 接入 `useGyroscopeController`，通过 `React.lazy` + `Suspense` 按需加载 `DesignSystemShowcase`，将 ScrollSpy 升级为 `rAF` 节流 + 偏移缓存，并在 `vite.config.ts` 配置 `react-vendor` / `gsap-vendor` 拆包 |
| `MODIFY` | [`index.html`](file:///home/csy/projects/personal_website/index.html), [`src/styles/tokens.css`](file:///home/csy/projects/personal_website/src/styles/tokens.css) | 增加 `viewport-fit=cover`、Google Fonts 非阻塞 `preload` 加载，以及移动端/平板端响应式 `--header-height` 变量 |
| `MODIFY` | [`src/components/sections/EntranceHero.module.css`](file:///home/csy/projects/personal_website/src/components/sections/EntranceHero.module.css), [`src/components/sections/PhotographyWing.tsx`](file:///home/csy/projects/personal_website/src/components/sections/PhotographyWing.tsx), [`src/components/viewer/ArtworkViewer.module.css`](file:///home/csy/projects/personal_website/src/components/viewer/ArtworkViewer.module.css) | 补充 `360px`–`412px` 小屏间距微调、`ArtworkViewer` 安全区 `env(safe-area-inset-*)` 适配、`PhotographyWing` 单文本节点 HUD 与 `pinType: 'transform'` 零 CLS Pin 优化 |
| `MODIFY` | [`README.md`](file:///home/csy/projects/personal_website/README.md), [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md), [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md) | 全面重写 `README.md` 项目工程与运维文档，同步更新 `https://csyverse.dev`（Nginx `80/443`、`sing-box` `8443`）部署规范与 Batch E 实施记录 |

### 4.3 数据驱动性能优化前后对比（`E3` 实测数据）

| 指标维度 | 优化前（Batch D Hotfix `a7bb5f2`） | 优化后（Batch E `1a18c05`） | 优化幅度与工程说明 |
| :--- | :--- | :--- | :--- |
| **业务主入口 JS (`index-*.js`)** | `489.38 kB` (`gzip: 159.54 kB`) | **`125.94 kB` (`gzip: 36.77 kB`)** | **业务主包缩减 77%**；抽离 `react-vendor` (`210.90 kB` / `gzip: 65.85 kB`) 与 `gsap-vendor` (`149.44 kB` / `gzip: 57.53 kB`) 供浏览器长效 immutable 缓存 |
| **按需懒加载块 (`DesignSystemShowcase`)** | 混入首屏单包（0 拆分） | **`12.61 kB` JS (`gzip: 4.20 kB`) + `9.29 kB` CSS (`gzip: 2.20 kB`)** | 默认浏览画廊时不下载，仅在点击 `Design Atelier` 时按需加载 |
| **首屏主样式表 (`index-*.css`)** | `99.77 kB` (`gzip: 16.94 kB`) | **`93.50 kB` (`gzip: 15.84 kB`)** | 剥离样板间样式并精简响应式规则 |
| **首屏最大内容绘制 (`LCP`, `1440×900`)** | 字体同步阻塞渲染 | **`528 ms` (`0.53s`)** | 异步非阻塞字体加载 + 首屏主图 `loading="eager" fetchPriority="high"`，远优于 `< 1.5s` 目标 |
| **累积布局偏移 (`CLS`, 正常加载+全页滚动)** | `2.1566`（由顶栏激活态字重/边框变化与 `ScrollTrigger` fixed/absolute Pin 切换引起） | **`0.0000` (`shifts: []`)** | 预留 `.navLink` 透明边框与固定字重 + `PhotographyWing` `pinType: 'transform'`，完美达成 `<= 0.02` 目标 |
| **交互响应延迟 (`ArtworkViewer` 20 次开关)** | 未做 ScrollSpy 缓存 | **`16.56 ms` – `17.54 ms`** | ScrollSpy `rAF` 节流 + 静态偏移缓存 + 单例 `IntersectionObserver`，远优于 `< 200ms` 标准 |

### 4.4 全站 7 视口与回归验证实测结果（Headless Chrome 自动化核验）
- **TypeScript 类型检查 (`npx tsc -b`)**：通过（`0 errors`）。
- **ESLint 静态检查 (`npm run lint`)**：通过（`0 errors, 0 warnings`）。
- **生产构建 (`npm run build`)**：通过（耗时 `256ms`）。
- **生产依赖安全审计 (`npm audit --omit=dev`)**：通过（`found 0 vulnerabilities`）。
- **7 视口几何与对齐实测**：
  - `360×800` / `375×812` / `390×844` / `412×915`（手机端）：`overflowPx = 0`，`maxSectionAsymmetryPx = 0`，顶栏双行紧凑高度恒定为 `79.6px`，按钮无换行截断，摄影展翼保持 `scroll-snap-type: x mandatory` 原生横向触控长廊。
  - `768×1024`（平板端）：`overflowPx = 0`，`maxSectionAsymmetryPx = 0`，顶栏高度 `49.9px`。
  - `1024×768` / `1440×900`（桌面端）：`overflowPx = 0`，`maxSectionAsymmetryPx = 0`，顶栏高度 `72px`，保留 12 列非对称沙龙与 `ScrollTrigger` 横向长廊。
- **专项交互回归核验**：
  - **正反面 SVG `Expand` 图标**：`hasFrontSvg: true`，`hasBackSvg: true`，翻转前后 `Expand` 按钮 `deltaX = 0, deltaY = 0, deltaW = 0, deltaH = 0`。
  - **24 次连续快速正反面翻转**：`24 / 24` 全部准确翻转与翻回，零卡死、零文字镜像。
  - **20 次连续打开/关闭 `ArtworkViewer`**：`20 / 20` 正常开关，关闭后焦点精确恢复至原画框 `Expand` 触发按钮（`focusRestored: true`）。
  - **陀螺仪状态机**：默认 `Tilt: Off` → 点击开启 `Tilt: Active` → 派发 `deviceorientation` 事件驱动可见画框 `rotateX/rotateY` 3D 倾角且标题文字保持 `0px` 静止 → 翻转画框到背面或切换 `Motion: Reduced` 时自动重置并禁用倾角 → 权限拒绝时显示 `Tilt: Blocked`。

---

## 5. 待解决问题与已知限制（Open Issues & Non-Blocking Items）

1. **首屏第三方框架基础体积说明（React 19 + GSAP 3 核心与插件）**：
   - **现状**：经过 `E3` 拆包与懒加载优化后，业务主包 `index-ri4QM_4o.js` 已降至 **`36.77 kB` (gzip)**，但首屏同时需要 `react-vendor`（React 19 + ReactDOM，`gzip: 65.85 kB`）与 `gsap-vendor`（GSAP Core + ScrollTrigger + Flip + ScrollToPlugin，`gzip: 57.53 kB`）以驱动首屏入场揭幕、中庭 3D 滚动视差及全屏 FLIP 查看器，因此首屏总 JS gzip 为 `160.15 kB`。通过将两大框架独立为带内容哈希的 `vendor` 块，二次访问与版本迭代时用户只需下载 `36.77 kB` 的业务包。
2. **开发期人为切换 `Motion: Active / Reduced` 时的瞬时重排说明（非正常浏览行为）**：
   - **现状**：正常加载与从顶到底完整滚动页面的实测 **`CLS = 0.0000`**。仅当用户在页面中途手动点击顶栏 `Motion: Active / Reduced` 按钮时，`PhotographyWing` 会根据动效模式主动销毁或重建 `ScrollTrigger` Pin Spacer，产生一次符合预期的模式切换重排。
3. **开发依赖 `minimatch` 低危告警（零生产影响，非阻塞）**：
   - **现状**：生产环境审计 `npm audit --omit=dev` 实测为 `0 vulnerabilities`。

---

## 6. 最近 Git 提交记录与安全回滚说明（Recent Git Commits & Safe Rollback）

| Commit SHA | 提交时间 | Commit Message | 变更规模 | 阶段角色 |
| :--- | :--- | :--- | :--- | :--- |
| `1a18c05` | `2026-11-07 16:35:54 +0800` | `feat(batch-e): implement mobile gyroscope parallax, multi-viewport responsive polish, SVG expand icon, and bundle/CLS optimization` | `15 files changed, 1167 insertions(+), 146 deletions(-)` | **交付 E 功能、陀螺仪视差、响应式与性能优化主提交** |
| `1d18475` | `2026-11-03 12:05:19 +0800` | `docs(progress): record Batch D post-deployment mobile hotfix (P1-1, P1-2, P1-3)` | `1 file changed, 20 insertions(+), 12 deletions(-)` | **交付 D 上线后移动端 Hotfix 进度归档（分支: `hotfix/mobile-1d18475`）** |
| `a7bb5f2` | `2026-11-03 12:04:21 +0800` | `fix(batch-d): resolve mobile blue tap highlight, backface flip lock, and mobile layout alignment` | `11 files changed, 314 insertions(+), 79 deletions(-)` | **交付 D 上线后 Android 真机 3 项移动端独立 Hotfix** |
| `1431608` | `2026-11-02 19:21:14 +0800` | `docs(deploy): update Azure Nginx 80/443 and sing-box 8443 deployment rules` | `3 files changed, 71 insertions(+), 39 deletions(-)` | **Azure `80/443` 与 `sing-box` `8443` 部署规则同步** |
| `05b8b4e` | `2026-11-02 19:01:47 +0800` | `docs(progress): mark Batch D as approved and archive final acceptance status` | `1 file changed, 28 insertions(+), 23 deletions(-)` | **交付 D 用户最终验收归档提交（Tag: `batch-d-approved`）** |
| `7efd2a1` | `2026-11-02 17:36:24 +0800` | `fix(batch-d): unify ArtworkFrame top rail and move Expand outside artwork canvas` | `2 files changed, 225 insertions(+), 191 deletions(-)` | **交付 D 画框上沿操作栏统一与零遮挡修复（代码终态）** |
| `253b82a` | `2026-11-02 17:23:58 +0800` | `fix(batch-d): apply review fixes P1-1..P1-3 and P2-1/P2-7/P2-8 for viewer wheel/sizing/drag, backface a11y, and about slot` | `8 files changed, 196 insertions(+), 89 deletions(-)` | **交付 D 独立审查 6 项定点修复** |
| `e6bd4d6` | `2026-11-02 16:59:36 +0800` | `fix(batch-d): maximize ArtworkViewer stage with 1x-3x detail zoom/pan and implement symmetrical click-to-flip on ArtworkFrame` | `4 files changed, 859 insertions(+), 308 deletions(-)` | **交付 D 核心交互修正（检视器放大缩放 + 对称翻转）** |
| `0ea26a3` | `2026-11-02 16:23:49 +0800` | `feat(batch-d): implement dual-sided 3D frame flip, GSAP Flip ArtworkViewer, AboutSpace, and GalleryFooter` | `19 files changed, 3792 insertions(+), 364 deletions(-)` | **交付 D 功能主提交** |
| `0271745` | `2026-11-02 15:58:39 +0800` | `fix(batch-c): define missing CSS tokens, bind spatialLayout in AiArtWing, and refine PhotographyWing pin/a11y` | `4 files changed, 95 insertions(+), 20 deletions(-)` | **交付 C 审查定点修复（`batch-c-approved` 终态）** |
| `c579364` | `2026-11-01 21:58:02 +0800` | `fix(batch-b): prevent abort listener leak on rapid navigation and sync progress docs` | `2 files changed, 29 insertions(+), 8 deletions(-)` | **交付 B 审查收口微调（`batch-b-approved` 终态）** |
| `3b0bc30` | `2026-11-01 21:15:29 +0800` | `style(batch-a): tune ArtworkFrame hover 3D tilt to ±4.8deg per user feedback` | `5 files changed, 36 insertions(+), 36 deletions(-)` | **交付 A 画框 `±4.8°` 倾角微调提交（`batch-a-approved` 终态）** |

- **安全回滚说明（避免使用破坏性的 `git reset --hard`）**：
  1. **前置检查**：执行任何回滚前，先运行 `git status` 确认工作区无未保存更改。
  2. **方式一：退回至交付 E 之前的移动端 Hotfix 基线（`hotfix/mobile-1d18475`）或 `batch-d-approved` 稳定标签**：
     ```bash
     # 恢复至 Batch D + 移动端 Hotfix 稳定版本
     git switch -c rollback/mobile-hotfix hotfix/mobile-1d18475

     # 或恢复至 Batch D 原始验收标签版本
     git switch -c rollback/batch-d batch-d-approved
     ```
  3. **方式二：在当前分支反向撤销交付 E 功能提交**：
     ```bash
     git revert --no-edit 1a18c05
     ```

---

## 7. 下一步计划（Next Steps）

1. **执行交付 E 独立审查（`between-frames-reviewer`）与用户亲自验收**：
   - 请用户或 Claude Opus Reviewer 对交付 E（`E0`–`E4`）的响应式布局、移动端可选陀螺仪空间视差、SVG `Expand` 图标、拆包/CLS 性能优化及文档完整性进行独立审查与真机/本地体验验收。
2. **通过验收后创建 `batch-e-approved` 标签并按需授权部署**：
   - 待交付 E 完成审查并在获得用户最终验收批准后，再创建 `batch-e-approved` 稳定版本 Tag，并在用户授权下推送至 GitHub 私有仓库或更新至 `https://csyverse.dev`。在此之前严格保持阶段门禁 `LOCKED`，不进入 Batch F。

---

## 8. 以后每阶段交付的强制进度文档维护要求（Per-Stage Handoff Checklist）

从交付 A 起，**每一个交付批次（Batch A – Batch F）以及每一次审查修复完成后**，开发 Agent 必须在提交给用户和 Reviewer 之前完成以下动作：
1. [x] 更新本文件 **第 1 节（当前开发阶段与门禁状态）**、**第 2.1 节（六阶段全局开发进度矩阵）** 与 **第 2.2 节（每批次稳定版本 Git Tag 与 GitHub 私有仓库备份台账）**。
2. [x] 在 **第 3 节（已完成任务清单）** 勾选并补充本批次实际完成的任务项与关键文件链接。
3. [x] 在 **第 4 节（当前批次阶段交付报告）** 写入最新批次的完整交付报告（含真实文件变更表、`tsc` / `lint` / `build` / `audit` 实测数据、本地预览与验收路径）。
4. [x] 在 **第 5 节（待解决问题与已知限制）** 如实更新已关闭的问题、范围/数量偏差、性能待跟踪指标或 Claude Opus Reviewer 指出的待修复项。
5. [x] 在 **第 6 节（最近 Git 提交记录与安全回滚说明）** 记录最新 Commit SHA、Commit Message 与非破坏性安全回滚方式（`git revert` 或分支恢复）。
6. [x] 在 **第 7 节（下一步计划）** 明确下一阶段目标，并在回复用户的报告中附带分步式 **《人工亲自验收与功能检测指南》**，保持阶段门禁为 `LOCKED` 直至用户明确批准。
