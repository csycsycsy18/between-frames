# Between Frames V1.0 — Codex 项目接管总交接文档 (`CODEX_HANDOVER.md`)

> **文档定位**：本文档是 **Between Frames**（线上正式站：[`https://csyverse.dev`](https://csyverse.dev)）从 **Antigravity (Gemini + Claude Opus)** 阶段正式移交至 **Codex** 持续开发与维护的最高权威技术交接手册。
>
> **事实来源声明**：
> - **[源码/Git 直接验证]**：来自本地仓库 `/home/csy/projects/personal_website` 真实源码、[`../../package.json`](../../package.json)、`git log`、`git show-ref --tags -d` 及 `git ls-remote origin`。
> - **[运行/测试直接验证]**：来自 WSL2 本地执行的 `npx tsc -b`、`npm run lint`、`npm run build`、`npm audit --omit=dev`、Headless Chrome 多视口实测及公网 `curl -sSI https://csyverse.dev` 响应核验。
> - **[SSH 只读核查/历史执行报告]**：来自 Batch F 期间对 Azure 生产服务器（`csyfreemachine` / `20.78.103.30`）的只读检查与发布演练记录（详见 [`../progress.md`](../progress.md)）。
> - **[尚待确认]**：涉及 OpenAI Codex 网页端、Codex CLI 与 **Codex Sites** 的具体托管配置、环境限制与计费策略（详见 [`./CODEX_SITES_MIGRATION.md`](./CODEX_SITES_MIGRATION.md)）。

---

## 目录

- [A. 项目概况（Project Overview）](#a-项目概况project-overview)
- [B. 开发历史与架构决策（Development History & Decisions）](#b-开发历史与架构决策development-history--decisions)
- [C. 代码架构与核心交互机制（Code Architecture & Mechanics）](#c-代码架构与核心交互机制code-architecture--mechanics)
- [D. 作品数据系统与隐私边界（Artwork Data System）](#d-作品数据系统与隐私边界artwork-data-system)
- [E. 视觉与交互设计规范（Visual & Interaction Design System）](#e-视觉与交互设计规范visual--interaction-design-system)
- [F. 环境与生产部署架构（Environments & Azure Deployment）](#f-环境与生产部署架构environments--azure-deployment)
- [G. 安全红线与权限边界（Security Rules & Boundaries）](#g-安全红线与权限边界security-rules--boundaries)
- [H. 当前开发状态与版本对齐（Current State & Version Alignment）](#h-当前开发状态与版本对齐current-state--version-alignment)

---

## A. 项目概况（Project Overview）

### A.1 网站定位、目标受众与核心设计理念
- **网站定位**：**Between Frames** 是一座融合建筑空间光影叙事与器物触感微交互的个人数字艺术馆与摄影档案库，陈列两大核心媒介作品：
  1. **Wing I · AI Art (`ai-art`)**：基于 **NovelAI Diffusion** 创作的生成式插画与氛围建筑/光影作品。
  2. **Wing II · Photography (`photography`)**：个人光学纪实摄影与自然/建筑静物摄影作品。
- **目标受众**：访问者、艺术与摄影同好、技术同行与潜在合作方。网站拒绝做成千篇一律的暗黑风 AI 图库或模板化个人简历，而是提供安静、明亮、有策展秩序的沉浸式观展体验。
- **核心美学标识（已验收定型，严禁推翻）**：
  - **视觉基调**：「奶油白艺术馆（`#F7F3EC`）+ 雾蓝玻璃中庭（`#DCE7F3` / `#DCE7F2`）+ 珍珠白立体画框（`#F8F9FB`）」。
  - **两大设计灵感来源**：
    1. **Tomasz Szmajda 风格（空间递进叙事）**：以光影建筑线条与纵深感组织页面流向（`Entrance 首屏` → `Atrium 中央展厅` → `AI Art 沙龙展翼` / `Photography 横向摄影长廊` → `About 策展人空间`）。
    2. **Justine Soulié 风格（器物触感微交互）**：作品是绝对主角。画框具备三层物理结构（外框珍珠白斜面、内衬象牙白卡纸 Passepartout、晨光微折射玻璃层），支持桌面端悬停 `±4.8°` 3D 倾角、移动端可选陀螺仪 `±4.2°` 空间视差、单击画框 180° 翻转查看背面创作档案、以及点击右上角专属 `Expand` 按钮触发 GSAP `Flip` 原位全屏放大与 `1×–3×` 细节检视。

### A.2 V1.0 已实现的完整功能清单 **[源码/Git 直接验证]**
1. **常驻环境建筑光影背景（[`../../src/components/layout/AmbientArchitecture.tsx`](../../src/components/layout/AmbientArchitecture.tsx)）**：全屏固定（`position: fixed; pointer-events: none`）的雾蓝天光晕染、SVG 拱廊透视细线与晨雾层。
2. **毛玻璃常驻顶栏（[`../../src/components/layout/GalleryHeader.tsx`](../../src/components/layout/GalleryHeader.tsx)）**：
   - 五大展区锚点平滑导航（`Entrance`、`Atrium`、`AI Art`、`Photography`、`Curator · About`）及 `requestAnimationFrame` 节流的滚动高亮（ScrollSpy）。
   - **移动端陀螺仪空间视差开关（`Tilt: Off / Active / Blocked / N/A`）**：默认关闭，仅在用户主动点击时请求设备方向传感器权限。
   - **动效模式切换（`Motion: Active / Reduced`）**：与系统 `prefers-reduced-motion` 及 `localStorage('bf-motion')` 同步，并在 `<html data-motion="...">` 上实时反映。
   - **设计系统样板间开关（`Design Atelier`）**：通过 `React.lazy` 按需加载 [`../../src/components/atelier/DesignSystemShowcase.tsx`](../../src/components/atelier/DesignSystemShowcase.tsx)。
3. **Room 01 · 沉浸式首屏（[`../../src/components/sections/EntranceHero.tsx`](../../src/components/sections/EntranceHero.tsx)）**：
   - 1.35s 晨雾揭幕入场时间轴（滚动、点击或按键可立即平滑跳过，绝不锁死页面滚动）。
   - 桌面端多层阻尼鼠标视差（[`../../src/hooks/usePointerParallax.ts`](../../src/hooks/usePointerParallax.ts)）：远景光晕 `±8px`、建筑细线 `±16px`、代表作画框 `±12px + ±2.5deg`，所有文字标题保持 `0px` 绝对静止。
4. **Room 02 · 中央玻璃中庭（[`../../src/components/sections/AtriumHall.tsx`](../../src/components/sections/AtriumHall.tsx)）**：
   - 基于 `ScrollTrigger (scrub: 0.8)` 的拱廊景深推进过渡。
   - 左右对称的 **Wing I · AI Art** 与 **Wing II · Photography** 立体门户卡片（实时读取已发布作品数量，支持一键平滑滚动进入对应展翼或直接打开门户代表作）。
5. **Room 03 · Wing I — AI Art · NovelAI 沙龙展翼（[`../../src/components/sections/AiArtWing.tsx`](../../src/components/sections/AiArtWing.tsx)）**：
   - 桌面端 12 列非对称错落沙龙网格（绑定作品 `spatialLayout.colSpan` 与 `offsetY`），平板端双列，手机端居中单列。
   - 画幅比例筛选器（`All Formats` + 动态提取实际存在的宽高比，切换筛选后自动调用 `ScrollTrigger.refresh()` 重新计算下方展区偏移）。
6. **Room 04 · Wing II — Photography 摄影典藏长廊（[`../../src/components/sections/PhotographyWing.tsx`](../../src/components/sections/PhotographyWing.tsx)）**：
   - **桌面端（`>= 1024px` 且 `Motion: Active`）**：由 `ScrollTrigger` 纵向滚动驱动横向轨道平移，顶部配备实时页码（`01 / 06`）、作品标题/地点 HUD、快速编号跳转胶囊与 `Prev`/`Next` 按钮。
   - **移动端 / 平板端 / `Motion: Reduced` 模式**：自动切换为原生横向触摸滑动 + CSS `scroll-snap-type: x mandatory` 单张居中吸附走廊，结合 `scrollsnapchange` 事件与 `IntersectionObserver` 实时同步当前页码，且设置 `touch-action: pan-x pan-y` 保证页面上下滑动顺畅。
7. **双面立体画框（[`../../src/components/frame/ArtworkFrame.tsx`](../../src/components/frame/ArtworkFrame.tsx)）**：
   - **正反面统一上沿操作栏（`.frameTopRail`）**：位于画面区域上方外侧（预留真实布局高度 `min-height: 2.35rem`，绝不遮挡作品画面），右侧固定放置内联矢量 `<FrameExpandSvgIcon />` + `Expand` 按钮，翻转前后像素位置 `100%` 重合（`0px` 偏差）。
   - **对称点击 3D 180° 翻转**：单击画框正面翻转至珍珠白背面创作档案卡（展示 NovelAI 参数/Prompt 或摄影故事/EXIF，长文本支持框内独立滚动）；单击背面对称翻回正面，内置拖拽位移、滚动偏移与长按选词复制三重防误触保护。
8. **全屏作品检视器（[`../../src/components/viewer/ArtworkViewer.tsx`](../../src/components/viewer/ArtworkViewer.tsx)）**：
   - 基于原生 `<dialog>` 顶层模态框与 GSAP `Flip` 共享元素过渡（从原画框位置无缝展开，关闭时精确缩回原画框）。
   - 采用 CSS Container Queries（`100cqw` / `100cqh`）最大化利用顶底栏之间的可用视口空间，保持作品原始宽高比。
   - 支持 **1.0× ～ 3.0× 细节缩放与平移**：顶栏缩放按钮、键盘 `+`/`-`/`0`、非被动原生鼠标滚轮/触控板双指缩放、双击切换 `1×`/`2×`、Pointer Capture 越界拖拽平移（带防误触关闭保护）及移动端双指捏合缩放（Pinch-to-Zoom）。
   - 底部配备可折叠的创作档案抽屉（`Toggle Archive Dossier [I]`），支持一键复制公开 Prompt。
9. **Room 05 · 策展人空间与页脚（[`../../src/components/sections/AboutSpace.tsx`](../../src/components/sections/AboutSpace.tsx)、[`../../src/components/layout/GalleryFooter.tsx`](../../src/components/layout/GalleryFooter.tsx)）**：
   - 展示策展理念、AI 插画与光学摄影双媒介创作阐述、珍珠白策展人档案卡、技术工艺矩阵、Phase 2 `Room 06 · Creative Lab` 预告及返回首屏快捷导航。

### A.3 当前演进架构（方案 C：GitHub + Codex + Codex Sites + Azure）与 `AGENTS.md` 对照说明
- **V1.0 历史协作记录保留**：根目录 [`../../AGENTS.md`](../../AGENTS.md) 第 1 节记录了 V1.0（Batch A～F）期间由 Gemini 开发、Claude Opus (`between-frames-reviewer`) 独立审查的历史双 Agent 协作流程，该历史记录予以完整保留。
- **Post-V1.0 方案 C 架构（当前生效）**：
  - **Codex** 接替主要开发与维护职责；
  - **GitHub 私有仓库 (`csycsycsy18/between-frames`)** 保持为唯一权威源码库（SSOT）；
  - **Codex Sites** 仅作为独立测试、预览与功能验收站点（绝不替代正式生产域名）；
  - **Azure Ubuntu 24.04 (`https://csyverse.dev`)** 保持为唯一正式生产站点。

```mermaid
flowchart LR
  GH["GitHub 私有仓库 (唯一权威源码)<br/>csycsycsy18/between-frames"]
  CDX["Codex 开发环境<br/>(分支开发 / 自动化检查 / PR)"]
  SITES["Codex Sites 独立测试站点<br/>(功能预览 / 交互与真机验收)"]
  WSL["本地 WSL2 发布控制端<br/>(/home/csy/projects/personal_website)"]
  AZ["Azure Ubuntu 24.04 生产站点<br/>https://csyverse.dev (Nginx 80/443)"]

  GH <-->|"1. 拉取基线 / 提交分支 PR"| CDX
  CDX -->|"2. 部署测试预览版"| SITES
  SITES -->|"3. 用户验收通过后合并 master"| GH
  GH -->|"4. git pull 同步已验收 master"| WSL
  WSL -->|"5. 用户授权后执行 deploy-azure.sh"| AZ
```

### A.4 技术栈与依赖版本 **[源码直接验证：`../../package.json`]**
- **核心运行时依赖（`dependencies`）**：
  - `react`: `^19.3.1`
  - `react-dom`: `^19.3.1`
  - `gsap`: `^3.15.0`（含内置免费插件 `ScrollTrigger`、`Flip`、`ScrollToPlugin`）
  - `@gsap/react`: `^2.1.2`
- **构建与静态检查工具（`devDependencies`）**：
  - `vite`: `^8.3.5`（使用 Rolldown 内核构建器）
  - `@vitejs/plugin-react`: `^6.1.2`
  - `typescript`: `~5.9.3`
  - `eslint`: `^10.13.0` + `typescript-eslint`: `^8.72.0` + `eslint-plugin-react-hooks`: `^7.1.1`
- **CSS 方案**：原生 **CSS Modules (`*.module.css`)** + 全局 CSS 变量令牌（[`../../src/styles/tokens.css`](../../src/styles/tokens.css)）。**严禁引入 Tailwind CSS、styled-components、Emotion 或 framer-motion**。

### A.5 本地与云容器运行、类型检查、Lint 及构建命令 **[运行/测试直接验证]**
> **环境路径注意**：
> - 在 **Codex Cloud 云容器**中，直接使用容器预装的默认 `PATH`（切勿硬编码 `/home/csy/.nvm/...`）。
> - 在 **本地 WSL2 非交互式终端**中，Node `v24.22.2` 与 npm `11.19.1` 位于 `/home/csy/.nvm/versions/node/v24.22.2/bin`，可使用下方条件判断自动兼容双环境。
> - **注意文件写入副作用**：`npx tsc -b` 会写入 `node_modules/.tmp/tsconfig.app.tsbuildinfo`，`npm run build` 会写入 `dist/`；因此**在第一轮纯只读接管任务中不得运行这些构建命令**，需待获批进入隔离开发验证阶段后再执行。

```bash
# 自适应兼容本地 WSL2 NVM 与 Codex 云容器环境
if [ -d "/home/csy/.nvm/versions/node/v24.22.2/bin" ]; then
  export PATH="/home/csy/.nvm/versions/node/v24.22.2/bin:$PATH"
fi

# 1. 启动本地开发服务器 (默认 http://localhost:5173)
npm run dev

# 2. TypeScript 严格类型检查 (零错误要求，会写入 tsbuildinfo)
npx tsc -b

# 3. ESLint 静态规范与 React Hooks 检查 (零错误零警告要求)
npm run lint

# 4. 生产环境打包构建 (输出至 dist/)
npm run build

# 5. 生产依赖安全漏洞审计 (必须保持 found 0 vulnerabilities)
npm audit --omit=dev
```

---

## B. 开发历史与架构决策（Development History & Decisions）

### B.1 六阶段（Batch A – Batch F）开发历史与 Approved Tag 对照表 **[Git 直接验证]**

| 阶段批次 | 阶段主题与核心成果 | 关键功能提交 SHA | 最终验收 Approved Tag | Tag 指向的目标 Commit SHA |
| :--- | :--- | :--- | :--- | :--- |
| **Baseline** | Vite + React 19 + TS 5.9 初始模板与 `.agents/skills` 归档 | `37cd7b8` | — | `37cd7b8` |
| **Batch A**<br>*(Stage 1.0–1.1)* | 设计令牌 `tokens.css`、字体排版、空间建筑背景、顶栏、珍珠白画框 `ArtworkFrame`（`±4.8°` 悬停倾角）、12 幅 SVG 占位作品与 `DesignSystemShowcase` 样板间 | `8b53880`<br>`3161d61`<br>`3b0bc30` | `batch-a-approved` | `3b0bc30b6eb63566fa0f485a513f78bd8345fcae` (`3b0bc30`) |
| **Batch B**<br>*(Stage 1.2)* | 沉浸式首屏 `EntranceHero`（晨雾揭幕+跳过机制）、多层鼠标视差 `usePointerParallax`、中央展厅 `AtriumHall` 空间推进与滚动导航防冲突修复 | `9ed75a6`<br>`83f18ad`<br>`c579364` | `batch-b-approved` | `c5793640ef05f230f78886ff1cb94675d292bb74` (`c579364`) |
| **Batch C**<br>*(Stage 1.3)* | 动态作品集合（`published`/`order`）+ 背面元数据契约（`aiMeta`/`photoMeta`）、`AiArtWing` 12 列非对称沙龙画廊、`PhotographyWing` 桌面横向 `ScrollTrigger` 长廊 + 手机端横向 `scroll-snap` 长廊 | `3565d7c`<br>`0271745` | `batch-c-approved` | `027174566e29847efb051ddb04854188660cb496` (`0271745`) |
| **Batch D**<br>*(Stage 1.4)* | 双面画框 3D 180° 对称翻转、统一画框上沿操作栏（`.frameTopRail` 移出画面零遮挡）、`ArtworkViewer` 全屏检视器（GSAP `Flip` + `1×–3×` 缩放/拖拽/捏合）、`AboutSpace` 策展人空间与 `GalleryFooter` | `0ea26a3`<br>`e6bd4d6`<br>`253b82a`<br>`7efd2a1` | `batch-d-approved` | `05b8b4e5bff2f71960c3ab764cd2b197dfecf887` (`05b8b4e`) |
| **Batch D Hotfix** | 上线后 Android 真机移动端 3 项独立 Hotfix（消除触摸蓝色高亮、修复快速连点背面翻转锁死、修复移动端顶栏透字与布局右偏）；保留保护分支 `hotfix/mobile-1d18475` | `a7bb5f2`<br>`1d18475` | 分支: `hotfix/mobile-1d18475` | `1d18475` *(代码 `a7bb5f2`)* |
| **Batch E**<br>*(Stage 1.5)* | 替换正反面 `Expand` 为内联矢量 `<svg>`、全站 7 视口（`360px`–`1440px`）响应式与安全区校准、移动端可选陀螺仪空间视差 `useGyroscopeParallax`、`React.lazy` + Vendor 拆包与 `CLS = 0.0000` 优化、重写 `README.md` | `1a18c05`<br>`8c8a725` | `batch-e-approved` | `1a18c05725f93c92446b4d2b1d33e488099fec50` (`1a18c05`，对应线上 `batch-e-1a18c05`) |
| **Batch F**<br>*(Stage 1.6 / V1.0)* | Azure 只读环境调查、编写 `scripts/deploy-azure.sh` 与 `scripts/rollback-azure.sh`（`flock` + `mv -Tf` 原子切换）、Nginx 三级缓存配置 `scripts/nginx-between-frames.conf`、线上发布 `batch-e-1a18c05` 与回滚演练、V1.0 最终归档 | `e452098`<br>`c5d834d`<br>`bb44c84` | `batch-f-approved` | `bb44c84004f5afbdfae3a869f09be558592c57bd` (`bb44c84`) |

### B.2 历史重要架构决策与已解决的关键 Bug（切勿回退或重蹈覆辙）
1. **为什么画框正反面切换采用「直接单击画框主体对称翻转」+「上沿操作栏 `.frameTopRail` 独立 `Expand` 按钮」？（Batch D `e6bd4d6` & `7efd2a1`）**
   - **早期问题**：最初在正面图片右上角绝对定位覆盖 `Expand` 按钮，背面放在标题栏，且在正面/背面额外放置了专用 Flip 按钮。用户指出两大缺陷：① 工具按钮直接压在艺术作品画面上破坏观感；② 翻转前后 `Expand` 按钮位置跳变，交互割裂。
   - **已定型方案**：
     - 在画框外框（`.outerBevelFrame`）内部顶沿建立真实占据布局高度（`min-height: 2.35rem`）的 `.frameTopRail`，将 `Expand` 按钮移出图片区域（`.canvasViewport` 100% 纯净无遮挡），且正反面 `.frameTopRail` 的位置、高度、内边距、按钮尺寸完全一致（翻转前后坐标差为 `0px`）。
     - 移除所有冗余的专用翻面按钮：单击正面翻到背面，单击背面翻回正面；点击右上角 `Expand`（`event.stopPropagation()`）专门打开全屏 `ArtworkViewer`。
2. **为什么移除了翻转动画期间的 `isFlippingRef` 阻塞锁，并增加了 `< 420ms` 短按选词清理？（移动端 Hotfix `a7bb5f2`）**
   - **早期问题**：在 Android Chrome 真机上快速连续点击画框正反面时，长达 `0.68s` 的 `isFlippingRef` 布尔锁会吞掉反向点击，且快速连点会触发移动端浏览器默认的「双击自动选中背面文字」，导致 `window.getSelection()` 非空判断永久阻止背面翻回正面（背面锁死）。
   - **已定型方案**：
     - 仅保留 `45ms` 的合成重复事件去重（`lastFlipTimeRef`），翻转动画使用 GSAP `overwrite: true`（`0.58s power3.out`），允许用户在翻转途中随时点击立即平滑反向翻回。
     - 背面点击保护（[`../../src/components/frame/ArtworkFrame.tsx`](../../src/components/frame/ArtworkFrame.tsx) 第 231–265 行 `handleBackSurfaceClick`）区分**长按选词**（按压时长 `>= 420ms`）与**快速短按**（`< 420ms`）：长按选中 Prompt 文字时保留选区不翻面，而短按点击即使触发了浏览器双击选词也会自动清除选区并可靠翻回正面。
3. **为什么移动端会出现触摸蓝色高亮块与页面整体偏右？（移动端 Hotfix `a7bb5f2`）**
   - **原因与已定型修复**：
     - Android Chrome 对带 `role="button"` / `tabIndex={0}` 的大面积容器默认渲染半透明蓝色 `-webkit-tap-highlight-color`，且触屏点击触发了容器 `:focus`。已在 [`../../src/index.css`](../../src/index.css) 与 [`../../src/components/frame/ArtworkFrame.module.css`](../../src/components/frame/ArtworkFrame.module.css) 中显式设置 `-webkit-tap-highlight-color: transparent`，且仅在纯键盘触发（`viaKeyboard === true`）时调用 `.focus()`，同时保留背面文字区域的 `user-select: text` 可复制能力。
     - 页面偏右是因为全局 `html { scrollbar-gutter: stable; }` 在移动端预留了右侧滚动条槽位，且 `AiArtWing.module.css` 在 `< 768px` 下未重置高优先级的非对称列偏移规则。已将 `scrollbar-gutter: stable` 限定在 `@media (min-width: 1024px)`，并在移动端强制重置沙龙网格 `grid-column: 1 / -1 !important` 与 `padding-left: 0`。
4. **为什么 `App.tsx` 的点击导航使用 `getLayoutOffsetTop()` 而不是 `getBoundingClientRect()`？（Batch B `83f18ad`）**
   - **原因**：`AtriumHall` 等展区在 `ScrollTrigger` 滚动过程中会施加临时的 `transform: translateY(...) scale(...)`；若使用 `getBoundingClientRect()` 计算滚动目标位置，会把瞬时动画变换计入文档高度，导致点击导航定位不准。[`../../src/App.tsx`](../../src/App.tsx) 第 42–50 行的 `getLayoutOffsetTop()` 沿 `offsetParent` 累加静态 `offsetTop`，不受 CSS Transform 干扰。
5. **为什么 `ArtworkViewer` 使用 `<dialog>` + `html:has(dialog:modal)` 而不是用 JS 修改 `document.body.style.overflow = 'hidden'`？（Batch D `253b82a`）**
   - **原因**：在 GSAP `ScrollTrigger` 页面中，直接通过 JS 切换 `body.style.overflow` 会在打开/关闭弹窗瞬间改变视口滚动条宽度并触发 `ScrollTrigger` 重算，导致背景横向长廊跳动。使用原生 `<dialog>` 配合 [`../../src/index.css`](../../src/index.css) 中的 `html:has(dialog:modal) { overflow: hidden; scrollbar-gutter: stable; }` 可在不触发 `ScrollTrigger` 布局跳动的前提下锁定背景滚动。

---

## C. 代码架构与核心交互机制（Code Architecture & Mechanics）

### C.1 项目目录树与模块职责 **[源码直接验证]**

```text
between-frames/
├── AGENTS.md                        # 项目长期架构约束、视觉标准、协作与安全红线规则
├── implementation_plan.md           # V1.0 六阶段 (Batch A–F) 完整架构设计与验收规范
├── README.md                        # 项目工程说明、本地运行、作品配置与 Azure 部署手册
├── index.html                       # HTML 入口：viewport-fit=cover、Google Fonts 异步非阻塞加载
├── package.json                     # 依赖声明与 npm scripts (dev / build / lint / preview)
├── vite.config.ts                   # Vite 构建配置：manualChunks 拆分 react-vendor 与 gsap-vendor
├── tsconfig.json / tsconfig.app.json# TypeScript 严格模式配置 (verbatimModuleSyntax, erasableSyntaxOnly)
├── docs/
│   ├── progress.md                  # 阶段进度、提交历史、Tag 台账与验收记录主控台
│   └── handover/                    # [本目录] Codex 正式接管交接文档集 (4 份核心文档)
├── scripts/
│   ├── deploy-azure.sh              # 本地构建校验、SHA256SUMS、上传与远程 flock + mv -Tf 原子发布脚本
│   ├── rollback-azure.sh            # 远程历史版本查看 (--list) 与 flock + mv -Tf 秒级原子回滚脚本
│   └── nginx-between-frames.conf    # 线上 /etc/nginx/sites-available/between-frames 标准配置模板
├── public/
│   ├── favicon.svg / icons.svg      # 站点图标资源
│   └── artworks/
│       └── placeholders/            # 12 幅晨雾建筑/光影 SVG 占位艺术图 (6 幅 AI Art + 6 幅 Photography)
└── src/
    ├── main.tsx                     # 应用引导入口：一次性注册 GSAP 插件 (useGSAP, ScrollTrigger, Flip, ScrollToPlugin)
    ├── App.tsx / App.module.css     # 顶层状态编排：展区串联、滚动导航、ScrollSpy、陀螺仪控制器与 ArtworkViewer
    ├── index.css                    # 全局基础重置、高对比 :focus-visible、模态框滚动锁与触摸高亮抑制
    ├── styles/
    │   ├── tokens.css               # 全局设计令牌：色彩、字体、间距、阴影、圆角与响应式 --header-height
    │   └── animations.css           # 全局缓动变量、环境光晕关键帧与 data-motion="reduced" 降级规则
    ├── types/
    │   └── gallery.ts               # 核心类型定义：ArtworkItem、AiArtworkMeta、PhotoArtworkMeta、CuratorProfile
    ├── data/
    │   ├── artworks.ts              # 作品集合数据源 (ARTWORKS_COLLECTION) 与动态查询/排序选择器函数
    │   └── profile.ts               # 策展人个人档案、双媒介自述、技术栈与联系入口配置 (CURATOR_PROFILE)
    ├── utils/
    │   └── imageAssets.ts           # resolveArtworkArchive 零虚构背面档案解析器 + preloadArtworkNeighbors 预加载器
    ├── hooks/
    │   ├── useReducedMotion.ts      # 系统 prefers-reduced-motion 监听 + 用户手动切换 + localStorage 持久化
    │   ├── usePointerParallax.ts    # 桌面端首屏多层阻尼鼠标视差 Hook (gsap.quickTo)
    │   ├── useGyroscopeParallax.ts  # 移动端可选陀螺仪空间视差单例协调器与画框订阅 Hook
    │   └── useArtworkNavigation.ts  # 动态作品集合上下张导航、URL Hash (#artwork=id) 同步与最近画框锚点定位
    └── components/
        ├── layout/
        │   ├── AmbientArchitecture.tsx (+ .module.css) # 全屏固定晨雾天光与建筑拱线背景层
        │   ├── GalleryHeader.tsx (+ .module.css)       # 顶部毛玻璃导航栏、陀螺仪开关、动效开关与样板间入口
        │   └── GalleryFooter.tsx (+ .module.css)       # 展馆页脚、五大展区快速跳转与返回首屏控制
        ├── frame/
        │   └── ArtworkFrame.tsx (+ .module.css)        # 核心三层珍珠白立体画框：悬停/陀螺仪倾角、上沿操作栏、3D 翻转与背面档案卡
        ├── sections/
        │   ├── EntranceHero.tsx (+ .module.css)        # Room 01：沉浸式首屏、晨雾揭幕动画与主代表作展示
        │   ├── AtriumHall.tsx (+ .module.css)          # Room 02：中央玻璃中庭、ScrollTrigger 景深推进与双展翼门户
        │   ├── AiArtWing.tsx (+ .module.css)           # Room 03：Wing I · AI Art 12 列非对称沙龙网格与比例筛选器
        │   ├── PhotographyWing.tsx (+ .module.css)     # Room 04：Wing II · Photography 桌面横向长廊 / 手机端触控吸附长廊
        │   └── AboutSpace.tsx (+ .module.css)          # Room 05：策展人空间、双媒介对话、档案卡与 Phase 2 预告
        ├── viewer/
        │   └── ArtworkViewer.tsx (+ .module.css)       # 全屏作品检视器：GSAP Flip 过渡、1×–3× 缩放平移、双指捏合与档案抽屉
        └── atelier/
            └── DesignSystemShowcase.tsx (+ .module.css)# 按需懒加载的视觉设计系统与画框材质交互样板间
```

### C.2 React 组件层级与数据流关系
```mermaid
flowchart TD
  Main["src/main.tsx<br/>gsap.registerPlugin(useGSAP, ScrollTrigger, Flip, ScrollToPlugin)"] --> App["src/App.tsx"]
  App --> Hooks["顶层 Hooks<br/>useReducedMotion / useArtworkNavigation / useGyroscopeController"]
  App --> Ambient["AmbientArchitecture<br/>(全屏背景光影层)"]
  App --> Header["GalleryHeader<br/>(导航 / Tilt 开关 / Motion 开关 / Atelier 开关)"]
  App --> MainFlow["主展馆空间流 (<main>)"]
  App --> LazyAtelier["LazyDesignSystemShowcase<br/>(React.lazy 按需加载样板间)"]
  App --> Viewer["ArtworkViewer<br/>(全局唯一 <dialog> 全屏检视器)"]
  App --> Footer["GalleryFooter"]

  MainFlow --> R1["EntranceHero (#entrance)"]
  MainFlow --> R2["AtriumHall (#atrium)"]
  MainFlow --> R3["AiArtWing (#ai-art)"]
  MainFlow --> R4["PhotographyWing (#photography)"]
  MainFlow --> R5["AboutSpace (#about)"]

  R1 --> AF["ArtworkFrame (双面 3D 画框)"]
  R2 --> AF
  R3 --> AF
  R4 --> AF
```

### C.3 双面画框 3D 翻转与 GSAP `Flip` 无畸变解耦机制（[`../../src/components/frame/ArtworkFrame.tsx`](../../src/components/frame/ArtworkFrame.tsx)）
为了同时实现「悬停/陀螺仪 `±4.8°` 3D 倾角」、「正反面 `rotateY(180deg)` 3D 翻转」与「点击 `Expand` 时 GSAP `Flip` 全屏展开无 3D 矩阵投影畸变」，`ArtworkFrame` 设计了严格的四层嵌套 DOM 结构：
1. **第 1 层（外层非旋转几何锚点 `.frameViewportAnchor`，[`ArtworkFrame.tsx`](../../src/components/frame/ArtworkFrame.tsx) 第 674–686 行）**：
   - 绑定 `ref={outerAnchorRef}` 与 `data-artwork-frame-id={artwork.id}`。
   - **关键原理**：该层永远不施加任何 `rotateX` / `rotateY` 变换。当打开或关闭 `ArtworkViewer` 时，[`../../src/hooks/useArtworkNavigation.ts`](../../src/hooks/useArtworkNavigation.ts) 将 `data-flip-id` 临时挂载在这层非旋转容器上，从而保证 `Flip.getState()` 测量到的始终是正立的 2D 边界矩形，彻底避免画框处于背面 `180°` 或倾角状态时触发全屏展开产生翻转扭曲。
2. **第 2 层（透视舞台 `.perspectiveStage`）**：设置 `perspective: 1400px`。
3. **第 3 层（悬停/陀螺仪微倾角层 `.hoverTiltStage`，`ref={hoverTiltStageRef}`）**：
   - 仅负责桌面端鼠标悬停（`±4.8deg`）或移动端陀螺仪（`±4.2deg`）的微倾角变换。
   - 当 `isFlipped === true`（画框翻至背面）时，[`ArtworkFrame.tsx`](../../src/components/frame/ArtworkFrame.tsx) 第 291–332 行 `useGSAP` 立即暂停悬停与陀螺仪输入，并将 `hoverTiltStageRef` 平滑归零（`rotationX: 0, rotationY: 0, y: 0`），保证背面档案文字平稳易读。
4. **第 4 层（180° 翻转转子 `.frameFlipper`，`ref={flipperRef}`）**：
   - 设置 `transform-style: preserve-3d`。
   - 内含正面 `.frontFace`（`rotateY(0deg)`）与背面 `.backFace`（CSS 初始设置 `transform: rotateY(180deg)`），两面均设置 `backface-visibility: hidden`。
   - 点击翻面时，GSAP 将 `.frameFlipper` 旋转至 `rotateY(180deg)`，此时背面叠加 `180° + 180° = 360°`，因此**背面文字完全正立清晰，绝不会发生镜像反字**。
   - 非当前可见面同时绑定 HTML 原生 `inert={true}` 与 `aria-hidden="true"`，防止 Tab 键聚焦到背面隐藏控件。

### C.4 全屏检视器 `ArtworkViewer` 机制（[`../../src/components/viewer/ArtworkViewer.tsx`](../../src/components/viewer/ArtworkViewer.tsx)）
1. **外层 GSAP `Flip` 布局过渡 vs 内层 `1×–3×` 细节缩放职责分离**：
   - 外层 `.viewerStageFrame`（`ref={viewerFrameRef}`）负责与画廊原画框 `.frameViewportAnchor` 进行 `Flip.from()`（打开）与 `Flip.fit()`（关闭）共享元素过渡。
   - 内层 `.viewerImageViewport`（`ref={viewportRef}`）结合 CSS Container Queries（`width: min(calc(100cqw - 24px), calc((100cqh - 24px) * var(--viewer-aspect-num)))`）自动计算在顶栏与底栏之间能容纳的最大画幅尺寸；其内部的 `.viewerZoomCanvas` 通过 `transform: translate3d(panX, panY, 0) scale(zoomScale)` 实现 `1.0×` 至 `3.0×` 的无损细节放大。
   - **高倍率清晰度保护**：`.viewerZoomCanvas` 默认不挂载 `will-change: transform`（仅在拖拽 `data-dragging="true"` 或双指捏合 `data-pinching="true"` 进行途中临时添加），防止浏览器将 `1×` 纹理栅格化缓存后导致 `2×–3×` 放大模糊。
2. **切换上下张或关闭前的归零协调**：
   - 当切换 `Prev` / `Next` 或请求关闭查看器时，立即将 `zoomScale` 重置为 `1`、`panOffset` 重置为 `{ x: 0, y: 0 }`，确保 `Flip.fit()` 缩回原画框时比例精确对齐。

### C.5 移动端陀螺仪空间视差机制（[`../../src/hooks/useGyroscopeParallax.ts`](../../src/hooks/useGyroscopeParallax.ts)）
1. **零第三方依赖与状态机（`GYROSCOPE_STATUS`）**：
   - `off`（默认关闭） / `active`（已开启并监听传感器） / `denied`（权限被拒绝或非 HTTPS 环境） / `unsupported`（设备无陀螺仪或 `1400ms` 内未收到有效数值样本）。
2. **显式手势授权（iOS 13+ 兼容）**：
   - 仅在用户点击顶栏 `Tilt` 按钮触发 `requestAndEnableGyroscope()`（第 313–354 行）时，检测并调用 `DeviceOrientationEvent.requestPermission()`。
3. **桌面端 Chromium 空事件防误判（`handleDeviceOrientation` 第 119–147 行）**：
   - 桌面端 Chrome 在注册 `deviceorientation` 监听器时会立即派发一次 `{ beta: null, gamma: null }` 事件。代码显式忽略 `null`/`NaN` 事件，仅当 `1400ms` 超时定时器触发且期间从未收到有效数值样本（`!hasReceivedNumericSensorSample`）时才切换为 `unsupported`，从而既能在无传感器桌面浏览器上优雅降级为 `Tilt: N/A`，又完全兼容 Chrome DevTools Sensors 面板仿真。
4. **姿态校准、死区、低通滤波与单例 `IntersectionObserver`**：
   - 开启瞬间或屏幕旋转（`orientationchange`）时采集当前握持角作为 `(baseTiltX, baseTiltY)`；当握持姿态偏移超过 `±24°` 时以 `0.04` 系数缓慢自适应漂移。
   - 经过 `±1.1°` 死区（`applyDeadzone` 第 113–118 行）与 `0.22` 指数移动平均低通滤波后，仅通知 `visibleSubscriberIds`（视口内可见且未翻转的画框）调用 `gsap.quickTo` 更新 `rotateX` / `rotateY`（最大 `±4.2deg`），全程零 React 状态重渲染。

### C.6 Reduced Motion 适配与代码拆包策略
- **动效降级（[`../../src/hooks/useReducedMotion.ts`](../../src/hooks/useReducedMotion.ts)）**：
  - 同时响应系统 `prefers-reduced-motion: reduce` 与顶栏按钮切换（持久化至 `localStorage.getItem('bf-motion')`），在 `document.documentElement` 设置 `data-motion="reduced"` 或 `"active"`。
  - 在 `Reduced` 模式下：禁用首屏鼠标视差、禁用画框悬停倾角与陀螺仪视差、画框正反面切换改为无 3D 旋转的透明度切换、`PhotographyWing` 自动切换为原生 `scroll-snap` 走廊、`ArtworkViewer` 省略 `Flip` 位移直接淡入淡出。
- **构建拆包策略（[`../../vite.config.ts`](../../vite.config.ts) & [`../../src/App.tsx`](../../src/App.tsx)）**：
  - `manualChunks` 将 `node_modules/react*` 拆为 `react-vendor`（`gzip: 65.85 kB`），将 `node_modules/gsap*` 拆为 `gsap-vendor`（`gzip: 57.53 kB`），使业务主包 `index-*.js` 保持在 **`125.94 kB` (`gzip: 36.77 kB`)**。
  - `DesignSystemShowcase` 通过 `React.lazy` 独立拆包（`gzip: 4.20 kB` JS + `2.20 kB` CSS），默认浏览画廊时不加载。

---

## D. 作品数据系统与隐私边界（Artwork Data System）

### D.1 核心数据文件与类型契约
- **类型定义**：[`../../src/types/gallery.ts`](../../src/types/gallery.ts)
- **作品集合数据源**：[`../../src/data/artworks.ts`](../../src/data/artworks.ts)（导出 `ARTWORKS_COLLECTION` 及辅助选择器 `getPublishedArtworks()`、`getPublishedArtworksByCategory()`、`resolveArtworkSpatialLayout()`）
- **策展人个人资料**：[`../../src/data/profile.ts`](../../src/data/profile.ts)（导出 `CURATOR_PROFILE`）
- **背面档案解析器**：[`../../src/utils/imageAssets.ts`](../../src/utils/imageAssets.ts)（导出 `resolveArtworkArchive()`）

### D.2 `ArtworkItem`、`AiArtworkMeta` 与 `PhotoArtworkMeta` 字段说明
1. **通用必填字段（`ArtworkItem`）**：
   - `id`: 全局唯一稳定字符串（如 `'ai-01'`、`'photo-01'`）。**注意**：调整排序时请修改 `order` 字段，切勿频繁更改已公开作品的 `id`（因为 URL Hash 深度链接 `#artwork=<id>` 依赖 `id`）。
   - `catalogNumber`: 展品档案编号（如 `'ARC · I-01'`、`'PHO · II-01'`）。
   - `title` / `subtitle` / `description`: 作品主标题、副标题与策展说明。
   - `category`: `ARTWORK_CATEGORIES.AI_ART` (`'ai-art'`) 或 `ARTWORK_CATEGORIES.PHOTOGRAPHY` (`'photography'`)。
   - `aspectRatio`: `'3:4' | '4:5' | '1:1' | '16:9' | '3:2' | '2:3'`。
   - `frameVariant`:
     - `FRAME_VARIANTS.HERO_MUSEUM` (`'hero-museum'`)：首屏主代表作宽卡纸画框。
     - `FRAME_VARIANTS.SALON_COMPACT` (`'salon-compact'`)：AI Art 展区紧凑卡纸画框。
     - `FRAME_VARIANTS.COLLECTOR_MAT` (`'collector-mat'`)：Photography 展区留白典藏卡纸画框。
   - `isPlaceholder`: 布尔值。当前 12 幅晨雾 SVG 占位图全部为 `true`；**导入真实作品时必须设为 `false`**（设为 `false` 后画框顶部栏将展示正式作品型号/规格徽章而非 `Placeholder · {aspectRatio}`）。
   - `image`: `{ display, full, srcSet?, width, height, dominantTint, alt? }`。**必须准确填写图片真实的像素 `width` 与 `height`**，画框通过内联 `aspect-ratio: ${width} / ${height}` 在图片解码前锁定容器几何尺寸，确保 `CLS = 0`。
2. **动态集合控制与空间排布可选字段**：
   - `published?: boolean`：默认为 `true`；设为 `false` 可一键隐藏作品（无需删除数据条目）。
   - `order?: number`：展区内排序权重，数字越小越靠前（如 `10, 20, 30`）。
   - `featuredInEntrance?: boolean`：设为 `true` 指定为首屏代表作。
   - `featuredInAtrium?: boolean`：设为 `true` 指定为中央展厅对应展翼门户的代表作。
   - `spatialLayout?: { colSpan: 'compact' | 'medium' | 'wide' | 'hero', offsetY: 'none' | 'up-sm' | 'down-sm' | 'down-md', depthLayer: 1 | 2 | 3 }`：控制 `AiArtWing` 12 列网格中的列跨度与垂直错落偏移；若省略，`resolveArtworkSpatialLayout()` 会根据作品宽高比与序号自动推导均衡排布。
3. **AI Art 背面元数据（`aiMeta?: AiArtworkMeta`，全部子字段可选）**：
   - `generator`（如 `'NovelAI Diffusion'`）、`model`（如 `'NAI Diffusion V4 Curated'`）、`themeTag`、`aspectSpec`、`prompt`、`negativePrompt`、`publicPromptVisible`（设为 `false` 时隐藏 Prompt 并显示策展人归档说明，如示例 `ai-05`）、`seed`、`steps`、`sampler`、`cfgScale`、`generatedAt`、`curatorNote`。
4. **Photography 背面元数据（`photoMeta?: PhotoArtworkMeta`，全部子字段可选）**：
   - `capturedAt`、`location`（仅填公开城市/区域/景点名）、`story`、`camera`、`lens`、`focalLength`、`aperture`、`shutterSpeed`、`iso`、`lensOrFocal`、`photographerNote`。

### D.3 图片资源目录规范与元数据隐私红线
- **静态资源目录**：
  - 占位测试图位于 `public/artworks/placeholders/*.svg`。
  - 正式作品建议存放于：
    - `public/artworks/ai/`（如 `ai-01-display.webp` 用于画廊列表，`ai-01-full.webp` 或 `.jpg` 用于全屏检视器高清查看）
    - `public/artworks/photography/`（如 `photo-01-display.webp` 与 `photo-01-full.webp`）
- **核心隐私边界（重要红线）**：
  - [`../../src/data/artworks.ts`](../../src/data/artworks.ts) 会被打包进前端 JS Bundle。`publicPromptVisible: false` 仅控制前端 UI 不渲染 Prompt，**绝不能将真正需要保密的私人未公开 Prompt、私人笔记或照片原始精确 GPS 经纬度写入 `src/data/artworks.ts` 或保留在图片 EXIF 中**！导入真实摄影作品前必须剥离图片文件中的原始 GPS EXIF 标签。
  - **零虚构原则**：当真实作品缺少某项参数（如未知快门速度或未记录 Seed）时，直接省略该字段即可，[`../../src/utils/imageAssets.ts`](../../src/utils/imageAssets.ts) 第 75–216 行的 `resolveArtworkArchive()` 会自动跳过空字段或展示得体的展览归档说明，严禁编造虚假 EXIF 或生成参数。

---

## E. 视觉与交互设计规范（Visual & Interaction Design System）

### E.1 标准色彩令牌（[`../../src/styles/tokens.css`](../../src/styles/tokens.css)）
所有组件样式必须引用 `tokens.css` 中的 CSS 变量，严禁散落硬编码色值：
- **画布与画框表面**：
  - `--bg-cream-canvas: #F7F3EC`（艺术馆主背景）
  - `--bg-warm-ivory: #F3EEE6`（次级建筑景深层与卡纸底色）
  - `--bg-pearl-surface: #F8F9FB`（珍珠白画框外框与高光表面）
- **空间雾蓝与天光**：
  - `--space-mist-blue: #DCE7F2`（晨雾天光）
  - `--space-pale-sky: #EAF2F8`（玻璃穹顶折射色）
  - `--space-soft-fog: #C9D7E6`（远景建筑轮廓色）
- **文字与结构细线（符合 WCAG AA/AAA 对比度）**：
  - `--text-charcoal: #2F3440`（主标题与正文，AAA 级）
  - `--text-warm-gray: #5E6573`（副标题与策展说明，AA 级）
  - `--text-stone-subtle: #5B6270`（墓志铭标签与辅助编号，小字号对比度 `>= 4.5:1`）
  - `--line-architectural: rgba(47, 52, 64, 0.09)`（1px 建筑结构细线）
- **展翼点缀色与高对比键盘焦点**：
  - `--accent-silver-blue: #9DB8D3`（AI Art 展翼装饰色）
  - `--accent-pale-gold: #D8C7A6`（Photography 展翼装饰色）
  - `--accent-active-ink: #3B495E`（交互激活态与全局 `:focus-visible` 高对比深色焦点环）

### E.2 字体系统与数字排版规范
- **衬线展示字体（`--font-display`）**：`'Cormorant Garamond', Georgia, serif`（用于主标题、展厅标题、作品名称）。
- **无衬线正文字体（`--font-sans`）**：`'Plus Jakarta Sans', 'Noto Sans SC', 'PingFang SC', sans-serif`（用于导航、策展正文、参数卡片）。
- **数字排版纪律**：所有编号（`01 / 06`）、日期、比例、EXIF 与 Seed 参数统一在 `--font-sans` 上应用 `font-variant-numeric: tabular-nums`，不使用生硬的代码等宽字体破坏艺术馆调性。

### E.3 响应式断点与已验收定型的交互决定（维护时严禁随意更改）
- **响应式断点体系**：
  - `>= 1024px`（桌面端）：启用鼠标多层视差、画框悬停 `±4.8°` 3D 倾角、AI Art 12 列非对称沙龙网格、Photography `ScrollTrigger` 横向长廊；顶栏高度 `--header-height: 4.5rem`。
  - `768px – 1023px`（平板端）：AI Art 双列网格，Photography 原生横向 `scroll-snap` 触控长廊；`--header-height: 5.25rem`。
  - `<= 767px` / `<= 640px`（手机端）：AI Art 单列居中网格，Photography 原生横向 `scroll-snap` 触控长廊，顶栏紧凑双行磨砂布局（高度约 `79.6px`，`--header-height: 4.9rem`）。
- **已由用户正式验收定型的设计决定（不可擅自回退）**：
  1. 桌面端画框悬停最大 3D 倾角固定为 **`±4.8deg`**，移动端陀螺仪最大倾角固定为 **`±4.2deg`**。
  2. 所有文字层在鼠标视差与陀螺仪视差中必须保持 **`0px` 绝对静止**。
  3. 画框 `Expand` 按钮必须固定在画框上沿操作栏 `.frameTopRail` 右侧（图片外部），使用内联矢量 `<FrameExpandSvgIcon />`，正反面位置、尺寸、样式必须 100% 一致。
  4. 画框正反面采用直接单击对称翻转（无额外 Flip 按钮），且背面必须保留长按选词复制 Prompt/故事与框内滚动防误触机制。

---

## F. 环境与生产部署架构（Environments & Azure Deployment）

### F.1 本地 WSL2 开发与发布控制环境 **[运行直接验证]**
- **操作系统**：WSL2 Ubuntu Linux
- **项目工作区**：`/home/csy/projects/personal_website`
- **Node / npm 路径**：`/home/csy/.nvm/versions/node/v24.22.2/bin`（Node `v24.22.2`, npm `11.19.1`）
- **Azure SSH 认证方式**：WSL2 本地 `~/.ssh/azure-vps-key`（权限 `0600`，免密登录 `azureuser@20.78.103.30`）。

### F.2 GitHub 私有仓库与分支/标签策略 **[Git 直接验证]**
- **唯一权威源码仓库（`origin`）**：`https://github.com/csycsycsy18/between-frames.git`（私有仓库）
- **主分支**：`master`（跟踪 `origin/master`，当前 `HEAD` 为 `bb44c84`）
- **历史保护分支**：`hotfix/mobile-1d18475`（指向 `1d18475`）
- **阶段验收标签**：`batch-a-approved`、`batch-b-approved`、`batch-c-approved`、`batch-d-approved`、`batch-e-approved`、`batch-f-approved` 均已创建并推送至 `origin`。

### F.3 Azure Ubuntu 24.04 生产环境架构 **[SSH 只读核查 & 公网验证]**
- **云主机信息**：Microsoft Azure VM，主机名 `csyfreemachine`，公网 IP `20.78.103.30`，系统 `Ubuntu 24.04.5 LTS (Noble Numbat)`，内核 `Linux 7.0.0-1017-azure`。
- **硬件资源硬约束（核心红线）**：
  - 物理内存仅 **`836 MiB`**（可用约 `527 MiB`），Swap `2047 MiB`；磁盘总计 `61G`（可用 `55G`）。
  - **严禁在 Azure 服务器上运行 `npm install`、`npm ci`、`npx tsc` 或 `vite build`**，否则极易触发内存耗尽（OOM）导致整机卡死并中断代理服务。所有构建必须 100% 在本地 WSL2（或 CI）完成后仅上传静态产物。
- **端口与服务严格隔离**：
  - **Nginx (`1.24.0`)**：监听 TCP `80`（IPv4/IPv6 HTTP 301 重定向至 HTTPS）与 `443`（IPv4/IPv6 HTTPS/TLS），托管正式域名 [`https://csyverse.dev`](https://csyverse.dev) 与 [`https://www.csyverse.dev`](https://www.csyverse.dev)。
  - **`sing-box` 代理服务**：独立监听 TCP **`8443`**（`MainPID=1057401`）。**注意**：早期设计文档曾设想「`sing-box` 占用 443、Nginx 监听 80」，但实际生产环境早已由用户将 `sing-box` 迁移至 `8443` 并由 Nginx 接管 `80/443`。**严禁触碰、修改、停止或重启 `sing-box` 服务，也严禁将其改回 443**。
- **TLS 证书与自动续期**：
  - Let's Encrypt / Certbot ECDSA 证书（`/etc/letsencrypt/live/csyverse.dev/fullchain.pem`），涵盖 `csyverse.dev` 与 `www.csyverse.dev`。
  - 系统 `certbot.timer` 处于 `active` 状态（每 12 小时自动检查续期），并已通过 `sudo certbot renew --dry-run` 验证。

### F.4 版本目录结构与 `flock` + `mv -Tf` 原子发布/回滚机制 **[SSH 只读核查]**
线上静态站点根目录为 `/var/www/between-frames`：
```text
/var/www/between-frames/
├── releases/
│   ├── batch-d-05b8b4e/      # Batch D 稳定验收版 (保留)
│   ├── hotfix-1d18475/       # Batch D 移动端真机 Hotfix 版 (保留)
│   └── batch-e-1a18c05/      # 当前线上运行版本 (含 .release-meta.json 与 SHA256SUMS)
├── current -> /var/www/between-frames/releases/batch-e-1a18c05
└── deploy-history.log        # 每次发布与回滚的审计日志
```
- **为什么不使用 `ln -sfn` 而必须使用 `flock` + 同目录临时软链接 + `mv -Tf`？**
  - `ln -sfn` 在底层先执行 `unlink("current")` 再执行 `symlink(...)`，中间存在短暂微秒级窗口导致 `/var/www/between-frames/current` 不存在，高并发请求下会造成 Nginx 瞬时 404。
  - [`../../scripts/deploy-azure.sh`](../../scripts/deploy-azure.sh) 与 [`../../scripts/rollback-azure.sh`](../../scripts/rollback-azure.sh) 统一先获取 `/var/lock/between-frames-deploy.lock` 排他锁（`flock -n 9`），在同一父目录下创建临时软链接 `/var/www/between-frames/.current.tmp.$$`，再通过 `sudo mv -Tf` 调用内核原子 `rename(2)` 系统调用瞬时替换 `current`，实现真正的零中断切换。
- **标准发布与回滚命令（仅在本地 WSL2 获批后执行，参数与脚本真实实现严格一致）**：
  ```bash
  # 1. 干跑预检（本地构建打包 + 远程只读检查，不上传不切换）
  ./scripts/deploy-azure.sh --release-id <release-id> --dry-run

  # 2. 正式一键构建、校验、上传与原子发布（需获用户明确授权）
  ./scripts/deploy-azure.sh --release-id <release-id> --stage <stage-label> --approval <status>

  # 3. 查看线上所有保留版本与发布审计日志
  ./scripts/rollback-azure.sh --list

  # 4. 秒级原子回滚至指定历史版本（自动校验首页、静态资源与 sing-box 8443 状态）
  ./scripts/rollback-azure.sh hotfix-1d18475
  ```
- **Nginx 三级缓存策略（[`../../scripts/nginx-between-frames.conf`](../../scripts/nginx-between-frames.conf) → `/etc/nginx/sites-available/between-frames`）**：
  - 修改 Nginx 配置前必须先备份至 `/etc/nginx/backups/`（已有备份 `/etc/nginx/backups/between-frames.20261107-092141.bak`）。
  - 为避免输出重复的 `Cache-Control` 响应头，配置中**不混用 `expires` 与 `add_header Cache-Control`**，且在每个定义了 `add_header` 的 `location` 块中显式重复三条安全响应头（`X-Frame-Options: SAMEORIGIN`、`X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`）：
    1. `location = /index.html` 与 `location = /.release-meta.json`：`Cache-Control: no-cache, no-store, must-revalidate`
    2. `location ^~ /assets/`（带内容 Hash 的 JS/CSS 分包）：`Cache-Control: public, max-age=31536000, immutable`
    3. `location ^~ /artworks/`（可能同名替换的作品图）：`Cache-Control: public, max-age=300, must-revalidate` + `ETag`

---

## G. 安全红线与权限边界（Security Rules & Boundaries）

1. **严禁泄露或提交敏感凭据与私人素材**：
   - 严禁读取、打印、上传或提交 `~/.ssh/azure-vps-key` 私钥内容、GitHub Token、API Key 或服务器密码。
   - 严禁将未公开的私人摄影原图（尤其是含原始 GPS 经纬度 EXIF 的图片）或私密未公开 Prompt 写入 Git 仓库。
2. **严禁触碰服务器核心基础设施**：
   - **严禁修改、停止或重启 `sing-box`（TCP `8443`）** 或修改 `/etc/sing-box/` 下的任何文件。
   - **严禁修改服务器 SSH 配置（`/etc/ssh/sshd_config`、`~/.ssh/authorized_keys`）**。
   - **严禁关闭或修改 UFW 防火墙与 Azure NSG 安全组规则**。
   - **严禁修改 `csyverse.dev` / `www.csyverse.dev` 的正式 DNS 解析记录**。
   - **严禁删除 `/var/www/between-frames/releases/` 下的任何历史版本目录**。
3. **测试环境（Codex Sites）与生产环境（Azure `csyverse.dev`）的发布权限边界**：
   - Codex 日常开发、功能预览与交互验证应在本地开发服或 **Codex Sites 独立测试站点**进行。
   - **未经用户明确指令批准，严禁直接向 Azure 生产环境（`https://csyverse.dev`）执行发布或修改线上 Nginx 配置**。
4. **Git 历史与稳定标签保护**：
   - 严禁执行 `git push --force`、`git reset --hard` 等破坏性 Git 操作。
   - 严禁删除、覆盖或移动已归档的六个稳定标签（`batch-a-approved` ～ `batch-f-approved`）及 `hotfix/mobile-1d18475` 保护分支。

---

## H. 当前开发状态与版本对齐（Current State & Version Alignment）

### H.1 本地 Git、GitHub 远程与 Azure 线上版本对齐矩阵 **[Git & 公网直接验证]**

| 环境维度 | 当前状态 / 指针 | 对应 Commit SHA | 验证方式与说明 |
| :--- | :--- | :--- | :--- |
| **本地 Git 主分支 (`master`)** | `HEAD -> master` | `bb44c84004f5afbdfae3a869f09be558592c57bd` (`bb44c84`) | `[Git 直接验证]` V1.0 最终验收归档提交 |
| **GitHub 远程主分支 (`origin/master`)** | `refs/heads/master` | `bb44c84004f5afbdfae3a869f09be558592c57bd` (`bb44c84`) | `[Git 直接验证]` 与本地 `master` 100% 同步 |
| **最新稳定标签 (`batch-f-approved`)** | `refs/tags/batch-f-approved` | `bb44c84004f5afbdfae3a869f09be558592c57bd` (`bb44c84`) | `[Git 直接验证]` 包含 `e452098` 部署脚本与 V1.0 验收文档 |
| **Batch E 验收标签 (`batch-e-approved`)** | `refs/tags/batch-e-approved` | `1a18c05725f93c92446b4d2b1d33e488099fec50` (`1a18c05`) | `[Git 直接验证]` 前端业务代码终态（此后提交仅修改 `scripts/` 与文档，`src/` 零变动） |
| **Azure 线上生效版本 (`https://csyverse.dev`)** | `/var/www/between-frames/releases/batch-e-1a18c05` | `codeCommitSha`: `1a18c05`<br>`headCommitSha`: `8c8a725` | `[公网 curl 直接验证]` 访问 `https://csyverse.dev/.release-meta.json` 实测返回；前端静态构建产物与当前 `HEAD` (`bb44c84`) 的 `src/` 代码 100% 一致 |

> **关于线上 `.release-meta.json` 字段的说明**：线上 `batch-e-1a18c05` 目录是在用户进行真机陀螺仪最终验收前通过 `deploy-azure.sh` 发布的，因此其静态 JSON 文件内的 `"releaseStage"` 字段仍为发布时的文字列 `"batch-e-release-candidate"`、`"approvalStatus"` 为 `"pending-mobile-gyro-acceptance"`。由于用户完成真机验收后要求「不修改 Azure 配置或执行新的部署」，线上保持该目录原样不动，其前端业务代码（`1a18c05`）即为用户正式批准的 `batch-e-approved` 版本。

### H.2 已完成验收与后续待办概览（编号与 [`./KNOWN_ISSUES_AND_BACKLOG.md`](./KNOWN_ISSUES_AND_BACKLOG.md) 严格对齐）
- **已完成**：V1.0 全部六个阶段（`Batch A` – `Batch F`）均已通过 Claude Opus 独立审查（`PASS`）与用户最终验收（`APPROVED`）。
- **后续待办（详见 [`./KNOWN_ISSUES_AND_BACKLOG.md`](./KNOWN_ISSUES_AND_BACKLOG.md)）**：
  - **`ISSUE-1` [P1 最高优先体验修复]**：`PhotographyWing`（[`../../src/components/sections/PhotographyWing.tsx`](../../src/components/sections/PhotographyWing.tsx) / [`../../src/components/sections/PhotographyWing.module.css`](../../src/components/sections/PhotographyWing.module.css)）桌面端横向摄影长廊的 Pin 抖动调查与修复（用户已指定保留方案 A）。
  - **`ISSUE-2` [P2 部署加固 1]**：`SHA256SUMS` 公网访问限制。
  - **`ISSUE-3` [P2 部署加固 2]**：异步 Chunk（`DesignSystemShowcase`）跨版本加载容错。
  - **`ISSUE-4` [P2 部署加固 3]**：部署并发锁（`flock`）获取后重新读取 `PREV_TARGET` 时机。
  - **`FEAT-1` [P1 核心内容建设]**：真实 NovelAI 插画与个人摄影作品导入。
  - **`FEAT-2` [P2 工具链建设]**：本地作品管理工具开发。
