# Between Frames — 项目进度与多 Agent 交接主控台 (`docs/progress.md`)

> **文档职责**：本文件是 **Gemini 开发 Agent** 与 **Claude Opus 审查 Agent (`between-frames-reviewer`)** 协同工作的实时进度与交付证据中心。每次完成一个交付批次（或完成审查修复）必须同步更新本文件；审查 Agent 每次审查前必须读取 [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md) 与本文件，对 [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md) 优先读取当前阶段相关章节（必要时才读全文），无需依赖任何聊天上下文记忆。

---

## 1. 当前开发阶段与门禁状态（Current Stage & Gate Status）

| 维度 | 当前状态 |
| :--- | :--- |
| **当前所处批次** | **交付 A（Batch A：工程基础与视觉设计系统 / Stage 1.0 + Stage 1.1）** |
| **开发状态** | **已完成编码与本地自动化验证** |
| **审查状态 (`between-frames-reviewer`)** | **待审查（Pending Claude Opus Review）** |
| **用户验收状态** | **待用户审阅与批准（Pending User Approval）** |
| **阶段门禁（Stage Gate）** | 🔒 **LOCKED — 未获用户明确批准前，严禁提前进入交付 B（Batch B）** |
| **最近更新日期** | `2026-11-01` |

---

## 2. 六阶段全局开发进度矩阵（Batch A – Batch F）

| 批次 | 对应阶段 | 核心范围 | 状态 | 对应 Git Commit | 审查结论 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **基线** | Pre-Stage 1.0 | 初始 Vite + React 19 + TS 5.9 模板与技能库归档 | ✅ 已完成 | `37cd7b8` | N/A |
| **交付 A** | Stage 1.0 + 1.1 | 工程基础、设计令牌、字体排版、空间光影背景、顶栏、珍珠白立体画框 `ArtworkFrame` 与视觉设计系统样板页 | 🟡 **开发完成 / 待审查验收** | `8b53880` | 待审查 |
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

### 3.2 交付 A：视觉设计系统、数据契约与核心画框（Stage 1.1）
- [x] **HTML 入口与字体排版加载（[`index.html`](file:///home/csy/projects/personal_website/index.html)、[`public/favicon.svg`](file:///home/csy/projects/personal_website/public/favicon.svg)）**：
  - 配置页面标题、奶油白 `#F7F3EC` 主题色、Google Fonts 预连接（`Cormorant Garamond` 展示衬线体 + `Plus Jakarta Sans` 无衬线体）及画框几何图标。
- [x] **视觉设计令牌与全局样式（[`src/styles/tokens.css`](file:///home/csy/projects/personal_website/src/styles/tokens.css)、[`src/styles/animations.css`](file:///home/csy/projects/personal_website/src/styles/animations.css)、[`src/index.css`](file:///home/csy/projects/personal_website/src/index.css)）**：
  - 定义奶油白（`#F7F3EC`）、暖象牙（`#F3EEE6`）、珍珠白（`#F8F9FB`）、雾蓝（`#DCE7F2` / `#EAF2F8` / `#C9D7E6`）、暖炭黑与石灰文字层级、画框斜面光影及响应式间距令牌。
  - 清除 Vite 默认 `1126px` 窄容器、紫色强调色 `#aa3bff` 与深色模式反色逻辑，删除冗余 `src/App.css`。
- [x] **严格类型模型与结构化作品/档案数据（[`src/types/gallery.ts`](file:///home/csy/projects/personal_website/src/types/gallery.ts)、[`src/data/artworks.ts`](file:///home/csy/projects/personal_website/src/data/artworks.ts)、[`src/data/profile.ts`](file:///home/csy/projects/personal_website/src/data/profile.ts)）**：
  - 遵循 `erasableSyntaxOnly: true`（使用 `as const` 字面量与联合类型，零 `enum`）。
  - 当前已提供 6 幅初始藏品元数据（3 幅 AI Art + 3 幅 Photography，涵盖 `3:4`、`4:5`、`1:1`、`16:9`、`3:2`、`2:3` 画幅，全部显式标记 `isPlaceholder: true`）与 6 幅晨雾建筑/光影 SVG 占位版画（`public/artworks/placeholders/*.svg`）。*（注：相较于 `implementation_plan.md` 规定的 12 幅占位作品存在数量偏差，详见第 5 节待解决问题 #2）*
- [x] **减少动画偏好 Hook 与布局底座（[`src/hooks/useReducedMotion.ts`](file:///home/csy/projects/personal_website/src/hooks/useReducedMotion.ts)、[`AmbientArchitecture.tsx`](file:///home/csy/projects/personal_website/src/components/layout/AmbientArchitecture.tsx)、[`GalleryHeader.tsx`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.tsx)）**：
  - 支持系统 `prefers-reduced-motion: reduce` 监听与顶栏 `Motion: Active / Reduced` 手动切换（同步更新 `<html data-motion="...">` 与 `localStorage`）。
  - 实现雾蓝晨光漫射层与极简建筑透视拱廊背景 `AmbientArchitecture`。
- [x] **三层物理结构珍珠白画框（[`src/components/frame/ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx)）**：
  - 实现外层珍珠白斜面边框 + 中层象牙白卡纸内衬（`compact` / `generous` / `hero` 三种规格）+ 内层玻璃晨光微折射层。
  - 基于 `useGSAP` + `gsap.quickTo()` 实现悬停微抬升与 `±3.6°` 3D 倾角，离开时平滑回正。
  - 设计上通过绑定内联 `aspect-ratio: ${width} / ${height}` 预留精确宽高比以防止布局跳动（实际 CLS 待浏览器环境实测验证）；区分首屏 `priority`（`fetchPriority="high"` + `loading="eager"`）与普通画框（`loading="lazy"` + `decoding="async"`）；内置 `onError` 典藏版画兜底。
- [x] **可视化设计系统与画框材质样板页（[`src/components/atelier/DesignSystemShowcase.tsx`](file:///home/csy/projects/personal_website/src/components/atelier/DesignSystemShowcase.tsx)）**：
  - 在 [`src/App.tsx`](file:///home/csy/projects/personal_website/src/App.tsx) 挂载样板间，提供背景光影强度切换、11 色色板展示、排版字阶标本、多画幅画框悬停实测与断链兜底模拟开关。

---

## 4. 当前批次阶段交付报告（【交付 A 完成报告】工程基础与视觉设计系统）

### 4.1 仓库状态与前置核实
- **工作目录**：`/home/csy/projects/personal_website`
- **前置 Git 基线 Commit**：`37cd7b8` (`chore: initial Vite + React + TypeScript project baseline`)
- **交付 A 功能 Commit**：`8b53880` (`feat(batch-a): establish design tokens, pearl frame component, and visual system showcase`)
- **实际安装依赖版本**：
  - 生产依赖：`react@19.3.1`、`react-dom@19.3.1`、`gsap@3.15.0`、`@gsap/react@2.1.2`
  - 开发依赖：`vite@8.3.5`、`typescript@5.9.3`、`eslint@10.14.0`、`typescript-eslint@8.72.1`

### 4.2 交付 A 实际修改 / 新增 / 删除文件清单
| 操作 | 文件路径 | 核心职责与变更说明 |
| :--- | :--- | :--- |
| `MODIFY` | [`package.json`](file:///home/csy/projects/personal_website/package.json), `package-lock.json` | 新增 `gsap` 与 `@gsap/react` 生产依赖 |
| `MODIFY` | [`index.html`](file:///home/csy/projects/personal_website/index.html) | 配置标题、奶油白 `#F7F3EC` 主题色、Google Fonts 字体预连接 |
| `MODIFY` | [`public/favicon.svg`](file:///home/csy/projects/personal_website/public/favicon.svg) | 替换为珍珠白与雾蓝几何画框图标 |
| `MODIFY` | [`src/main.tsx`](file:///home/csy/projects/personal_website/src/main.tsx) | 统一注册 GSAP 插件（`useGSAP`, `ScrollTrigger`, `Flip`, `ScrollToPlugin`） |
| `DELETE` | `src/App.css` | 删除 Vite 默认计数器模板样式 |
| `NEW` | [`src/styles/tokens.css`](file:///home/csy/projects/personal_website/src/styles/tokens.css) | 色彩、字体、画框斜面光影、灰蓝阴影、间距与层级 CSS 变量 |
| `NEW` | [`src/styles/animations.css`](file:///home/csy/projects/personal_website/src/styles/animations.css) | 晨雾漂移关键帧与 `prefers-reduced-motion` / `data-motion="reduced"` 全局降级 |
| `MODIFY` | [`src/index.css`](file:///home/csy/projects/personal_website/src/index.css) | 全局排版重置、全视口奶油白艺术馆基底与 `:focus-visible` 焦点环 |
| `NEW` | [`src/types/gallery.ts`](file:///home/csy/projects/personal_website/src/types/gallery.ts) | 作品分类、画幅比例、空间布局、响应式图片与个人档案 TS 类型 |
| `NEW` | [`src/data/artworks.ts`](file:///home/csy/projects/personal_website/src/data/artworks.ts), [`src/data/profile.ts`](file:///home/csy/projects/personal_website/src/data/profile.ts) | 6 幅标记 `isPlaceholder: true` 的初始作品元数据、11 色色板说明与策展人档案 |
| `NEW` | `public/artworks/placeholders/*.svg` (6 files) | 6 幅多宽高比（`3:4`, `4:5`, `1:1`, `16:9`, `3:2`, `2:3`）晨雾艺术 SVG 占位图 |
| `NEW` | [`src/hooks/useReducedMotion.ts`](file:///home/csy/projects/personal_website/src/hooks/useReducedMotion.ts) | 系统减少动画监听与用户手动开关 Hook |
| `NEW` | [`src/components/layout/AmbientArchitecture.tsx`](file:///home/csy/projects/personal_website/src/components/layout/AmbientArchitecture.tsx) (+ `.module.css`) | 奶油白基底、雾蓝晨光漫射层与极简建筑透视拱廊背景组件 |
| `NEW` | [`src/components/layout/GalleryHeader.tsx`](file:///home/csy/projects/personal_website/src/components/layout/GalleryHeader.tsx) (+ `.module.css`) | 顶部毛玻璃导览栏与动效模式切换按钮 |
| `NEW` | [`src/components/frame/ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx) (+ `.module.css`) | 三层立体珍珠白画框组件（含 `gsap.quickTo` 悬停微倾角、`aspect-ratio` 锁定与断链兜底） |
| `NEW` | [`src/components/atelier/DesignSystemShowcase.tsx`](file:///home/csy/projects/personal_website/src/components/atelier/DesignSystemShowcase.tsx) (+ `.module.css`) | 可视化设计系统与画框材质样板页 |
| `MODIFY` | [`src/App.tsx`](file:///home/csy/projects/personal_website/src/App.tsx) | 组装背景、顶栏、样板间与选中画框底部状态条 |

### 4.3 自动化验证真实结果
- **TypeScript 类型检查 (`npx tsc -b`)**：通过（`0 errors`）。
- **ESLint 静态检查 (`npm run lint`)**：通过（`0 errors, 0 warnings`）。
- **生产构建 (`npm run build`)**：通过（耗时 `186ms`）：
  - `dist/index.html`：`1.12 kB` (`gzip: 0.59 kB`)
  - `dist/assets/index-BFwuPhF-.css`：`22.42 kB` (`gzip: 5.49 kB`)
  - `dist/assets/index-ClSpd8pG.js`：`393.14 kB` (`gzip: 133.36 kB` — 超出计划第 9.2 节 `< 95 KB` 目标，已列入第 5 节待跟踪优化指标)
- **生产依赖安全审计 (`npm audit --omit=dev`)**：通过（`found 0 vulnerabilities`）。
- **本地开发服状态**：`http://localhost:5173` 返回 `HTTP/1.1 200 OK`（设计上已通过 `aspect-ratio` 预留图片宽高比，实际 CLS 与 LCP 待真实浏览器环境实测）。

---

## 5. 待解决问题与已知限制（Open Issues & Known Limitations）

1. **WSL2 浏览器截图与真实 CLS/性能实测限制（需用户或宿主浏览器配合）**：
   - **现状**：当前 WSL2 命令行环境中未安装 `google-chrome`、`chromium` 或 `playwright` 浏览器二进制文件，无法在终端内自动生成渲染截图或运行真实浏览器 CLS 测量。代码层面已在 `ArtworkFrame` 中通过元数据 `width / height` 预留精确 `aspect-ratio`，实际 CLS（目标 `≤ 0.02`）待浏览器实测。
   - **解决路径**：本地开发服务器已在 `http://localhost:5173` 运行，用户可在 Windows 浏览器直接访问预览，或提供页面截图供 Claude Opus Reviewer 完成视觉证据核验。
2. **占位作品数量偏差：当前已实现 6 幅 vs 计划规定 12 幅（未经批准的范围缩减，待补齐）**：
   - **核实事实**：[`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md)（Open Questions #1、Proposed Changes、Task 1.3 及第 13.1 节交付 A）明确要求建立 **12 幅** SVG 占位艺术图及作品元数据（**6 幅 AI Art + 6 幅 Photography**）。而交付 A（Commit `8b53880`）在 [`public/artworks/placeholders/`](file:///home/csy/projects/personal_website/public/artworks/placeholders) 与 [`src/data/artworks.ts`](file:///home/csy/projects/personal_website/src/data/artworks.ts) 中仅创建了 **6 幅**（3 幅 AI Art + 3 幅 Photography，全部标记 `isPlaceholder: true`）。
   - **性质认定**：该 `6 幅 vs 12 幅` 差异**不属于**已获批准的范围调整，属于交付 A 相对于正式开发计划的**未完成数量偏差（当前完成 6/12，尚缺 3 幅 AI Art 与 3 幅 Photography 占位作品）**。
   - **解决路径**：严格遵守不擅自修改业务代码的约束，在此如实记录偏差，待 Claude Opus Reviewer 审查后按修复指令补齐剩余 6 幅占位作品（或替换为用户真实作品）。
3. **首屏 JS 包体积待优化跟踪（`gzip: 133.36 kB` vs 目标 `< 95 KB`）**：
   - **现状**：当前生产构建单入口包 `dist/assets/index-ClSpd8pG.js` 的 gzip 体积为 **`133.36 kB`**，超出 [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md#L537) 第 9.2 节设定的首屏 `< 95 KB (gzip)` 目标约 `38.36 kB`（主要因为 React 19 + GSAP Core + `ScrollTrigger` + `Flip` + `ScrollToPlugin` 及样板页代码全部打包在单一入口 chunk 中）。
   - **解决路径**：作为后续性能优化待跟踪指标，在后续批次及交付 E（Stage 1.5 性能调优）中通过路由/组件按需动态导入（`React.lazy` 拆分 `ArtworkViewer` / `Flip` 与样板间）及 Vite `manualChunks` 拆分策略优化首屏加载体积。
4. **开发依赖 `minimatch` 低危告警（零生产影响）**：
   - **现状**：运行全量 `npm audit` 会显示 `eslint` / `typescript-eslint` 传递依赖的 `minimatch < 11.0.1` 告警；但生产环境审计 `npm audit --omit=dev` 实测为 `0 vulnerabilities`，绝不进入 `dist/` 产物。
5. **后续展厅组件尚未实现（严格遵守阶段边界）**：
   - **现状**：交付 A 仅聚焦工程基础、视觉设计系统、核心画框与样板间验证；`EntranceHero`、`AtriumHall`、`AiArtWing`、`PhotographyWing`、`ArtworkViewer`、`AboutSpace` 严格按计划留待交付 B – D 实施。

---

## 6. 最近 Git 提交记录与安全回滚说明（Recent Git Commits & Safe Rollback）

| Commit SHA | 提交时间 | Commit Message | 变更规模 | 阶段角色 |
| :--- | :--- | :--- | :--- | :--- |
| `5043f60` | `2026-11-01 20:24:55 +0800` | `docs(rules): refine AGENTS.md review context, a11y contrast, CLS target, and release rules` | `4 files changed, 35 insertions(+), 31 deletions(-)` | **规则与约束微调提交** |
| `d12c15e` | `2026-11-01 20:05:41 +0800` | `docs(handoff): establish AGENTS.md, docs/progress.md, and multi-agent collaboration protocol` | `4 files changed, 1203 insertions(+)` | **协作与交接文档基线** |
| `8b53880` | `2026-11-01 19:40:06 +0800` | `feat(batch-a): establish design tokens, pearl frame component, and visual system showcase` | `28 files changed, 2844 insertions(+), 394 deletions(-)` | **交付 A 功能主提交** |
| `37cd7b8` | `2026-11-01 19:31:34 +0800` | `chore: initial Vite + React + TypeScript project baseline` | `31 files changed, 5450 insertions(+)` | **初始工程基线** |

- **安全回滚说明（避免使用破坏性的 `git reset --hard`）**：
  1. **前置检查**：执行任何回滚前，先运行 `git status` 确认工作区无未保存更改（如有未提交修改，先执行 `git stash push -u -m "wip-backup"`）。
  2. **方式一：保留历史的反向撤销（推荐，不丢失协作文档提交）**：
     ```bash
     git revert --no-edit 8b53880
     ```
  3. **方式二：基于目标基线切出独立恢复分支**：
     ```bash
     git switch -c rollback/pre-batch-a 37cd7b8
     ```

---

## 7. 下一步计划（Next Steps）

1. **Claude Opus Reviewer 独立审查交付 A**：
   - Reviewer 读取 [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md)、本文件 [`docs/progress.md`](file:///home/csy/projects/personal_website/docs/progress.md) 以及 [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md) 当前阶段相关章节与 Commit `8b53880` 源码，结合浏览器预览截图输出交付 A 审查报告。
2. **交付 A 审查反馈与偏差修复闭环**：
   - 根据 Claude Opus Reviewer 审查报告与用户指令，在交付 A 边界内完成定点修复（包括确认是否补齐剩余 6 幅占位作品及审查指出的 P0/P1 项），重新执行全部验证命令并更新本进度文档。
3. **等待用户批准解锁交付 B（Batch B — Stage 1.2）**：
   - 在用户正式确认并批准交付 A 后，启动 **交付 B：沉浸式首页（`EntranceHero`）+ 桌面端多层阻尼鼠标视差（`usePointerParallax`）+ 中央展厅（`AtriumHall`）** 开发。

---

## 8. 以后每阶段交付的强制进度文档维护要求（Per-Stage Handoff Checklist）

从交付 A 起，**每一个交付批次（Batch A – Batch F）以及每一次审查修复完成后**，开发 Agent 必须在提交给用户和 Reviewer 之前完成以下动作：
1. [ ] 更新本文件 **第 1 节（当前开发阶段与门禁状态）** 与 **第 2 节（六阶段全局开发进度矩阵）**。
2. [ ] 在 **第 3 节（已完成任务清单）** 勾选并补充本批次实际完成的任务项与关键文件链接。
3. [ ] 在 **第 4 节（当前批次阶段交付报告）** 写入最新批次的完整交付报告（含真实文件变更表、`tsc` / `lint` / `build` / `audit` 实测数据、本地预览与验收路径）。
4. [ ] 在 **第 5 节（待解决问题与已知限制）** 如实更新已关闭的问题、范围/数量偏差、性能待跟踪指标或 Claude Opus Reviewer 指出的待修复项。
5. [ ] 在 **第 6 节（最近 Git 提交记录与安全回滚说明）** 记录最新 Commit SHA、Commit Message 与非破坏性安全回滚方式（`git revert` 或分支恢复）。
6. [ ] 在 **第 7 节（下一步计划）** 明确下一阶段目标，并保持阶段门禁为 `LOCKED` 直至用户明确批准。
