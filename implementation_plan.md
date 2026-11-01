# Between Frames — 个人交互式数字艺术馆完整开发与实施计划

## Goal Description

构建个人创意交互网站与私人数字艺术馆 **Between Frames**（网站即作品，浏览即体验）。项目融合 **Tomasz Szmajda** 的空间叙事探索感与 **Justine Soulié** 的细腻作品微交互，确立 **「奶油白艺术馆 + 雾蓝玻璃展厅 + 珍珠白未来艺术馆」** 的原创明亮视觉语言，展示 **NovelAI 精选插画（AI Art）** 与 **个人摄影作品（Photography）**，并自然融入个人介绍与未来创意实验扩展能力。

本计划严格遵循 **分阶段演进原则**：
- **第一阶段（v1.0 MVP — 2.5D 动态艺术馆）**：基于 React 19 + TypeScript 5.9 + Vite 8 + GSAP（`ScrollTrigger` / `Flip` / `@gsap/react`）+ CSS 3D 视差构建可直接公网发布的高品质沉浸式画廊，零重型 3D 依赖，兼顾桌面端 60 FPS 与移动端流畅触控。
- **第二阶段（v2.0 演进 — 3D 空间与 WebGL 展厅）**：在核心画廊体验稳固后，按设备性能分级按需引入 React Three Fiber / Three.js 与 GLSL Shader 交互。

---

## User Review Required

> [!IMPORTANT]
> **关键架构与技术路线决策（需您审阅确认）**
> 1. **动画引擎单一化（仅用 GSAP，不混用 Framer Motion）**：项目技能库中同时存在 GSAP 与 Framer Motion 示例，但同时引入两套动画引擎会导致包体积膨胀（+40 KB gzip）及 ScrollTrigger 与 React 布局动画的 DOM 变换冲突。本方案统一采用 **GSAP (`gsap` + `@gsap/react` + `ScrollTrigger` + `Flip`)** 完成滚动推进、视差和点击画框无缝展开（FLIP），因为自 Webflow 收购 GSAP 后，`Flip` 与 `SplitText` 等全部插件已完全免费开源。
> 2. **CSS 方案选择（原生现代 CSS Modules + Design Tokens，不引入 Tailwind CSS）**：本项目拥有高度定制的画框材质（多层高光、折射内边框、灰蓝环境阴影、3D 透视变换）与非对称杂志排版。使用 **CSS Custom Properties（设计令牌）+ 模块化 CSS** 比 Tailwind 类名堆叠更清晰、零额外构建复杂度，且更易与 GSAP 动态 CSS 变量联动。
> 3. **TypeScript `erasableSyntaxOnly` 约束**：当前 [tsconfig.app.json](file:///home/csy/projects/personal_website/tsconfig.app.json#L22) 启用了 `"erasableSyntaxOnly": true`（TS 5.8+ 特性），禁止使用 `enum` 语法。所有分类与状态枚举统一采用 `as const` 字面量对象 + 联合类型实现。
> 4. **Git 仓库尚未初始化**：实测 `/home/csy/projects/personal_website` 尚无 `.git` 目录。建议在进入第一阶段编码前首先执行 `git init` 并提交初始模板基线，确保每个子阶段均可独立回滚。

---

## Open Questions

> [!WARNING]
> **待确认事项（请在批准计划时告知您的偏好，未确认项将先按默认建议推进）**
> 1. **首发作品素材与元数据**：您目前是否已有准备好的首批 NovelAI 插画与摄影原图？
>    - *默认方案*：第一阶段先建立完整的目录规范（`public/artworks/ai-art/` 与 `public/artworks/photography/`）与类型化清单 `src/data/artworks.ts`，并提供 6 幅 AI Art + 6 幅 Photography 的高审美 SVG/Canvas 生成式艺术占位图（含不同宽高比 `3:4`、`4:5`、`16:9`、`1:1`），您后续只需放入图片并修改数组配置即可替换。
> 2. **个人空间（About）具体信息**：您的显示名称/署名（如英文 ID 或中文名）、GitHub 主页链接、联系邮箱/社交账号、偏好的技术栈标签与兴趣文案是什么？
>    - *默认方案*：将个人信息抽离至独立的 [profile.ts](file:///home/csy/projects/personal_website/src/data/profile.ts) 配置文件，先使用符合艺术馆语调的精致占位文案与可配置社交链接。
> 3. **NovelAI 作品详情展示维度**：在点击打开 AI Art 作品详情（Artwork Viewer）时，除了标题、创作日期、分类与描述外，是否需要可选展示创作参数（如 Model、Sampler、Resolution 或精选 Prompt 片段）？摄影作品是否需要展示 EXIF 参数（相机、焦段、光圈、快门、拍摄地）？
>    - *默认方案*：在数据模型中设计为**可选字段**（`aiMeta?: { model?: string; aspectRatio?: string; notes?: string }` 与 `photoMeta?: { camera?: string; lens?: string; settings?: string; location?: string }`），有则优雅渲染为美术馆铭牌（Tombstone Label），无则自动隐藏。
> 4. **平滑滚动（Lenis）是否启用**：是否引入轻量级 `lenis`（约 4 KB）配合 `ScrollTrigger` 提供桌面端惯性阻尼滚动？
>    - *默认方案*：仅在桌面端且未开启 `prefers-reduced-motion` 时启用 `lenis`（移动端保持原生触控滚动以保证最佳跟手度与低功耗）。

---

## 1. 项目现状调查（基于只读实测）

### 1.1 运行环境与工具链实测结果
- **Node.js 与 npm**：通过 NVM 安装于 `/home/csy/.nvm/versions/node/v24.22.2/bin`，实测版本为 **Node `v24.22.2`**、**npm `11.19.1`**。
  - *环境注意点*：非交互式 Shell 默认 `PATH` 未自动加载 NVM 路径，执行自动化构建/验证命令或 CI 脚本时需显式导出该 `PATH` 或通过 `.bashrc` 加载。
- **Git 版本控制状态**：存在 [.gitignore](file:///home/csy/projects/personal_website/.gitignore)，但当前项目目录**尚未执行 `git init`**（`fatal: not a git repository`）。
- **现有构建与检查状态**：
  - `npm run lint`（ESLint 10.14.0）：**0 错误、0 警告，通过**。
  - `npx tsc --noEmit`（TypeScript 5.9.3）：`tsconfig.app.json` 与 `tsconfig.node.json` **均零错误通过**。
  - `dist/` 目录：存在生成于 `15:40` 的模板产物（`index.html`、222 KB JS、4.1 KB CSS）。

### 1.2 现有文件与配置审查
| 文件路径 | 当前状态 | 关键发现与改造需求 |
| :--- | :--- | :--- |
| [package.json](file:///home/csy/projects/personal_website/package.json) | 仅含 `react@^19.3.1`、`react-dom@^19.3.1` | 尚未安装 `gsap`、`@gsap/react` 或 `lenis`；构建脚本为 `tsc -b && vite build`。 |
| [tsconfig.app.json](file:///home/csy/projects/personal_website/tsconfig.app.json) | `target: "es2023"`, `strict` 级 lint | 开启了 `noUnusedLocals`、`noUnusedParameters`、`verbatimModuleSyntax` 与 `erasableSyntaxOnly`；代码中严禁使用 TS `enum`，类型导入必须使用 `import type`。 |
| [index.html](file:///home/csy/projects/personal_website/index.html) | `<title>personal_website</title>` | 需更新标题为 `Between Frames — Digital Art & Photography Gallery`，配置 Google Fonts（展示衬线体 + 现代无衬线体）预连接与基础 SEO Meta。 |
| [src/index.css](file:///home/csy/projects/personal_website/src/index.css) | Vite 默认深浅色与紫色强调色 `#aa3bff` | `#root` 被限制为 `width: 1126px` 且带左右边框，存在 `@media (prefers-color-scheme: dark)` 变黑逻辑；**必须彻底重写**为全屏奶油白/雾蓝艺术馆设计令牌系统。 |
| [src/App.tsx](file:///home/csy/projects/personal_website/src/App.tsx) & [src/App.css](file:///home/csy/projects/personal_website/src/App.css) | Vite 官方计数器演示页 | 需清理演示代码与 `src/assets/hero.png` 等无关模板资源，替换为艺术馆核心视图架构。 |
| `.agents/skills/*` | 包含 11 个前端/GSAP/空间/Shader 技能文档 | 部分技能示例代码使用了深色背景（`bg-neutral-950`）或 `framer-motion`；实施时**严格以需求说明书的浅色奶油白/雾蓝视觉方向与单一 GSAP 动画栈为准**。 |

### 1.3 `npm audit` 12 项中危依赖问题核实报告
- **实测根因**：执行 `npm audit` 报告的 12 项 `moderate` 告警全部来自**同一个底层开发依赖包** `minimatch < 11.0.1`（漏洞编号 `GHSA-g3hv-75wg-m249`，正则/通配符放大导致的潜在 ReDoS），由 `eslint@10.14.0` 与 `typescript-eslint@8.72.1` 传递引入。
- **生产安全性验证**：执行 `npm audit --omit=dev` 实测结果为 **`found 0 vulnerabilities`**。
- **处置结论**：
  1. `minimatch` 仅在本地 WSL2 运行 `eslint` 时执行，**绝不会被打包进 `dist/` 生产静态资源**，对线上 Azure Nginx 服务器与访客浏览器**零安全影响**。
  2. **切勿执行 `npm audit fix --force`**，因为这会强制破坏 ESLint 10 与 TypeScript-ESLint 8 的版本对齐。若希望消除本地警告，可在后续依赖安装阶段通过 `package.json` 的 `"overrides": { "minimatch": "^11.0.1" }` 验证无误后收敛。

---

## 2. 需求分析与优先级划分

### 2.1 核心功能（P0 — 第一阶段 v1.0 必达 MVP）
1. **沉浸式空间叙事流（Entrance → Atrium → Exhibitions → About）**：
   - **Entrance（首屏入口）**：晨光淡雾建筑感背景、悬浮代表作主画框、主副标题与导语、`Enter Gallery` 交互入口、`Scroll to Explore` 引导。
   - **Atrium（中央展厅）**：利用 CSS 3D 透视、拱廊/光影层与滚动推进连接 **AI Art** 与 **Photography** 两大展翼，支持点击展翼门户直达或连续滚动进入。
   - **顶部常驻轻量导航（Glass Header）**：随时可直达 `Home` / `AI Art` / `Photography` / `About`，不强迫访客必须完成滚动探索才能访问内容。
2. **双展区差异化视觉与交互（P0）**：
   - **AI Art（NovelAI 插画展区）**：不规则但遵循黄金比例网格秩序的错落画框排布（Salon / Editorial Asymmetry），具备悬浮、鼠标驱动 3D 倾角、柔和环境光晕染色与细节浮现。
   - **Photography（个人摄影展区）**：克制、大画幅杂志式留白排版，支持横向画廊长廊推进（桌面端）与纵向画册流（移动端），突出摄影作品本身的光影与构图。
3. **Artwork Viewer（无缝作品详情检视器，P0）**：
   - 点击画框基于 FLIP 原理无缝放大至全屏画廊检视层，保持原图真实宽高比（自适应竖幅、横幅、方幅）。
   - 展示美术馆式铭牌（标题、年份/日期、`AI Art · NovelAI` 或 `Photography` 明确徽章、作品描述、可选参数）。
   - 支持上一幅/下一幅切换、键盘快捷键（`Esc` 关闭、`←`/`→` 切换、`Tab` 焦点陷阱）、移动端触控滑动以及关闭后精准回到原画框滚动位置。
4. **About（个人艺术馆空间，P0）**：
   - 摒弃传统简历卡片堆叠，采用展览策展人寄语（Curator's Note）式排版展示个人简介、兴趣方向、技术能力图谱、GitHub 与联系方式，并预留 `Creative Lab / Projects` 扩展展位。
5. **可访问性与性能基线（P0）**：
   - 完整支持 `prefers-reduced-motion: reduce` 一键降级与页面内动画开关；响应式适配桌面（`>1024px`）、平板（`768px–1024px`）与手机（`<768px`）。

### 2.2 增强功能（P1 — 第一阶段后期润色）
- **环境晨雾与光影呼吸层**：低开销 CSS/SVG 晨雾缓慢漂移与画框边缘环境色映射（Ambient Color Bleed）。
- **展区筛选与视图切换**：在 AI Art / Photography 内支持按主题/画幅筛选，或切换「空间漫游视图（Spatial）」与「画册索引视图（Index）」方便快速浏览大量作品。
- **本地图片预处理脚本**：提供一键将原图转换为多尺寸 WebP/AVIF 并生成宽高比元数据的辅助脚本。

### 2.3 远期规划与本轮暂不实现内容（P2 / Out of Scope）
- **第二版（v2.0）**：基于 Three.js / React Three Fiber 的完整 WebGL 三维展厅、自由三维漫游相机、GLSL 液态波纹与色散悬停 Shader。
- **暂不实现**：后端服务、数据库、CMS 管理后台、用户登录评论系统、复杂深色主题切换（保持「奶油白+雾蓝+珍珠白」唯一鲜明品牌辨识度）。

---

## 3. 完整视觉设计系统（Visual Design System）

> [!TIP]
> **反模板化设计自检（基于 `frontend-design` 准则）**
> 为避免落入常见 AI 生成网页的俗套（如千篇一律的圓角卡片网格、全大写加中点 `A · B · C` 副标题、生硬的 `→` 按钮、或赤陶色 `#D97757` 强调色），**Between Frames** 的视觉核心锚定在 **「实体珍珠白立体画框（Tactile Architectural Frame）与晨雾天光（Morning Mist & Skylight）」**——让画框的斜面切角（Bevel）、内嵌卡纸（Matboard Passepartout）和雾蓝天光投射阴影成为独一无二的识别特征。

### 3.1 色彩体系（CSS Custom Properties 令牌）

```css
:root {
  /* 1. 主空间背景（奶油白与暖象牙基底） */
  --bg-cream-canvas: #F7F3EC;      /* 主展馆地面/背景基底 */
  --bg-warm-ivory: #F3EEE6;        /* 次级展厅与建筑纵深层 */
  --bg-pearl-surface: #F8F9FB;     /* 画框卡纸与高光台面 */

  /* 2. 空间环境光与雾蓝玻璃层 */
  --space-mist-blue: #DCE7F2;      /* 晨雾天光主色调 */
  --space-pale-sky: #EAF2F8;       /* 穹顶高光与玻璃折射色 */
  --space-soft-fog: #C9D7E6;       /* 远景建筑轮廓与空间景深雾 */
  --glass-gallery-surface: rgba(248, 249, 251, 0.72);
  --glass-gallery-border: rgba(255, 255, 255, 0.82);

  /* 3. 文字与建筑结构色（高可读性对比度） */
  --text-charcoal: #2F3440;        /* 主标题与核心正文 (对比度 > 10.5:1) */
  --text-warm-gray: #5E6573;       /* 副标题与导览说明 (对比度 > 5.2:1，较原 #6B7280 微调加深以确保奶油底色上 WCAG AA 达标) */
  --text-stone-muted: #6B7280;     /* 作品编号、尺寸与辅助铭牌（小字号辅助文字需满足相应背景上 WCAG AA 对比度要求） */
  --line-architectural: rgba(47, 52, 64, 0.09); /* 极简建筑分界与拱廊细线 */

  /* 4. 少量克制强调色与高对比焦点色 */
  --accent-silver-blue: #9DB8D3;   /* AI Art 展区装饰标识与柔和环境光晕 */
  --accent-pale-gold: #D8C7A6;     /* Photography 展区装饰标识与画框内衬微光 */
  --accent-active-ink: #3B495E;    /* 交互主按钮深雾蓝墨色与高对比度键盘焦点轮廓 (:focus-visible) */
}
```

### 3.2 字体与排版系统（Typography Scale）
- **英文展示衬线体（Display Serif）**：`Cormorant Garamond`（备选 `Instrument Serif` / `Playfair Display`），选用 Light (300) / Regular (400) / Italic 样式，赋予美术馆典藏画册的优雅呼吸感与雕塑感。
- **中文与现代正文无衬线体（Sans-serif）**：`'Plus Jakarta Sans'`, `'Noto Sans SC'`, `'PingFang SC'`, `system-ui`, `sans-serif`，保证中英文混排时的字重均衡与屏幕清晰度。
- **技术铭牌字体（Tabular Meta）**：使用无衬线体的 `font-variant-numeric: tabular-nums` 展示作品年份、序号与摄影焦段参数（避免滥用呆板的编程等宽字体）。

| 层级名称 | 字体族 | 桌面端字号 / 行高 | 移动端字号 / 行高 | 字距与排版特征 |
| :--- | :--- | :--- | :--- | :--- |
| **Brand Wordmark** (`BETWEEN FRAMES`) | Sans-serif (500) | `0.8125rem` (13px) / `1` | `0.75rem` (12px) / `1` | `letter-spacing: 0.22em`，克制精致的顶栏标识 |
| **Hero Title** (`Between Frames`) | Display Serif (300) | `clamp(3.25rem, 6vw, 5.75rem)` / `1.04` | `clamp(2.5rem, 9vw, 3.25rem)` / `1.08` | `letter-spacing: -0.02em`，主副标题错位构图 |
| **Section Exhibition Title** | Display Serif (400) | `clamp(2.25rem, 4vw, 3.75rem)` / `1.1` | `2rem` / `1.15` | 展厅入口大标题，配极细建筑引线 |
| **Artwork Title** | Display Serif (500) | `1.5rem` (24px) / `1.25` | `1.25rem` (20px) / `1.3` | 中英文自适应，强调作品名主体地位 |
| **Lead / Subtitle** | Sans-serif (300) | `1.125rem` (18px) / `1.65` | `1rem` (16px) / `1.6` | 颜色 `--text-warm-gray`，最大行宽 `58ch` |
| **Body / Curator Note** | Sans-serif (400) | `1rem` (16px) / `1.75` | `0.9375rem` (15px) / `1.7` | 最大行宽 `65ch`，段间距 `1.25em` |
| **Tombstone Caption（铭牌）** | Sans-serif (400) | `0.8125rem` (13px) / `1.5` | `0.75rem` (12px) / `1.45` | `tabular-nums`，展示年代、媒介分类与编号 |

### 3.3 画框材质与空间光影规范（Frame Materiality & Lighting）
作品画框（`ArtworkFrame` 组件）采用**三层物理结构**而非简单 `border-radius + box-shadow`：
1. **外层珍珠白雕琢外框（Outer Pearl Bevel）**：
   - 背景：`linear-gradient(145deg, #FFFFFF 0%, #F5F2EB 55%, #E9EEF4 100%)`
   - 顶部与左侧 `1px solid rgba(255, 255, 255, 0.95)` 模拟天光高光，底部与右侧 `1px solid rgba(157, 184, 211, 0.28)` 模拟雾蓝漫反射边缘。
2. **中层象牙白卡纸内衬（Matboard Passepartout）**：
   - 根据作品类型自适应留白厚度（AI Art 紧凑型画框内衬 `10px–14px`；Photography 典藏画册型宽内衬 `18px–28px`），内边缘带微弱内阴影 `inset 0 1px 3px rgba(47, 52, 64, 0.08)` 表现卡纸切口厚度。
3. **画作视窗与柔光折射层（Canvas Viewport & Glaze）**：
   - 图像上方覆盖一层极淡的斜向晨光折射层（默认透明度 `0.08`，鼠标悬停倾角变化时随光标位置柔和偏移），绝不遮挡原图色彩。
4. **多层灰蓝环境投影（Ambient Mist Shadow）**：
   - 静止态：`0 14px 34px -8px rgba(132, 152, 176, 0.18), 0 4px 12px -2px rgba(47, 52, 64, 0.05)`
   - 悬停态：`0 28px 56px -12px rgba(118, 144, 175, 0.28), 0 8px 20px -4px rgba(47, 52, 64, 0.08)`

### 3.4 空间背景、布局与响应式规则
- **背景建筑语言**：使用多层 SVG 极简几何拱廊线条（`1px` 雾蓝/暖灰渐变线）、顶部径向天光漫射（`radial-gradient`）与 CSS 3D 远景透视平面，营造「晨光穿过雾蓝玻璃穹顶洒在奶油白展墙」的空间感。
- **响应式断点体系**：
  - **Desktop Large (`>= 1440px`)**：12 列非对称艺术馆网格，最大内容容器 `1600px`，两侧保留充足建筑感呼吸留白（`clamp(2rem, 6vw, 6rem)`）。
  - **Desktop / Laptop (`1024px – 1439px`)**：12 列网格，保留完整鼠标 3D 视差、画框倾角与摄影展区横向平滑走廊。
  - **Tablet (`768px – 1023px`)**：6 列错落双栏画廊，关闭鼠标跟随视差，改用滚动视差与点击交互；摄影展区转为支持横向触控拖拽或双栏大画幅流。
  - **Mobile (`< 768px`)**：单栏画册流，保持画框内衬质感与错落留白节奏（左右非对称缩进），底部导航触手可及，作品详情支持上下滑手势关闭。

---

## 4. 页面架构与导航流程

### 4.1 站点结构与空间叙事流（Mermaid 架构图）

```mermaid
flowchart TD
  subgraph Viewport["全屏连续空间容器 (Single-Page Spatial Flow + URL Hash/State Sync)"]
    Header["顶部常驻导航栏 (GalleryHeader)<br/>Logo: BETWEEN FRAMES | Home · AI Art · Photography · About | 动效开关"]
    
    Entrance["5.1 Entrance — 沉浸式首屏入口<br/>晨雾天光背景 + 悬浮代表作画框 + 主副标题 + Enter Gallery"]
    Atrium["5.2 Atrium — 中央展厅 (空间分流枢纽)<br/>CSS 3D 拱廊透视 + 左右双展翼门户画框"]
    
    subgraph Wings["两大核心展翼 (支持连续漫游或门户聚焦)"]
      AIArt["5.3 AI Art 展区 (NovelAI 插画馆)<br/>非对称沙龙画框矩阵 + 鼠标微形变 + 柔和环境色晕"]
      Photo["5.4 Photography 展区 (光影摄影长廊)<br/>杂志式大画幅留白 + 横向走廊推进 + 典藏铭牌"]
    end
    
    About["5.6 About — 策展人个人空间<br/>个人介绍 · 审美与技术栈 · GitHub/联系方式 · Creative Lab 预告"]
  end

  Viewer["5.5 Artwork Viewer — 沉浸式作品检视层 (Modal / FLIP Shared Transition)<br/>高清大图 + 类别徽章 + 创作年份/描述/参数 + 上下张切换 + 原位返回"]

  Header -->|平滑空间定位 / 快速跳转| Entrance
  Header -->|平滑空间定位 / 快速跳转| AIArt
  Header -->|平滑空间定位 / 快速跳转| Photo
  Header -->|平滑空间定位 / 快速跳转| About

  Entrance -->|点击 Enter Gallery 或向下滚动推进| Atrium
  Atrium -->|选择左翼门户 / 滚动推进| AIArt
  Atrium -->|选择右翼门户 / 切入长廊| Photo
  AIArt -->|展厅过渡长廊| Photo
  Photo -->|向下滚动步入| About

  Entrance -.->|点击代表作画框 (FLIP)| Viewer
  AIArt -.->|点击任意插画画框 (FLIP)| Viewer
  Photo -.->|点击任意摄影画框 (FLIP)| Viewer
  Viewer -.->|关闭 / Esc / 返回原滚动位置| Viewport
```

### 4.2 页面布局概念草图（ASCII Wireframes）

```text
[5.1 Entrance 沉浸式首页]                       [5.2 Atrium 中央展厅]
+------------------------------------------+   +------------------------------------------+
| BETWEEN FRAMES     Home AI Photo About ☼ |   |       — THE ATRIUM / EXHIBITIONS —       |
|                                          |   |    /                                \    |
|   An archive of        +--------------+  |   |   |  +------------+  +------------+  |   |
|   imagination,         |  [悬浮主画框] |  |   |   |  |  WING I    |  |  WING II   |  |   |
|   light, & memory.     |  珍珠白立体框 |  |   |   |  |  AI Art    |  | Photography|  |   |
|                        |  + 晨光折射   |  |   |   |  | (NovelAI)  |  | (35mm/Dig) |  |   |
|   BETWEEN FRAMES       +--------------+  |   |   |  +------------+  +------------+  |   |
|   [ Enter Gallery ]                      |   |    \  [进入插画馆]     [步入摄影廊]  /    |
|            ↓ Scroll to Explore           |   +------------------------------------------+
+------------------------------------------+

[5.3 AI Art 错落沙龙展区]                       [5.4 Photography 横向杂志画廊]
+------------------------------------------+   +------------------------------------------+
| I. IMAGINED REALMS (NovelAI)  [All|3:4]  |   | II. CAPTURED LIGHT (Photography)  01/06  |
|  +-------------+                         |   |  +------------------+   +-------------+  |
|  |   作品 01    |      +---------------+  |   |  |                  |   |             |  |
|  |  (3:4 竖幅)  |      |    作品 02    |  |   |  |   大幅横向摄影    |   |  竖幅人文   |  |
|  +-------------+      |   (4:5 画幅)  |  |   |  |   宽卡纸典藏框    |   |  充足留白   |  |
|   No.01 · 2026        +---------------+  |   |  +------------------+   +-------------+  |
|        +--------------------+            |   |   Tokyo, 2025 · 50mm     Kyoto · 35mm    |
|        |    作品 03 (16:9)   |            |   |  <====== 随滚动横向平滑推进长廊 ======>  |
+------------------------------------------+   +------------------------------------------+
```

### 4.3 各模块与组件职责说明
1. **`GalleryHeader`**：固定在视口顶部的半透明珍珠白毛玻璃导览栏；负责当前所处展区高亮指示、锚点平滑定位，以及提供显式的 **「Motion: On / Reduced」** 体验开关（尊重用户控制权）。
2. **`AmbientArchitecture`**：底层固定背景层，承载奶油白基底、雾蓝天光径向光晕与 SVG 极简建筑透视拱线，根据全局滚动进度与鼠标位置产生极轻微的景深位移。
3. **`EntranceHero`**：首屏仪式感入口；管理入场晨雾揭幕时间轴（支持任意滚动或点击立即跳过等待），承载代表作 `ArtworkFrame` 与主文案。
4. **`AtriumHall`**：中央分流展厅；通过两座带有立体景深角度的门户画框（Portal Card）预览 AI Art 与 Photography 的代表作、藏品数量与策展导言。
5. **`AiArtWing`**：NovelAI 插画展厅；采用 12 列非对称错落网格（通过数据中的 `layoutSpan` 与 `verticalOffset` 控制错落秩序），每幅画框配备独立的悬停微倾角与色彩光晕反馈。
6. **`PhotographyWing`**：个人摄影展厅；桌面端采用 GSAP `ScrollTrigger` 驱动的横向杂志长廊（配合细致的进度刻度尺），移动端自动降级为优雅的垂直画册流。
7. **`ArtworkViewer`**：全屏模态作品检视器；基于原生语义化 `<dialog>` 或 Portal + 焦点管理实现，利用 GSAP `Flip` 完成从画廊缩略画框到全屏大图的共享元素无缝过渡。
8. **`AboutSpace`**：个人空间与页脚；以「策展人档案（Curator Profile）」呈现个人简介、兴趣、技术栈矩阵、GitHub 与联系入口，并预留 `Future Wing: Creative Lab` 展位。

---

## 5. 核心动态交互设计规范（7 大动效全链路定义）

| 动效模块 | 触发条件 | 响应行为与参数规范 | 退出/恢复方式 | 移动端替代方案 (`< 1024px`) | `prefers-reduced-motion` 降级方案 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **6.1 首屏入场动画**<br/>(Morning Reveal) | 页面首次挂载且首屏主图解码完成（或超时 600ms 兜底） | 总时长 `1.35s`，`power3.out`：<br/>1. `0.0s`：晨雾光晕透明度 `0 → 1`<br/>2. `0.15s`：主画框 `scale(0.96 → 1)`，`filter: blur(8px → 0px)`，`autoAlpha: 0 → 1`<br/>3. `0.35s`：主标题与副标题按行错位 `y: 18 → 0` 浮现 | 播放完毕后释放 `will-change` 与 `filter`；若用户在动画期间**发生任何滚动或点击**，立即 `tl.progress(1)` 跳过动画直接可交互 | 保持相同时序，但取消 `blur()` 滤镜动画（避免移动 GPU 掉帧），仅使用 `opacity` 与 `translateY` | `duration: 0`，所有首屏元素直接以最终清晰状态呈现 |
| **6.2 鼠标空间视差**<br/>(Layered Parallax) | 桌面端鼠标在视口内移动（`pointermove`） | 使用 `gsap.quickTo()` 阻尼插值（`duration: 0.65, ease: "power3.out"`）：<br/>- 远景雾蓝天光：`±8px`<br/>- 中景建筑拱线：`±16px`<br/>- 首屏主画框：`±12px` 位移 + `±2.5deg` 3D 旋转<br/>- **所有文字层保持绝对稳定 (`0px`)** | 鼠标移出窗口（`pointerleave`）或向下滚动离开首屏时，平滑插值归零 `(0, 0)` | 完全禁用鼠标视差监听器，不绑定 `pointermove` | 完全禁用视差偏移，背景与画框保持静止 |
| **6.3 画框悬停交互**<br/>(Tactile Frame Hover) | 鼠标移入单个 `ArtworkFrame`（`pointerenter` + 框内 `pointermove`） | 1. 画框整体抬升 `y: -7px` (`0.45s power2.out`)<br/>2. 根据框内相对坐标计算微倾角 `rotateX/Y`（上限 `±5deg`，标准值 `±4.8deg`，避免眩晕）<br/>3. 玻璃折射高光层随光标平移，环境光晕微弱染色<br/>4. 内部画作 `scale: 1.032` 并产生反向微视差（`±4px`）<br/>5. 底部铭牌信息柔和显露 | `pointerleave` 时以 `0.45s power2.out` 平滑复位至 `rotateX(0) rotateY(0) y(0) scale(1)` | 无悬停态；作品标题与年份铭牌默认常驻显示在画框下方；点击直接触发详情展开 | 悬停仅改变画框外边框色温与阴影深度，无位移、无倾斜、无图片缩放 |
| **6.4 滚动空间推进**<br/>(Spatial Z-Scrub) | 用户在 Entrance 与 Atrium 之间向下/向上滚动 | 通过 `ScrollTrigger (scrub: 0.8)`：<br/>- 首屏文案层向上淡出让位<br/>- 背景建筑拱廊向两侧轻微延展放大（`scale: 1 → 1.08`），模拟镜头向前步入中央展厅<br/>- AI Art 与 Photography 门户画框从远景淡入清晰 | 逆向向上滚动时可完全可逆地退回首屏状态 | 缩短滚动行程，移除多层缩放，改为紧凑顺滑的纵向视差过渡 | 禁用 `scrub` 缩放位移，保持自然文档流滚动 |
| **6.5 无缝作品展开**<br/>(FLIP Artwork Viewer) | 点击任意画框或聚焦画框后按 `Enter` / `Space` | 1. 使用 `Flip.getState()` 记录原画框视口位置<br/>2. 锁定背景滚动，挂载 `ArtworkViewer`<br/>3. 画作从原画框坐标以 `0.55s expo.out` 无缝放大至屏幕中央，背景雾蓝毛玻璃遮罩淡入 (`autoAlpha: 0 → 1`)，随后铭牌信息浮现 | 点击关闭按钮、遮罩空白处或按 `Esc`：执行反向 FLIP 动画缩回原画框位置，恢复完全一致的滚动坐标与焦点 | 支持单指下滑手势或右上角大尺寸关闭按钮退出，同样保持原滚动位置不丢失 | 不执行跨屏幕缩放飞行，改用 `0.2s` 柔和淡入淡出打开/关闭详情层 |
| **6.6 展区切换与导航**<br/>(Wing Navigation) | 点击顶部导航、Atrium 门户卡片，或详情页内切换上/下一幅 | 1. 展区间跳转：通过 `ScrollToPlugin` 或 `lenis.scrollTo` 平滑巡航至目标展厅，伴随展厅标题优雅入场<br/>2. 详情页上/下一幅：当前作品向侧边轻微淡出，新作品淡入并平滑过渡画框宽高比 | 动画完成后更新 URL Hash（如 `#ai-art`、`#photography`、`#artwork-ai-01`），支持浏览器前进/后退 | 使用原生平滑滚动或快速淡入淡出切换；详情页支持左右滑动手势切图 | 导航立即跳转定位（或极短淡入），无长距离滚动动画 |
| **6.7 环境动效**<br/>(Ambient Atmosphere) | 页面处于可见状态（`document.visibilityState === 'visible'`） | 顶部两层极低透明度晨雾光斑以 `18s–24s` 周期做缓慢正弦漂移（纯 CSS `transform: translate3d`）；按钮悬停时内嵌柔光微移 | 当浏览器标签页不可见（`hidden`）或打开全屏作品检视器时自动 `animation-play-state: paused` 省电 | 仅保留静态渐变光影，关闭周期性漂移动画以节省手机电量 | 彻底关闭所有周期性环境动画 |

---

## 6. 技术选型与取舍分析

### 6.1 候选技术评估对比表

| 技术维度 | 最终选定方案 | 备选/候选方案 | 选型理由、成本与取舍分析 |
| :--- | :--- | :--- | :--- |
| **核心框架与构建** | **React 19.3 + TypeScript 5.9 + Vite 8.3**（已安装） | Next.js / Astro | 已有项目基线；本项目为纯静态前端艺术馆，Vite 8 (基于 Oxc) 构建极快，产物可直接部署至 Azure Nginx（仅占几 MB 磁盘，运行时 0 Node 内存开销，完美适配 836 MiB 内存主机）。 |
| **样式架构** | **原生现代 CSS + CSS Modules + CSS Custom Properties** | Tailwind CSS | 艺术馆的视觉核心在于细腻的画框斜面光泽、多层柔和灰蓝阴影、动态透视与非对称留白。CSS 变量 + 模块化 CSS 可直接被 GSAP 高效驱动，避免引入额外构建依赖和冗长的类名拼接，也彻底杜绝 Tailwind 默认阴影/圆角带来的「SaaS 模板感」。 |
| **核心动画引擎** | **GSAP (`gsap` + `@gsap/react` + `ScrollTrigger` + `Flip` + `ScrollToPlugin`)** | Motion (Framer Motion) / 纯 CSS | **为什么不混用 Motion**：同时加载 GSAP 与 Motion 会造成约 40KB+ gzip 冗余，且两者同时操作 DOM `transform` 极易引发矩阵覆盖冲突。GSAP 现已完全免费开放 `Flip` 等全部插件，一套引擎即可统管：**时间轴入场 + `quickTo` 鼠标视差 + `ScrollTrigger` 空间推进 + `Flip` 无缝作品展开 + `gsap.matchMedia()` 响应式与无障碍降级**。 |
| **平滑滚动控制** | **原生滚动为主 + 桌面端可选轻量 `lenis`** | GSAP `ScrollSmoother` | `ScrollSmoother` 需要强制包裹 `#smooth-wrapper > #smooth-content` 并改变 `position: fixed` 上下文，容易影响全屏模态框（Artwork Viewer）；`lenis` 直接基于原生 `window.scrollY` 工作，不破坏 `fixed` / `sticky` 定位，且在移动端与 `prefers-reduced-motion` 下可零成本旁路禁用。 |
| **3D 与高级图形** | **v1.0：CSS 3D (`perspective` / `preserve-3d`) + SVG 光影**<br/>**v2.0：React Three Fiber + Three.js + GLSL** | v1.0 直接上全屏 WebGL | **分阶段关键决策**：Three.js + R3F 基础包体超过 160KB gzip，且全屏 WebGL 画布在核显笔记本与手机端容易触发发热降频、字体模糊及 SEO/无障碍缺失。v1.0 采用 CSS 3D 与多层视差即可达到 90% 的空间纵深感与稳定的 60 FPS；同时在组件架构中预留 `<SpatialCanvasSlot />` 接口，供 v2.0 按需懒加载升级。 |

### 6.2 第一阶段新增依赖清单（最小化原则）
仅需新增 **2 个** 生产依赖（待您批准计划后在实施阶段安装，本轮不执行）：
- `gsap`（含核心引擎、`ScrollTrigger`、`Flip`、`ScrollToPlugin`）
- `@gsap/react`（官方 `useGSAP` Hook 与自动 `contextSafe` 清理）
- *可选*：`lenis`（若您确认启用桌面端惯性平滑滚动）

---

## 7. 项目目录、数据模型与组件架构

### 7.1 规划后的项目目录结构

```text
/home/csy/projects/personal_website/
├── public/
│   ├── favicon.svg                      # 定制 Between Frames 极简画框几何图标
│   └── artworks/                        # 静态作品图库目录（脱离 JS Bundle 独立缓存）
│       ├── ai-art/                      # NovelAI 插画资源 (thumb / display / full)
│       ├── photography/                 # 个人摄影作品资源 (thumb / display / full)
│       └── placeholders/                # 第一阶段内置的高审美晨雾艺术 SVG 占位作品
├── src/
│   ├── main.tsx                         # 应用挂载入口 + GSAP 插件一次性注册
│   ├── App.tsx                          # 艺术馆主控容器（管理激活作品、筛选与 URL Hash 同步）
│   ├── styles/
│   │   ├── tokens.css                   # 色彩、字体、画框材质、阴影、间距、层级设计令牌
│   │   ├── reset.css                    # 现代 CSS 重置与全局排版基线
│   │   └── animations.css               # 环境晨雾关键帧与 prefers-reduced-motion 全局兜底
│   ├── types/
│   │   └── gallery.ts                   # 作品元数据、展区类型、布局规格、个人信息 TS 接口
│   ├── data/
│   │   ├── artworks.ts                  # AI Art 与 Photography 作品清单数据（结构化可替换）
│   │   └── profile.ts                   # 个人简介、兴趣、技术栈、社交链接与未来实验项目配置
│   ├── hooks/
│   │   ├── useReducedMotion.ts          # 监听系统 prefers-reduced-motion 与用户手动动效开关
│   │   ├── usePointerParallax.ts        # 基于 gsap.quickTo 的桌面端多层级鼠标视差 Hook
│   │   └── useArtworkNavigation.ts      # 作品详情打开/关闭、上下切换、键盘快捷键与 URL 同步
│   ├── components/
│   │   ├── layout/
│   │   │   ├── GalleryHeader.tsx        # 顶部常驻导航 + 展区指示 + 动效偏好切换器
│   │   │   ├── AmbientArchitecture.tsx  # 晨雾、雾蓝天光与极简建筑透视拱廊背景层
│   │   │   └── GalleryFooter.tsx        # 展馆底部标识与返回顶部入口
│   │   ├── frame/
│   │   │   ├── ArtworkFrame.tsx         # 核心珍珠白立体画框组件（含卡纸、折射层、悬停微倾角、图片懒加载与错误兜底）
│   │   │   └── ArtworkFrame.module.css  # 画框材质与 3D 悬停样式
│   │   ├── sections/
│   │   │   ├── EntranceHero.tsx         # 5.1 沉浸式首页入口
│   │   │   ├── AtriumHall.tsx           # 5.2 中央展厅空间分流区
│   │   │   ├── AiArtWing.tsx            # 5.3 NovelAI 插画错落沙龙展区
│   │   │   ├── PhotographyWing.tsx      # 5.4 摄影横向走廊/杂志留白展区
│   │   │   └── AboutSpace.tsx           # 5.6 个人策展空间 + Creative Lab 预留展位
│   │   └── viewer/
│   │       ├── ArtworkViewer.tsx        # 5.5 全屏沉浸式作品详情检视器（FLIP 共享过渡 + 键盘/触控）
│   │       └── ArtworkViewer.module.css # 检视器样式
│   └── utils/
│       └── imageAssets.ts               # 响应式图片路径解析、预加载下一张大图与占位符回退工具
├── scripts/
│   └── deploy-azure.sh                  # 本地构建产物校验与 Azure Nginx 安全发布/回滚脚本模板
├── index.html
├── package.json
├── tsconfig.app.json
└── vite.config.ts
```

### 7.2 作品元数据与图片资源规范（`src/types/gallery.ts`）

> [!NOTE]
> 为遵守 [tsconfig.app.json](file:///home/csy/projects/personal_website/tsconfig.app.json#L22) 的 `erasableSyntaxOnly: true`，所有枚举均使用 `as const` 对象与联合类型定义。

```typescript
export const ARTWORK_CATEGORIES = {
  AI_ART: 'ai-art',
  PHOTOGRAPHY: 'photography',
} as const;

export type ArtworkCategory =
  (typeof ARTWORK_CATEGORIES)[keyof typeof ARTWORK_CATEGORIES];

export type AspectRatioPreset = '3:4' | '4:5' | '1:1' | '16:9' | '3:2' | '2:3';

export interface ResponsiveArtworkImage {
  /** 画廊列表展示图 (建议 800w–1200w WebP/AVIF) */
  display: string;
  /** 作品详情高清大图 (建议 1600w–2400w WebP/AVIF) */
  full: string;
  /** 可选超清响应式 srcSet */
  srcSet?: string;
  /** 真实像素宽高，用于预留 aspect-ratio 彻底消除 CLS 布局跳动 */
  width: number;
  height: number;
  /** 主色调微光色值，用于画框悬停环境光与加载占位背景 */
  dominantTint: string;
}

export interface ArtworkItem {
  id: string;
  title: string;
  subtitle?: string;
  category: ArtworkCategory;
  createdAt: string;              // 如 "2026.03" 或 "2025 Autumn"
  aspectRatio: AspectRatioPreset;
  description: string;
  featuredInEntrance?: boolean;   // 是否作为首屏代表作
  featuredInAtrium?: boolean;     // 是否作为中央展厅门户预览
  /** 画廊空间排版控制：跨列宽度、垂直错落偏移、深度层级 */
  spatialLayout: {
    colSpan: 'compact' | 'medium' | 'wide' | 'hero';
    offsetY: 'none' | 'up-sm' | 'down-sm' | 'down-md';
    depthLayer: 1 | 2 | 3;
  };
  image: ResponsiveArtworkImage;
  /** AI 插画专属可选元数据 */
  aiMeta?: {
    generator: string;            // 如 "NovelAI Diffusion V4"
    themeTag: string;             // 如 "Ethereal Architecture" / "Luminescent Portrait"
    notes?: string;
  };
  /** 个人摄影专属可选元数据 */
  photoMeta?: {
    camera?: string;
    lensOrFocal?: string;         // 如 "35mm · f/2.0 · 1/500s"
    location?: string;
  };
}
```

### 7.3 图片资源与性能优化策略
1. **三级图片规格与格式**：
   - 存放于 `public/artworks/{ai-art|photography}/`，优先采用 **AVIF / WebP** 格式。
   - **展示图（`display`）**：最长边 `1200px`，WebP 质量 `82`，单张控制在 `80KB–180KB`。
   - **详情高清图（`full`）**：最长边 `2200px`，WebP 质量 `88`，仅在用户打开 `ArtworkViewer`（或鼠标悬停超过 `250ms` 预热）时按需请求。
2. **零布局跳动（Zero CLS）**：
   - 每个 `ArtworkFrame` 根据 `image.width / image.height` 在外层容器直接注入内联 `aspect-ratio: ${width} / ${height}`，图片尚未下载完成时由 `dominantTint` 与珍珠白微光骨架屏撑开精确尺寸。
3. **优先级与懒加载**：
   - 首屏代表作设置 `loading="eager"` + `fetchPriority="high"` + `decoding="async"`，确保 LCP `< 1.8s`。
   - 其余展区图片全部设置 `loading="lazy"` + `decoding="async"`，并在 `ArtworkViewer` 打开当前作品时静默 `new Image()` 预加载相邻的上一张与下一张高清图。
4. **优雅降级与错误处理**：
   - 当图片路径缺失或加载失败（`onError`）时，`ArtworkFrame` 自动切换为内置的「艺术馆晨雾几何典藏版画（SVG Generative Plate）」，显示作品标题、画幅比例与 `Archive Plate Preparing` 提示，绝不出现破碎图标。

---

## Proposed Changes

以下为第一阶段（v1.0）实施时预计新增、修改与清理的文件清单（**本轮仅作规划，不执行任何修改**）：

### 依赖与项目工程配置
#### [MODIFY] [package.json](file:///home/csy/projects/personal_website/package.json)
- 新增生产依赖 `gsap`、`@gsap/react`（及可选 `lenis`）。
- 视需要添加 `"overrides": { "minimatch": "^11.0.1" }` 消除 ESLint 开发依赖链的 `minimatch` 告警。

#### [MODIFY] [index.html](file:///home/csy/projects/personal_website/index.html)
- 更新页面 `<title>` 为 `Between Frames — Personal Digital Art & Photography Gallery`。
- 引入 `Cormorant Garamond` 与 `Plus Jakarta Sans` 字体（带 `display=swap` 与 `preconnect`），设置奶油白 `#F7F3EC` 初始 `theme-color` 与背景色防止白屏闪烁。

---

### 视觉设计系统与全局样式
#### [NEW] `src/styles/tokens.css`
- 定义第 3 节所述的全部色彩、字体、画框斜面高光、灰蓝环境阴影、响应式间距与动效缓动曲线令牌。

#### [NEW] `src/styles/animations.css`
- 定义晨雾光影漂移关键帧、图片渐显过渡，以及 `@media (prefers-reduced-motion: reduce)` 和 `[data-motion="reduced"]` 全局降级规则。

#### [MODIFY] [index.css](file:///home/csy/projects/personal_website/src/index.css)
- 移除 Vite 默认的 `1126px` 窄边框容器、紫色强调色 `#aa3bff` 与自动变黑的 `@media (prefers-color-scheme: dark)` 样式；导入 `tokens.css` 与 `animations.css`，建立全视口流畅滚动基底。

#### [DELETE] [App.css](file:///home/csy/projects/personal_website/src/App.css)
- 删除 Vite 计数器模板样式，改由各组件独立的 `.module.css` 承载样式。

---

### 数据模型、占位图库与状态 Hooks
#### [NEW] `src/types/gallery.ts`
- 定义作品数据结构 `ArtworkItem`、分类常量 `ARTWORK_CATEGORIES`、空间布局参数与个人档案接口。

#### [NEW] `src/data/artworks.ts`
- 提供结构化的 **AI Art（6 幅）** 与 **Photography（6 幅）** 初始藏品数据，涵盖 `3:4`、`4:5`、`16:9`、`1:1` 等多元画幅比例，并指向精心设计的晨雾艺术占位图（支持随时替换为真实 NovelAI 与摄影照片）。

#### [NEW] `src/data/profile.ts`
- 定义个人简介、创作理念、兴趣领域、技术栈分类、GitHub/邮箱联系方式与未来 Creative Lab 预告数据。

#### [NEW] `public/artworks/placeholders/*`
- 创建 12 幅契合「奶油白/雾蓝/晨光建筑/浮光幻想」主题的高分辨率 SVG 艺术占位画面，明确标记为占位素材。

#### [NEW] `src/hooks/useReducedMotion.ts`、`src/hooks/usePointerParallax.ts`、`src/hooks/useArtworkNavigation.ts`
- 封装动效偏好控制、`gsap.quickTo` 多层鼠标视差、以及作品详情打开/关闭/上下张切换/键盘导航/URL Hash 同步逻辑。

---

### 核心画框、六大页面模块与主应用组装
#### [NEW] `src/components/frame/ArtworkFrame.tsx` & `ArtworkFrame.module.css`
- 实现珍珠白立体画框、象牙白卡纸内衬、玻璃微折射高光、鼠标悬停 3D 微倾角、图片宽高比锁定、懒加载渐显与错误回退。

#### [NEW] `src/components/layout/GalleryHeader.tsx`、`AmbientArchitecture.tsx`、`GalleryFooter.tsx`
- 实现顶部常驻毛玻璃导航栏（含动效开关）、晨雾建筑空间背景层与展馆页脚。

#### [NEW] `src/components/sections/EntranceHero.tsx`、`AtriumHall.tsx`、`AiArtWing.tsx`、`PhotographyWing.tsx`、`AboutSpace.tsx`
- 实现 5.1 至 5.6 全部空间展厅区域，集成 GSAP 入场时间轴、ScrollTrigger 空间推进、AI Art 错落画廊与 Photography 横向长廊。

#### [NEW] `src/components/viewer/ArtworkViewer.tsx` & `ArtworkViewer.module.css`
- 实现 5.5 作品详情全屏检视器，集成 GSAP `Flip` 共享元素展开/收起、类别徽章、可选创作参数、上下切换、键盘焦点陷阱与移动端手势支持。

#### [MODIFY] [App.tsx](file:///home/csy/projects/personal_website/src/App.tsx) & [main.tsx](file:///home/csy/projects/personal_website/src/main.tsx)
- 注册 GSAP 插件，串联完整艺术馆空间流与 `ArtworkViewer` 状态。

---

## 8. 分阶段开发路线图（Phased Development Roadmap）

```mermaid
flowchart LR
  S0["Stage 1.0<br/>Git 基线与工程初始化"] --> S1["Stage 1.1<br/>视觉设计系统与数据层"]
  S1 --> S2["Stage 1.2<br/>立体画框与首屏/中央展厅"]
  S2 --> S3["Stage 1.3<br/>AI Art 与 Photography 双展区"]
  S3 --> S4["Stage 1.4<br/>FLIP 作品检视器与 About 空间"]
  S4 --> S5["Stage 1.5<br/>性能调优、无障碍与本地验收"]
  S5 --> S6["Stage 1.6<br/>Azure Nginx 安全隔离部署"]
  S6 -.-> V2["Phase 2 (v2.0 远期)<br/>R3F 3D 展厅与 GLSL Shader"]
```

| 阶段 | 阶段目标 | 前置依赖 | 核心交付物 | 独立验收标准（Acceptance Criteria） |
| :--- | :--- | :--- | :--- | :--- |
| **Stage 1.0**<br/>工程基线与依赖准备 | 建立可回滚 Git 仓库，安装 GSAP 依赖，清理模板冗余 | 用户批准本计划 | `.git` 初始提交、更新后的 `package.json`、GSAP 插件注册入口 | 1. `git status` 干净且有 baseline commit<br/>2. `npm run build` 与 `npm run lint` 零错误<br/>3. `npm audit --omit=dev` 为 0 漏洞 |
| **Stage 1.1**<br/>视觉系统、背景建筑与数据层 | 落地奶油白/雾蓝设计令牌、字体排版、空间背景与作品/个人数据结构 | Stage 1.0 | `tokens.css`、`gallery.ts`、`artworks.ts`、`profile.ts`、`AmbientArchitecture`、`GalleryHeader` | 1. 页面呈现柔和晨光奶油白+雾蓝建筑透视背景，无任何暗黑/紫蓝残留<br/>2. 顶栏导航与 Reduced Motion 开关可正常切换状态 |
| **Stage 1.2**<br/>珍珠白画框、Entrance 首屏与 Atrium 展厅 | 完成核心 `ArtworkFrame` 组件，实现首屏入场动画、鼠标多层视差与步入中央展厅的滚动推进 | Stage 1.1 | `ArtworkFrame`、`EntranceHero`、`AtriumHall`、`usePointerParallax` | 1. 首屏加载呈现晨雾渐显入场，滚动或点击可立即跳过<br/>2. 鼠标移动时远景、建筑层与画框产生自然景深视差，文字稳定不动<br/>3. 向下滚动平滑推进至 Atrium 两个展区门户 |
| **Stage 1.3**<br/>AI Art 与 Photography 双展区实现 | 实现 AI Art 错落沙龙画廊与 Photography 杂志式横向长廊/留白浏览 | Stage 1.2 | `AiArtWing`、`PhotographyWing`、响应式画幅与悬停微交互 | 1. AI Art 呈现非对称错落画框、悬停抬升倾角与光晕反馈<br/>2. Photography 桌面端支持横向平滑浏览，移动端自然切换为纵向大画幅流<br/>3. 所有图片预留精确宽高比，目标 CLS ≤ 0.02 |
| **Stage 1.4**<br/>Artwork Viewer 无缝展开与 About 空间 | 实现点击画框 FLIP 无缝放大检视器与策展人风格 About 页面 | Stage 1.3 | `ArtworkViewer`、`useArtworkNavigation`、`AboutSpace` | 1. 点击任意画框从原位置自然放大为详情页，显示标题/年份/分类/描述与上/下一张<br/>2. 支持 `Esc`、`←`/`→` 键盘操作与手机触控，关闭后精确回到原画廊滚动位置<br/>3. About 自然融入展馆风格，展示个人介绍、技术栈与 GitHub/联系方式 |
| **Stage 1.5**<br/>全链路质量保障与性能优化 | 完成桌面/移动端响应式、可访问性、60 FPS 动画性能与构建产物校验 | Stage 1.4 | 生产构建包 `dist/`、性能与无障碍自检报告 | 1. `tsc -b && vite build` 及 `eslint` 100% 通过<br/>2. 开启 `prefers-reduced-motion` 后所有复杂位移/视差优雅降级<br/>3. 桌面端滚动与悬停稳定 60 FPS，无未清理的 ScrollTrigger 内存泄漏 |
| **Stage 1.6**<br/>Azure Nginx 静态发布 | 将本地 `dist/` 安全发布至 Azure 80 端口，严格隔离 443 `sing-box` | Stage 1.5 + 远程配置只读核实 | 线上可访问的 HTTP 站点、备份与一键回滚机制 | 1. 80 端口正常返回网站首页及静态资源<br/>2. `sing-box` 服务与 TCP 443 端口零中断、零配置变更 |
| **Phase 2 (v2.0)**<br/>3D 沉浸式展厅与 Shader（后续版本） | 在 v1.0 稳定运行后，按设备性能分级引入 Three.js / R3F 空间相机与 GLSL 悬停波纹 | Stage 1.6 完成且有真实作品库 | 异步懒加载的 `Spatial3DStage`、GLSL 液态色散画框材质、GPU 分级检测器 | 1. 高性能桌面端可开启 WebGL 3D 镜头漫游与 Shader 画框交互<br/>2. 低功耗设备与移动端自动回退至 v1.0 2.5D 模式 |

---

## 9. 测试、质量保障与性能验收计划（Verification Plan）

### 9.1 自动化构建与代码质量检查（Automated Checks）
在每个阶段完成时，必须在 WSL2 本地执行以下验证命令并确保零错误：

```bash
export PATH="/home/csy/.nvm/versions/node/v24.22.2/bin:$PATH"

# 1. TypeScript 严格类型检查（含 erasableSyntaxOnly 与无未使用变量检查）
npx tsc -b

# 2. ESLint 静态代码规范与 React Hooks 规则检查
npm run lint

# 3. 生产环境打包测试与包体积检查
npm run build

# 4. 生产依赖安全审计（必须保持 0 vulnerabilities）
npm audit --omit=dev
```

### 9.2 可测试的性能指标与验收方法（Performance Metrics）
| 指标项 | 目标阈值 | 测试与验收方法 |
| :--- | :--- | :--- |
| **桌面端动画帧率 (FPS)** | **稳定 60 FPS**（单帧耗时 `< 16.6ms`，无超过 `50ms` 的 Long Task） | Chrome DevTools → Performance 面板录制「首屏鼠标视差 → 滚动经过 Atrium → 横向浏览 Photography → 点击展开/关闭作品详情」全流程，检查 Frames 轨无红色掉帧块。 |
| **首屏最大内容绘制 (LCP)** | 本地/高速网络 **`< 1.5s`**，模拟 4G **`< 2.5s`** | 首屏主画框图片带 `fetchpriority="high"` 且禁用首屏主图的 `loading="lazy"`；通过 Lighthouse 面板验证。 |
| **累积布局偏移 (CLS)** | **目标 `≤ 0.02`** | 所有 `ArtworkFrame` 容器均通过元数据中的 `width/height` 预设 CSS `aspect-ratio`；在 Network 面板开启 `Slow 3G` 限速滚动全页，验证图片加载前后排版稳定无跳动。 |
| **首屏 JS 包体积 (Gzip)** | **`< 95 KB`**（React 19 + GSAP Core/ScrollTrigger/Flip） | 检查 `vite build` 终端输出的 gzip 体积统计，确保静态图片不内联进 JS bundle。 |
| **内存与监听清理** | 反复打开/关闭详情页 20 次无内存增长或残留 Tween | 所有 GSAP 动画均包裹在 `useGSAP(..., { scope })` 内；在 DevTools Memory 面板检查无游离 DOM 节点。 |

### 9.3 浏览器交互、响应式与可访问性人工验收清单（Manual Verification）
1. **桌面端交互验收（Windows 浏览器访问 WSL2 `http://localhost:5173`）**：
   - 验证首屏晨雾渐显入场动画；刷新页面并在动画播放 0.3s 时立即滚动鼠标滚轮，确认动画立即平滑让位、不阻塞滚动。
   - 移动鼠标，观察背景天光、中景建筑拱线与首屏主画框的分层视差，确认标题文字保持稳定不晃动。
   - 在 AI Art 与 Photography 展区分别悬停不同画幅作品，检查珍珠白画框抬升、微倾角与高光折射反馈。
   - 点击任意作品打开 `ArtworkViewer`，测试右上角关闭按钮、背景遮罩点击、键盘 `←` / `→` 切换上一张/下一张、以及按 `Esc` 关闭后页面是否精准停留在原画框所在的滚动高度。
2. **移动端与多视口响应式验收（Chrome DevTools 设备仿真：`375x812` iPhone、`768x1024` iPad、`1440x900` 桌面）**：
   - 确认 `< 768px` 下无横向溢出滚动条（`overflow-x` 正常），导航栏可单手点击，作品详情页图片完整保持原宽高比且不超出视口。
   - 确认图片断链兜底：临时将一个作品图片 URL 改为不存在的路径，验证画框内优雅显示晨雾几何典藏占位牌而非裂图图标。
3. **无障碍与减少动画偏好验收（Accessibility & Reduced Motion）**：
   - 全程仅用键盘 `Tab` / `Shift+Tab` / `Enter` / `Esc` 浏览全站：验证所有导航项、展厅入口、画框卡片均具备高对比度深色焦点轮廓（`:focus-visible`），打开 `ArtworkViewer` 时焦点自动移入弹窗内部，关闭后焦点归还至原画框按钮。
   - 在 Chrome Rendering 面板勾选 `Emulate CSS media feature prefers-reduced-motion: reduce`（或点击顶栏动效开关），验证所有视差、3D 倾角、横向固定滚动锁止均立即停用，网站变为安静、克制、流畅的标准画册布局。

---

## 10. Azure Ubuntu 24.04 部署与代理隔离方案

### 10.1 部署红线与架构约束
- **严格构建与运行分离**：Azure 虚拟机仅有 **约 836 MiB 物理内存**，绝不在 Azure 上运行 `npm install`、`tsc` 或 `vite build`（极易触发 OOM 导致系统卡死并波及 `sing-box`）。所有编译构建 100% 在本地 WSL2 完成，仅上传编译后的纯静态产物 `dist/`（总大小仅数 MB）。
- **严格隔离 TCP 443 (`sing-box`)**：
  - 绝不修改 `/etc/sing-box/` 任何配置，绝不重启或停止 `sing-box` 服务。
  - Nginx 站点配置**仅监听 `80` 端口**（`listen 80; listen [::]:80;`），**严禁在 Nginx 中添加 `listen 443`**，避免与 `sing-box` VLESS + Reality 产生端口抢占。

### 10.2 上线前只读安全检查清单（Pre-flight Audit on Azure）
在首次发布前，先通过 SSH 在 Azure 虚拟机上执行以下**纯只读命令**确认环境现状：

```bash
# 1. 确认内存与磁盘余量
free -m && df -h /var/www

# 2. 确认端口占用：443 必须属于 sing-box，80 属于 nginx
sudo ss -tlnp | grep -E ':(80|443)\b'

# 3. 确认现有 Nginx 配置结构，检查是否已有 default 站点
sudo nginx -T | grep -E 'listen |server_name |root '

# 4. 确认 UFW 防火墙状态（确认 80/tcp 是否已放行，且切勿影响 22/tcp 与 443/tcp）
sudo ufw status verbose
```
*(同时在 Azure Portal 虚拟机的 **Networking / Network Security Group (NSG)** 中确认 Inbound Rule 已放行 `TCP 80`)*。

### 10.3 版本化目录结构与 Nginx 站点配置
采用**时间戳版本目录 + 软链接（Symlink）**结构，配合配置校验与重载实现可验证的静态版本发布与回滚流程：

```text
/var/www/between-frames/
├── releases/
│   ├── 20261101-180000/     # 历史版本静态文件
│   └── 20261101-203000/     # 当前版本静态文件
└── current -> /var/www/between-frames/releases/20261101-203000
```

建议的 `/etc/nginx/sites-available/between-frames.conf` 配置（仅监听 80 端口，开启 Gzip 与静态资源分级缓存）：

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name _; # 尚无域名时匹配公网 IP 访问，后续有域名可无缝补充

    root /var/www/between-frames/current;
    index index.html;

    # 安全响应头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # 1. HTML 入口不强缓存，确保每次发版立即生效
    location = /index.html {
        add_header Cache-Control "no-cache, no-store, must-revalidate";
    }

    # 2. Vite 带 Hash 的编译资源 (assets/*) 永久强缓存 1 年
    location ^~ /assets/ {
        expires 1y;
        add_header Cache-Control "public, max-age=31536000, immutable";
        access_log off;
    }

    # 3. 艺术馆图片资源 (/artworks/*) 缓存 30 天
    location ^~ /artworks/ {
        expires 30d;
        add_header Cache-Control "public, max-age=2592000";
        access_log off;
    }

    # 4. 单页应用路由兜底
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### 10.4 标准发布与一键回滚流程
1. **本地构建与打包（WSL2）**：
   ```bash
   npm run lint && npm run build
   tar -czf dist-release.tar.gz -C dist .
   ```
2. **上传并切换软链接（Azure）**：
   ```bash
   # 上传压缩包至 /tmp，解压至新时间戳目录，原子更新 current 软链接
   sudo ln -sfn /var/www/between-frames/releases/$NEW_TAG /var/www/between-frames/current
   # 仅测试并平滑重载 Nginx 80 端口配置，完全不触碰 sing-box
   sudo nginx -t && sudo systemctl reload nginx
   ```
3. **软链接版本回滚方案（Rollback）**：
   若新版本发现任何视觉或资源异常，将 `current` 软链接切回上一个已验证的时间戳目录，并执行 `sudo nginx -t && sudo systemctl reload nginx` 及 HTTP 状态核验：
   ```bash
   sudo ln -sfn /var/www/between-frames/releases/$PREV_TAG /var/www/between-frames/current
   sudo nginx -t && sudo systemctl reload nginx
   ```
4. **后期域名与 HTTPS 演进路径**：
   待购买域名后，由于 `TCP 443` 已被 `sing-box` Reality 占用，推荐采用 **Cloudflare Tunnel (`cloudflared`)** 或 **Cloudflare Flexible/Origin Rule 转发至本地 80 端口**（或利用 `sing-box` Reality 的 `fallback` 回落机制将非代理流量回落至本地 `127.0.0.1:80`），无需改动前端代码即可平滑升级全站 HTTPS。

---

## 11. 主要技术风险与应对策略

| 风险类别 | 具体风险表现 | 预防与应对措施 |
| :--- | :--- | :--- |
| **1. 过度动画与眩晕感** | 视差幅度过大、画框倾斜过度或文字跟随晃动导致访客视觉疲劳 | 严格限制画框 3D 倾角在 `±5deg` 以内（标准值 `±4.8deg`）、背景位移在 `±16px` 以内；**文字层严禁参与鼠标视差**；顶栏常驻一键切换 `Motion: Reduced` 按钮。 |
| **2. 高清图片引发性能骤降与 CLS** | 多张 NovelAI 原图（常为数 MB PNG）直接加载导致带宽占满、页面卡顿与布局跳动 | 强制执行三级图片策略（画廊仅加载 WebP 展示图，点击才加载高清大图）；所有画框强制绑定 `aspect-ratio` 容器；仅首屏图 `eager`，其余全部 `lazy` + `decoding="async"`。 |
| **3. React 19 与 GSAP DOM 状态冲突** | React 重渲染覆盖 GSAP 内联样式，或 `ScrollTrigger` / `Flip` 未清理导致内存泄漏 | 严格使用 `@gsap/react` 的 `useGSAP` Hook 并指定 `scope` 容器 Ref；鼠标高频更新统一使用 `gsap.quickTo` 而非修改 React `useState`（避免每帧触发 React 重渲染）。 |
| **4. 横向滚动长廊在移动端体验不佳** | 桌面端 `pin: true` 横向滚动在手机触屏上可能产生卡滞或手势冲突 | 使用 `gsap.matchMedia()` 进行断点隔离：仅在 `(min-width: 1024px) and (prefers-reduced-motion: no-preference)` 时启用横向固定长廊，移动端自动回退为原生丝滑纵向/横向流。 |
| **5. 2.5D 到未来 3D 升级重构成本** | 第一版写死 DOM 结构导致第二版引入 Three.js 时需要推倒重来 | 数据层（`artworks.ts`）已包含 `spatialLayout.depthLayer` 等空间属性；背景组件 `AmbientArchitecture` 与展厅容器解耦，v2.0 可直接将背景层或 Atrium 替换为懒加载的 R3F `<Canvas>`。 |

---

## 12. 第一阶段（v1.0）具体执行计划与推荐开发优先顺序

本节将第一阶段细化为 **10 个原子级可执行任务（Task 1.1 – Task 1.10）**，粒度可直接交付编码 Agent 按顺序实施与独立验证：

### 推荐开发优先顺序（Development Priority Order）
1. **先立骨骼与视觉基底（Task 1.1 – 1.3）**：版本控制 → 设计令牌与字体 → 类型化数据与高审美晨雾占位图。
2. **再造核心视觉器物（Task 1.4 – 1.5）**：珍珠白立体画框（`ArtworkFrame`）+ 建筑光影背景与顶栏导航。
3. **自上而下贯通空间叙事（Task 1.6 – 1.7）**：Entrance 首屏仪式感 → Atrium 中央展厅 → AI Art 沙龙展区 → Photography 摄影长廊。
4. **收口闭环交互与个人空间（Task 1.8 – 1.10）**：FLIP 作品详情检视器 → About 策展人空间 → 全链路响应式/性能/无障碍验收。

### 原子任务拆解表

| 任务编号 | 任务名称 | 涉及文件 | 具体实施内容 | 完成验证标准 |
| :--- | :--- | :--- | :--- | :--- |
| **Task 1.1** | Git 初始化与依赖安装 | `.git`、`package.json`、`src/main.tsx` | 1. 执行 `git init` 并创建初始模板 baseline commit<br/>2. 安装 `gsap`、`@gsap/react`<br/>3. 在 `src/main.tsx` 顶层统一注册 `gsap.registerPlugin(useGSAP, ScrollTrigger, Flip, ScrollToPlugin)` | `git log -n 1` 可见初始提交；`npm ls gsap @gsap/react` 正常；`npx tsc -b` 通过 |
| **Task 1.2** | 晨雾艺术馆设计令牌与排版基线 | `index.html`、`src/styles/tokens.css`、`src/styles/animations.css`、`src/index.css` | 1. 在 `index.html` 配置标题与 `Cormorant Garamond` + `Plus Jakarta Sans` 字体<br/>2. 编写完整 CSS 变量（奶油白 `#F7F3EC`、雾蓝 `#DCE7F2`、珍珠白 `#F8F9FB`、暖炭黑 `#2F3440` 等）<br/>3. 重写 `src/index.css`，彻底移除 Vite 窄框与深色/紫色样式 | 浏览器打开呈全屏奶油白柔和质感，字体层级清晰，无暗色模式反色问题 |
| **Task 1.3** | 作品元数据模型与晨雾艺术占位图库 | `src/types/gallery.ts`、`src/data/artworks.ts`、`src/data/profile.ts`、`public/artworks/placeholders/*` | 1. 使用 `as const` 定义作品与分类类型（兼容 `erasableSyntaxOnly`）<br/>2. 生成 12 幅具有晨雾建筑/光影意境的高清 SVG 占位艺术图<br/>3. 编写 6 幅 AI Art + 6 幅 Photography 元数据与个人档案配置 | `npx tsc -b` 零错误；所有占位图片路径在浏览器中可正常访问且含精确宽高比 |
| **Task 1.4** | 环境建筑光影层与常驻毛玻璃顶栏 | `src/hooks/useReducedMotion.ts`、`src/components/layout/AmbientArchitecture.tsx`、`GalleryHeader.tsx` | 1. 实现系统 `prefers-reduced-motion` + 手动切换 Hook<br/>2. 实现包含雾蓝天光晕染、极简拱廊细线与晨雾层的 `AmbientArchitecture`<br/>3. 实现顶部 `BETWEEN FRAMES` 标识、四区域平滑导航与动效偏好按钮 | 顶栏导航点击可平滑定位；点击动效开关可在根元素切换 `data-motion="reduced"` |
| **Task 1.5** | 珍珠白立体画框组件 (`ArtworkFrame`) | `src/components/frame/ArtworkFrame.tsx`、`ArtworkFrame.module.css` | 1. 实现三层画框结构（珍珠白斜面外框 + 象牙白卡纸内衬 + 玻璃微折射高光）<br/>2. 使用 `gsap.quickTo` 实现悬停微抬升、框内 `±4.8deg`（上限 `±5deg`）3D 倾角与柔和灰蓝阴影变化<br/>3. 实现 `aspect-ratio` 预留、懒加载渐显与 `onError` 典藏版画兜底 | 画框悬停细腻跟手、离开平滑回正；断链图片自动显示优雅占位牌；预留宽高比且 CLS ≤ 0.02 |
| **Task 1.6** | Entrance 沉浸式首页与鼠标多层视差 | `src/hooks/usePointerParallax.ts`、`src/components/sections/EntranceHero.tsx` | 1. 实现首屏主标题 `Between Frames`、副标题、介绍文案、悬浮代表作画框与 `Enter Gallery` / `Scroll to Explore`<br/>2. 实现 1.35s 晨雾揭幕入场时间轴（滚动或点击立即跳过）<br/>3. 实现远景、中景建筑与主画框的鼠标阻尼视差（文字层固定不动） | 首屏仪式感鲜明，鼠标移动空间纵深自然，滚动时无任何卡滞 |
| **Task 1.7** | Atrium 中央展厅与滚动空间推进 | `src/components/sections/AtriumHall.tsx` | 1. 实现连接首屏与两大展区的 CSS 3D 拱廊空间<br/>2. 使用 `ScrollTrigger` 实现从首屏向下滚动时的透视推进过渡<br/>3. 构建 **AI Art** 与 **Photography** 两个立体门户画框，支持点击直达对应展区 | 向下滚动具有自然步入展厅的空间推进感，点击门户或顶栏均可直达目标展翼 |
| **Task 1.8** | AI Art 沙龙展区与 Photography 摄影长廊 | `src/components/sections/AiArtWing.tsx`、`PhotographyWing.tsx` | 1. **AI Art**：实现 12 列非对称错落画框网格，支持画幅交错、悬停微形变与环境色晕<br/>2. **Photography**：桌面端通过 `ScrollTrigger` 实现杂志式横向平滑长廊（配进度指示与充裕留白），移动端通过 `gsap.matchMedia()` 自动切换为纵向大画幅画册流 | 两个展区既保持统一的奶油白/雾蓝设计语言，又呈现出鲜明的气质差异（AI Art 灵动、Photography 克制） |
| **Task 1.9** | Artwork Viewer 无缝检视器与 About 个人空间 | `src/hooks/useArtworkNavigation.ts`、`src/components/viewer/ArtworkViewer.tsx`、`src/components/sections/AboutSpace.tsx` | 1. 使用 GSAP `Flip` 实现点击画框从原位无缝展开至全屏检视器，关闭后缩回原位并保持滚动高度<br/>2. 实现大图自适应宽高比、AI/摄影分类标识、作品描述、可选参数、上/下一张切换、键盘 `Esc`/`←`/`→` 与手机触控<br/>3. 实现融入展馆美学的 `AboutSpace`（简介、兴趣、技术栈、GitHub、联系方式与 Creative Lab 预告） | 点击任意作品展开/收起流畅无跳动；键盘与触屏操作完备；About 页面精致不模板化 |
| **Task 1.10** | 全站联调、构建验证与部署脚本准备 | `src/App.tsx`、`scripts/deploy-azure.sh` | 1. 串联全部展区与 URL Hash 状态同步<br/>2. 执行 `tsc -b`、`npm run lint`、`npm run build`、`npm audit --omit=dev`<br/>3. 编写供 Stage 1.6 使用的 Azure 静态发布与回滚辅助脚本模板 | 所有自动化检查 100% 通过，桌面与移动端预览达到可公开展示品质 |

---

## 13. 六批次阶段性交付方案与人工验收关卡规范（Batch A – Batch F）

为确保视觉审美与工程质量可控，整个 V1.0 实施拆分为 **六个独立交付批次（交付 A — 交付 F）**，每批次单独立项、独立验证、独立 Git 提交，并在用户明确批准后方可进入下一批次（Three.js / R3F / Shader 保留至 V2.0）。

### 13.1 六批次全景执行矩阵（任务、文件、成果、验收与回滚边界）

| 批次 | 1. 具体执行任务 | 2. 预期修改/新增文件 | 3. 可供查看的实际成果 | 4. 自动化与人工验收标准 | 5. Git 提交与回滚边界 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **交付 A**<br/>工程基础与视觉设计系统<br/>*(Stage 1.0 + 1.1)* | 1. 初始化 Git 基线提交<br/>2. 安装 `gsap` 与 `@gsap/react` 并在入口注册插件<br/>3. 建立奶油白/雾蓝/珍珠白设计令牌（`tokens.css`）、全局动画规范与字体引入<br/>4. 建立类型化作品数据与 12 幅明确标记的晨雾艺术 SVG 占位图<br/>5. 实现环境建筑光影背景（`AmbientArchitecture`）、顶栏（`GalleryHeader`）、珍珠白立体画框（`ArtworkFrame`）及**可视化设计系统与画框材质样板页（Design System Atelier）** | - `.git/` (init)<br/>- `package.json`, `package-lock.json`<br/>- `index.html`, `src/main.tsx`, `src/index.css`<br/>- `src/styles/tokens.css`, `src/styles/animations.css`<br/>- `src/types/gallery.ts`, `src/data/artworks.ts`, `src/data/profile.ts`<br/>- `public/artworks/placeholders/*.svg`<br/>- `src/hooks/useReducedMotion.ts`<br/>- `src/components/layout/AmbientArchitecture.tsx`, `GalleryHeader.tsx`<br/>- `src/components/frame/ArtworkFrame.tsx` (+ `.module.css`)<br/>- `src/components/atelier/DesignSystemShowcase.tsx` (+ `.module.css`)<br/>- `src/App.tsx` (挂载样板页) | 浏览器可交互预览的 **「Between Frames 视觉系统与材质样板间」**：<br/>- 奶油白+雾蓝晨光建筑透视背景<br/>- 色板色卡、衬线/无衬线排版层级展示<br/>- 珍珠白画框三层物理材质（外框斜面、卡纸内衬、微折射层）及 `3:4`、`16:9`、`1:1` 悬停微倾角与断链兜底实测样板<br/>- 顶栏 Reduced Motion 实时切换验证 | **自动化**：`tsc -b`、`npm run lint`、`npm run build` 零错误；`npm audit --omit=dev` 0 漏洞。<br/>**人工**：检查色调是否明亮柔和（无暗黑/紫蓝 SaaS 感）、字体搭配是否优雅、珍珠白画框悬停光影与倾角是否自然。 | - 基线：`chore: initial Vite + React + TypeScript project baseline`<br/>- 交付提交：`feat(batch-a): establish design tokens, pearl frame component, and visual system showcase`<br/>- 安全回滚：`git revert <batch-a-sha>` 或 `git switch -c rollback/batch-a <baseline-sha>` |
| **交付 B**<br/>沉浸式首页与中央展厅<br/>*(Stage 1.2 · 强制视觉关卡)* | 1. 实现 `usePointerParallax` 桌面端多层阻尼视差 Hook<br/>2. 实现 `EntranceHero`（5.1 沉浸式首屏：晨雾揭幕时间轴、悬浮代表作画框、主副标题、`Enter Gallery`、`Scroll to Explore`）<br/>3. 实现 `AtriumHall`（5.2 中央展厅：CSS 3D 拱廊景深推进、AI Art 与 Photography 双展翼立体门户画框）<br/>4. 提供样板页切换开关或整合至主空间流 | - `src/hooks/usePointerParallax.ts`<br/>- `src/components/sections/EntranceHero.tsx` (+ `.module.css`)<br/>- `src/components/sections/AtriumHall.tsx` (+ `.module.css`)<br/>- `src/App.tsx` | 完整的 **Entrance 首屏仪式感入场 + 鼠标空间分层视差 + 向下滚动步入 Atrium 中央展厅** 连续空间体验 | **自动化**：`tsc -b`、`npm run lint`、`npm run build` 通过。<br/>**人工（强制视觉关卡）**：首屏入场动画柔和且滚动可立即跳过；鼠标移动时远景/建筑/画框层次分明且文字不动；滚动进入 Atrium 具备空间推进感。 | - 提交：`feat(batch-b): implement Entrance hero ritual and Atrium spatial hall`<br/>- 安全回滚：`git revert <batch-b-sha>` 或 `git switch -c rollback/batch-b <batch-a-sha>` |
| **交付 C**<br/>AI Art 与 Photography 双展区<br/>*(Stage 1.3 · 强制视觉关卡)* | 1. 实现 `AiArtWing`（5.3 NovelAI 插画展区：12 列非对称沙龙错落网格、画幅节奏切换、鼠标悬停微形变与环境光晕染色）<br/>2. 实现 `PhotographyWing`（5.4 摄影展区：桌面端 `ScrollTrigger` 杂志式横向平滑走廊 + 移动端 `gsap.matchMedia` 纵向大画幅画册流）<br/>3. 严格区分并标注占位素材与真实作品接口 | - `src/components/sections/AiArtWing.tsx` (+ `.module.css`)<br/>- `src/components/sections/PhotographyWing.tsx` (+ `.module.css`)<br/>- `src/App.tsx` | 可从首屏/Atrium/顶栏顺畅游览的 **AI Art 插画馆** 与 **Photography 摄影长廊** 双展区完整画廊 | **自动化**：`tsc -b`、`npm run lint`、`npm run build` 通过。<br/>**人工（强制视觉关卡）**：AI Art 错落有致不呆板；Photography 留白克制优雅，桌面横向与移动纵向浏览顺畅；图片预留宽高比无肉眼可见布局跳动。 | - 提交：`feat(batch-c): build asymmetric AI Art wing and horizontal Photography corridor`<br/>- 安全回滚：`git revert <batch-c-sha>` 或 `git switch -c rollback/batch-c <batch-b-sha>` |
| **交付 D**<br/>Artwork Viewer 与 About<br/>*(Stage 1.4)* | 1. 实现 `useArtworkNavigation`（激活状态、上下张切换、键盘 `Esc`/`←`/`→`、URL Hash 同步）<br/>2. 实现 `ArtworkViewer`（5.5 基于 GSAP `Flip` 的原位放大/缩回全屏检视器、美术馆铭牌、分类标识、可选参数、相邻大图预加载）<br/>3. 实现 `AboutSpace` 与 `GalleryFooter`（5.6 策展人个人空间、技术栈、GitHub/联系入口与 Creative Lab 预留位） | - `src/hooks/useArtworkNavigation.ts`<br/>- `src/components/viewer/ArtworkViewer.tsx` (+ `.module.css`)<br/>- `src/components/sections/AboutSpace.tsx` (+ `.module.css`)<br/>- `src/components/layout/GalleryFooter.tsx` (+ `.module.css`)<br/>- `src/utils/imageAssets.ts`<br/>- `src/App.tsx` | 点击任意画框无缝展开详情并原位缩回的完整闭环，以及融入艺术馆美学的 About 个人空间 | **自动化**：`tsc -b`、`npm run lint`、`npm run build` 通过。<br/>**人工**：点击画框放大与关闭缩回自然，关闭后保持原滚动位置；键盘与触控切换正常；About 融入整体色调无简历模板感。 | - 提交：`feat(batch-d): add FLIP ArtworkViewer modal and curator About space`<br/>- 安全回滚：`git revert <batch-d-sha>` 或 `git switch -c rollback/batch-d <batch-c-sha>` |
| **交付 E**<br/>性能、响应式、无障碍与完整验收<br/>*(Stage 1.5)* | 1. 全站桌面/平板/手机多断点精细调优<br/>2. 键盘 `Tab` 焦点环、模态框焦点陷阱、`aria-*` 语义及 `prefers-reduced-motion` 全面核查<br/>3. 结合实际测试环境测量帧率表现、LCP、CLS 与包体积，修复潜在重渲染或未释放监听器 | - 各组件 `.module.css` 与无障碍属性微调<br/>- `src/styles/animations.css`<br/>- `README.md`（更新项目运行与替换作品说明） | 达到生产上线标准的 **Between Frames V1.0 完整候选发布版（RC）** 及实测质量报告 | **自动化**：`tsc -b`、`npm run lint`、`npm run build`、`npm audit --omit=dev` 全部通过。<br/>**人工**：桌面与移动端视口无溢出；纯键盘可完整浏览；开启减少动画后立即静态化；输出真实构建体积与性能测量数据。 | - 提交：`perf(batch-e): polish responsive layout, accessibility focus, and animation cleanup`<br/>- 安全回滚：`git revert <batch-e-sha>` 或 `git switch -c rollback/batch-e <batch-d-sha>` |
| **交付 F**<br/>Azure Nginx 正式部署<br/>*(Stage 1.6)* | 1. 编写本地构建与远程发布/回滚脚本 `scripts/deploy-azure.sh`<br/>2. 只读核实 Azure Ubuntu 24.04 内存、磁盘、UFW、NSG、Nginx 及 `sing-box` 443 端口状态<br/>3. 将本地 `dist/` 发布至 `/var/www/between-frames/releases/<timestamp>` 并切换 `current` 软链接，配置 Nginx 80 端口 | - `scripts/deploy-azure.sh`<br/>- `scripts/nginx-between-frames.conf`<br/>- *(经用户确认后)* 远程 `/var/www/between-frames/` 与 `/etc/nginx/sites-available/between-frames.conf` | 线上公网 IP（80 端口）可正式访问的 **Between Frames** 网站，且 `sing-box` 443 代理服务零受影响 | **自动化**：`sudo nginx -t` 通过，`curl -I http://<azure-ip>` 返回 `200 OK`。<br/>**人工**：公网浏览器访问正常；验证 `sing-box` 进程 PID 与 TCP 443 监听前后完全一致；验证软链接一键回滚有效。 | - 提交：`ops(batch-f): add Azure Nginx static deployment config and atomic release script`<br/>- 线上回滚：`ln -sfn <prev-release> current && systemctl reload nginx` |

### 13.2 各批次之间的依赖关系与核心风险管控

```mermaid
flowchart LR
  Base["Git Baseline"] --> BA["交付 A: 工程与视觉样板<br/>(审美方向确认关卡)"]
  BA -->|用户批准| BB["交付 B: 首屏与中央展厅<br/>(强制视觉关卡 1)"]
  BB -->|用户批准| BC["交付 C: AI Art & Photo 双展区<br/>(强制视觉关卡 2)"]
  BC -->|用户批准| BD["交付 D: 作品检视器与 About<br/>(功能闭环关卡)"]
  BD -->|用户批准| BE["交付 E: 性能/响应式/无障碍<br/>(上线准入关卡)"]
  BE -->|用户批准| BF["交付 F: Azure Nginx 部署<br/>(443 隔离与回滚验证)"]
```

- **批次依赖关系**：
  - **交付 B、C、D** 均强依赖 **交付 A** 确立的 CSS 令牌、`ArtworkFrame` 画框组件与 `artworks.ts` 数据契约；因此在交付 A 中提前通过可视化样板间确认配色、字体、背景光影与画框材质，可从源头避免后续返工。
  - **交付 D（Artwork Viewer）** 依赖 **交付 B、C** 中画廊画框的 DOM 节点与 `data-flip-id` 标记以实现原位缩放过渡。
  - **交付 F（Azure 部署）** 严格依赖 **交付 E** 验收通过的本地 `dist/` 静态产物，绝不在 836 MiB 内存的 Azure 主机上执行构建。
- **阶段关键风险**：
  - **交付 A/B/C 审美偏差风险**：若背景过暗、画框玻璃感过重或字体比例失调，立即在当前批次迭代样式令牌，绝不带病进入下一批。
  - **交付 C/D 动画与滚动冲突风险**：横向 `ScrollTrigger` 与全屏 `Flip` 检视器同时存在时，打开检视器必须锁定原滚动位置而不触发 `ScrollTrigger.refresh()` 重排。
  - **交付 F 代理服务冲突风险**：Nginx 配置严禁包含 `443` 端口监听，部署前后必须对比 `ss -tlnp` 中 `sing-box` 的监听状态。

### 13.3 每批次完成后提交给用户的标准报告模板与共享进度维护要求

每完成一个交付批次（或完成审查修复），开发 Agent（Gemini）必须先同步更新项目共享进度文档 [`docs/progress.md`](file:///home/csy/projects/personal_website/docs/progress.md)（记录当前阶段、已完成任务、待解决问题、最近 Git 提交、阶段交付报告及下一步计划），供审查 Agent（Claude Opus / `between-frames-reviewer`）与用户直接查阅，随后严格按以下结构输出真实交付报告并暂停等待批准：

```markdown
## 【交付 X 完成报告】<批次名称>

### 1. 仓库状态与前置核实
- 工作目录：`/home/csy/projects/personal_website`
- 前置 Git 基线 Commit：`<prev-commit-sha>`
- 实际依赖版本核实：`<react / vite / typescript / gsap 等实际安装版本>`
- 共享进度文档状态：已同步更新 `docs/progress.md`

### 2. 本批实际修改/新增文件清单
- `[NEW / MODIFY / DELETE]` `<文件链接>`：`<职责与修改说明>`

### 3. 本批交付成果与可视化预览说明
- 核心实现内容：`<本批完成的视觉/组件/交互摘要>`
- 本地预览地址：`http://localhost:<port>`
- 桌面端与移动端截图 / 人工检查路径：`<内嵌截图或详细人工核对步骤>`

### 4. 自动化验证真实结果
- TypeScript 类型检查 (`npx tsc -b`)：`<通过/失败 + 真实输出>`
- ESLint 检查 (`npm run lint`)：`<通过/失败 + 真实输出>`
- 生产构建 (`npm run build`)：`<通过/失败 + 产物大小真实数据>`
- 依赖审计 (`npm audit --omit=dev`)：`<真实结果>`

### 5. Git 提交与安全回滚说明
- 本批 Git Commit：`<new-commit-sha> (<commit-message>)`
- 安全回滚方式：确认 `git status` 干净后，使用 `git revert --no-edit <new-commit-sha>` 或切出恢复分支 `git switch -c rollback/<batch> <prev-commit-sha>`（避免直接使用破坏性的 `git reset --hard`）

### 6. 遗留问题与下一批准入请求
- 当前已知限制/待替换占位说明：`<明确区分占位素材与后续阶段功能>`
- **请您审阅当前批次网页效果（或交由 Claude Opus Reviewer 审查），确认无误并明确批准后，我将开始实施下一批次。**
```

### 13.4 多 Agent 协作与知识交接机制（Gemini 开发 ↔ Claude Opus 审查）

1. **共享基准文件体系**：
   - [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md)：正式六阶段开发计划与验收标准。
   - [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md)：长期有效的项目视觉设计规范、技术约束、安全红线与开发/审查协作规则。
   - [`docs/progress.md`](file:///home/csy/projects/personal_website/docs/progress.md)：实时维护的阶段进度、已完成任务、阶段交付报告、待解决问题、最近 Git 提交与下一步计划。
2. **强制交接纪律**：
   - **Gemini 开发 Agent**：每完成一个交付批次（`交付 A` – `交付 F`）或审查修复后，必须将最新状态与交付报告写入 `docs/progress.md`，严禁未获批准提前进入下一阶段。
   - **Claude Opus 审查 Agent (`between-frames-reviewer`)**：每次审查前必须读取 `AGENTS.md` 与 `docs/progress.md`，对 `implementation_plan.md` 优先读取当前阶段相关章节（必要时才读全文），并结合实际源码/Git diff 审查，不依赖 Gemini 的聊天记忆。
