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
2. **双展区差异化视觉、动态作品集合与交互（P0 · `[2026-11-02 需求补充与调整]`）**：
   - **动态作品集合能力（增删改查 / 隐藏 / 排序）**：现有 12 幅占位图仅为测试素材而非固定上限。两大展区均由结构化数据动态驱动（支持 `published?: boolean` 隐藏下架、`order?: number` 自定义排序、稳定唯一 `id`），兼容 `0` 幅、单幅、少量及 `20+` 幅作品规模，新增或删除作品无需修改组件源码。
   - **AI Art（NovelAI 插画展区）**：不规则但遵循黄金比例网格秩序的错落画框排布（Salon / Editorial Asymmetry），具备悬浮、鼠标驱动 3D 倾角、柔和环境光晕染色与细节浮现。
   - **Photography（个人摄影展区）**：克制、大画幅杂志式留白排版。**桌面端（`>= 1024px`）**采用纵向滚动驱动横向画廊长廊推进（GSAP `ScrollTrigger`）；**手机端/平板端（`< 1024px`）主方案**采用**横向触摸滑动摄影长廊（Horizontal Touch-Swipe Corridor + CSS `scroll-snap-type: x mandatory`）**，保留单张作品独立留白与左右翻看画册仪式感（**备选回退方案**：纵向单作品分段吸附浏览，仅作设计兜底，不同时维护两套移动端实现）。
3. **双面画框翻转（Artwork Frame 3D Flip）与全屏检视器（Artwork Viewer）（P0 · `[2026-11-02 需求补充与调整]`）**：
   - **交互职责明确分离**：
     1. **点击作品画框主体（Frame Body Click）**：触发 **3D Y 轴双面画框翻转（`rotateY(180deg)`）**，将画框原位翻转至珍珠白背面档案卡（NovelAI 生成参数与精选 Prompt / Photography 拍摄时间、故事与 EXIF 参数），再次点击或点击背面返回按钮翻回正面画作。
     2. **点击画框专属放大按钮（Dedicated Expand Button）**：基于 **GSAP `Flip`** 原理将画框无缝放大至全屏模态检视层 `ArtworkViewer`，保持原图真实宽高比（自适应竖幅、横幅、方幅），并支持在全屏检视器内同步查阅作品背面档案。
   - 支持上一幅/下一幅切换、键盘快捷键（`Esc` 关闭或翻回正面、`←`/`→` 切换、`Enter`/`Space` 翻转画框、`Tab` 焦点陷阱）、移动端触控滑动以及关闭后精准回到原画框滚动位置。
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
5. **双面物理画框背面档案卡（Backface Curatorial Archive Card · `[2026-11-02 需求补充：Batch D 实现]`）**：
   - 在 Batch D 中，`ArtworkFrame` 升级为**双面立体器物**（外层 `perspective: 1200px`，旋转内层 `transform-style: preserve-3d`）：
     - **正面（Front Face，`rotateY(0deg)`，`backface-visibility: hidden`）**：三层物理画框 + 作品画面 + 右上/右下角克制的「全屏放大检视（Expand to Viewer）」独立图标按钮。
     - **背面（Back Face，`rotateY(180deg)`，`backface-visibility: hidden`）**：与正面外框完全同尺寸（零布局跳动）的珍珠白/暖象牙典藏档案卡，顶部带作品编号与类别印记，中部为可独立内部滚动（`overflow-y: auto; overscroll-behavior: contain`）的元数据区（NovelAI 生成参数与精选 Prompt / Photography 拍摄时间、背后故事与 EXIF 参数），底部为「翻回正面（Return to Artwork）」与「全屏检视（Open Viewer）」操作栏。

### 3.4 空间背景、布局与响应式规则
- **背景建筑语言**：使用多层 SVG 极简几何拱廊线条（`1px` 雾蓝/暖灰渐变线）、顶部径向天光漫射（`radial-gradient`）与 CSS 3D 远景透视平面，营造「晨光穿过雾蓝玻璃穹顶洒在奶油白展墙」的空间感。
- **响应式断点体系（`[2026-11-02 需求补充与调整]`）**：
  - **Desktop Large (`>= 1440px`)**：12 列非对称艺术馆网格，最大内容容器 `1600px`，两侧保留充足建筑感呼吸留白（`clamp(2rem, 6vw, 6rem)`）。
  - **Desktop / Laptop (`1024px – 1439px`)**：12 列网格，保留完整鼠标 3D 视差、画框倾角与摄影展区纵向滚动驱动横向平滑走廊（GSAP `ScrollTrigger`）。
  - **Tablet & Mobile (`< 1024px`)**：
    - **AI Art 展区**：平板端（`768px – 1023px`）为 6 列错落双栏画廊，手机端（`< 768px`）为非对称单栏画册流；关闭鼠标跟随视差。
    - **Photography 展区（`[2026-11-02 方案调整]`）**：
      - **主方案（Primary — Batch C 实施）**：**手机端/平板端横向触摸滑动摄影长廊（Horizontal Touch-Swipe Corridor）**。使用原生横向滚动容器 + CSS `scroll-snap-type: x mandatory`（单张居中吸附 `scroll-snap-align: center`），每幅摄影画框保持独立大留白与底部常驻铭牌，支持手指自然左右滑动翻阅、键盘 `←`/`→` 焦点导航，并配置 `touch-action: pan-x pan-y` 与合理纵向留白，确保用户在摄影区上下滑动时仍能顺畅离开当前区域进入 `About`。
      - **备选方案（Backup — 仅作视觉验收回退预案）**：**纵向单作品分段吸附浏览（Vertical Per-Artwork Scroll-Snap）**。仅当用户在 Batch C 视觉验收后认为移动端横向长廊手感不理想时切换采用，不与主方案同时冗余开发。

---

## 4. 页面架构与导航流程

### 4.1 站点结构与空间叙事流（Mermaid 架构图）

```mermaid
flowchart TD
  subgraph Viewport["全屏连续空间容器 (Single-Page Spatial Flow + URL Hash/State Sync)"]
    Header["顶部常驻导航栏 (GalleryHeader)<br/>Logo: BETWEEN FRAMES | Home · AI Art · Photography · About | 动效开关"]
    
    Entrance["5.1 Entrance — 沉浸式首屏入口<br/>晨雾天光背景 + 悬浮代表作画框 + 主副标题 + Enter Gallery"]
    Atrium["5.2 Atrium — 中央展厅 (空间分流枢纽)<br/>CSS 3D 拱廊透视 + 左右双展翼门户画框 (动态统计已发布藏品数)"]
    
    subgraph Wings["两大核心展翼 (由 published 作品集合动态驱动)"]
      AIArt["5.3 AI Art 展区 (NovelAI 插画馆)<br/>非对称沙龙画框矩阵 + 鼠标微形变 + 柔和环境色晕"]
      Photo["5.4 Photography 展区 (光影摄影长廊)<br/>桌面端 ScrollTrigger 横向走廊 + 手机端横向触控吸附长廊"]
    end
    
    About["5.6 About — 策展人个人空间<br/>个人介绍 · 审美与技术栈 · GitHub/联系方式 · Creative Lab 预告"]
  end

  Backface["6.8 ArtworkFrame 背面档案卡 (In-Place 3D Y-Axis Flip)<br/>NovelAI 生成参数/Prompt 或 摄影故事/时间/EXIF + 内部滚动 + 翻回正面"]
  Viewer["5.5 Artwork Viewer — 沉浸式作品检视层 (Modal / GSAP Flip Shared Transition)<br/>高清大图 + 类别徽章 + 完整档案/参数 + 上下张切换 + 原位返回"]

  Header -->|平滑空间定位 / 快速跳转| Entrance
  Header -->|平滑空间定位 / 快速跳转| AIArt
  Header -->|平滑空间定位 / 快速跳转| Photo
  Header -->|平滑空间定位 / 快速跳转| About

  Entrance -->|点击 Enter Gallery 或向下滚动推进| Atrium
  Atrium -->|选择左翼门户 / 滚动推进| AIArt
  Atrium -->|选择右翼门户 / 切入长廊| Photo
  AIArt -->|展厅过渡长廊| Photo
  Photo -->|向下滚动步入| About

  Entrance -.->|点击画框主体: 3D 翻转| Backface
  AIArt -.->|点击画框主体: 3D 翻转| Backface
  Photo -.->|点击画框主体: 3D 翻转| Backface
  Backface -.->|再次点击 / 返回按钮 / Esc| Viewport

  Entrance ==>|点击画框专属放大按钮 (GSAP Flip)| Viewer
  AIArt ==>|点击画框专属放大按钮 (GSAP Flip)| Viewer
  Photo ==>|点击画框专属放大按钮 (GSAP Flip)| Viewer
  Viewer ==>|关闭 / Esc / 返回原滚动位置| Viewport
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

[5.3 AI Art 错落沙龙展区]                       [5.4 Photography 横向杂志画廊 (桌面/移动)]
+------------------------------------------+   +------------------------------------------+
| I. IMAGINED REALMS (NovelAI)  [All|3:4]  |   | II. CAPTURED LIGHT (Photography)  01/N   |
|  +-------------+                         |   |  +------------------+   +-------------+  |
|  |   作品 01    |      +---------------+  |   |  |                  |   |             |  |
|  |  (3:4 竖幅)  |      |    作品 02    |  |   |  |   大幅横向摄影    |   |  竖幅人文   |  |
|  +-------------+      |   (4:5 画幅)  |  |   |  |   宽卡纸典藏框    |   |  充足留白   |  |
|   No.01 · 2026        +---------------+  |   |  +------------------+   +-------------+  |
|        +--------------------+            |   |   Tokyo, 2025 · 50mm     Kyoto · 35mm    |
|        |    作品 03 (16:9)   |            |   |  <== 桌面滚动推进 / 手机横向滑动吸附 ==>  |
+------------------------------------------+   +------------------------------------------+
```

### 4.3 各模块与组件职责说明
1. **`GalleryHeader`**：固定在视口顶部的半透明珍珠白毛玻璃导览栏；负责当前所处展区高亮指示、锚点平滑定位，以及提供显式的 **「Motion: Active / Reduced」** 体验开关（尊重用户控制权）。
2. **`AmbientArchitecture`**：底层固定背景层，承载奶油白基底、雾蓝天光径向光晕与 SVG 极简建筑透视拱线，根据全局滚动进度与鼠标位置产生极轻微的景深位移。
3. **`EntranceHero`**：首屏仪式感入口；管理入场晨雾揭幕时间轴（支持任意滚动或点击立即跳过等待），承载代表作 `ArtworkFrame` 与主文案。
4. **`AtriumHall`**：中央分流展厅；通过两座带有立体景深角度的门户画框（Portal Card）预览 AI Art 与 Photography 的代表作、动态统计的已发布藏品数量与策展导言。
5. **`AiArtWing`（`[2026-11-02 动态集合升级]`）**：NovelAI 插画展厅；由 `published !== false` 的 AI Art 作品数组动态渲染（按 `order` 排序），采用 12 列非对称错落网格（当未显式指定 `spatialLayout` 时按索引周期性自动分配错落节奏，支持 0 幅空状态、单幅、少量及 20+ 幅规模），每幅画框配备独立的悬停微倾角与色彩光晕反馈。
6. **`PhotographyWing`（`[2026-11-02 移动端横向长廊升级]`）**：个人摄影展厅；由 `published !== false` 的 Photography 作品数组动态计算轨道总宽与进度刻度（绝不硬编码 6 或 12）。**桌面端（`>= 1024px` 且未开启减少动画）**采用 GSAP `ScrollTrigger` 驱动的横向杂志长廊；**移动端（`< 1024px`）或 `Motion: Reduced` 模式**采用原生横向触摸滑动 + CSS `scroll-snap-type: x mandatory` 单张居中吸附长廊（备选方案为纵向分段吸附）。
7. **`ArtworkFrame`（`[2026-11-02 双面画框翻转升级 · Batch D 落地]`）**：核心珍珠白立体画框组件；Batch A–C 承载三层物理画框、宽高比锁定与 `±4.8°` 悬停微倾角；Batch D 扩展为**正反双面 3D 器物**——点击画框主体原位 `rotateY(180deg)` 翻转展示背面档案卡（NovelAI 参数或摄影故事/EXIF），点击画框角落专属放大按钮则触发 `ArtworkViewer` 全屏检视。
8. **`ArtworkViewer`**：全屏模态作品检视器；基于原生语义化 `<dialog>` 或 Portal + 焦点管理实现，利用 GSAP `Flip` 完成从画廊画框外层容器到全屏大图的共享元素无缝过渡，并内置创作档案面板开关。
9. **`AboutSpace`**：个人空间与页脚；以「策展人档案（Curator Profile）」呈现个人简介、兴趣、技术栈矩阵、GitHub 与联系入口，并预留 `Future Wing: Creative Lab` 展位。

---

## 5. 核心动态交互设计规范（8 大动效全链路定义 · `[2026-11-02 补充更新]`）

| 动效模块 | 触发条件 | 响应行为与参数规范 | 退出/恢复方式 | 移动端替代方案 (`< 1024px`) | `prefers-reduced-motion` 降级方案 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **6.1 首屏入场动画**<br/>(Morning Reveal) | 页面首次挂载且首屏主图解码完成（或超时 600ms 兜底） | 总时长 `1.35s`，`power3.out`：<br/>1. `0.0s`：晨雾光晕透明度 `0 → 1`<br/>2. `0.15s`：主画框 `scale(0.96 → 1)`，`filter: blur(8px → 0px)`，`autoAlpha: 0 → 1`<br/>3. `0.35s`：主标题与副标题按行错位 `y: 18 → 0` 浮现 | 播放完毕后释放 `will-change` 与 `filter`；若用户在动画期间**发生任何滚动或点击**，立即 `tl.progress(1)` 跳过动画直接可交互 | 保持相同时序，但取消 `blur()` 滤镜动画（避免移动 GPU 掉帧），仅使用 `opacity` 与 `translateY` | `duration: 0`，所有首屏元素直接以最终清晰状态呈现 |
| **6.2 鼠标空间视差**<br/>(Layered Parallax) | 桌面端鼠标在视口内移动（`pointermove`） | 使用 `gsap.quickTo()` 阻尼插值（`duration: 0.65, ease: "power3.out"`）：<br/>- 远景雾蓝天光：`±8px`<br/>- 中景建筑拱线：`±16px`<br/>- 首屏主画框：`±12px` 位移 + `±2.5deg` 3D 旋转<br/>- **所有文字层保持绝对稳定 (`0px`)** | 鼠标移出窗口（`pointerleave`）或向下滚动离开首屏时，平滑插值归零 `(0, 0)` | 完全禁用鼠标视差监听器，不绑定 `pointermove` | 完全禁用视差偏移，背景与画框保持静止 |
| **6.3 画框悬停交互**<br/>(Tactile Frame Hover) | 鼠标移入单个处于正面（未翻转）的 `ArtworkFrame` | 1. 画框整体抬升 `y: -7px` (`0.45s power2.out`)<br/>2. 根据框内相对坐标计算微倾角 `rotateX/Y`（上限 `±5deg`，标准值 `±4.8deg`，避免眩晕）<br/>3. 玻璃折射高光层随光标平移，环境光晕微弱染色<br/>4. 内部画作 `scale: 1.032` 并产生反向微视差（`±8px`）<br/>5. 当画框处于背面翻转态（`isFlipped = true`）时，自动暂停并归零 `±4.8°` 悬停倾角以保证背面文字阅读稳定 | `pointerleave` 或触发背面翻转时以 `0.45s power2.out` 平滑复位至 `rotateX(0) rotateY(0) y(0) scale(1)` | 无悬停态；作品标题与年份铭牌默认常驻显示在画框下方；轻触画框主体翻转背面，轻触放大按钮打开全屏检视器 | 悬停仅改变画框外边框色温与阴影深度，无位移、无倾斜、无图片缩放 |
| **6.4 滚动空间推进与摄影长廊**<br/>(Spatial Z-Scrub & Photo Corridor) | 1. Entrance → Atrium 滚动<br/>2. 桌面端滚动经过 Photography 展区 | 1. **Atrium**：`ScrollTrigger (scrub: 0.8)` 驱动拱廊微扩与双翼门户淡入<br/>2. **Photography（桌面端 `>= 1024px`）**：`ScrollTrigger (pin: true, scrub: 0.6, invalidateOnRefresh: true)` 根据实际已发布摄影作品总宽度动态计算横向位移距离 `-(track.scrollWidth - viewportWidth)`，配合 `01 / N` 动态进度指示 | 逆向向上滚动可完全可逆退回；窗口尺寸变化或作品数量变化时通过 `invalidateOnRefresh` 自动重算轨道 | **主方案**：禁用 `ScrollTrigger` 纵向锁止，启用原生横向滚动长廊（`overflow-x: auto; scroll-snap-type: x mandatory; touch-action: pan-x pan-y`），单幅作品居中吸附并配左右切换按钮与页码指示。<br/>**备选方案**：纵向单作品 `scroll-snap-type: y proximity` 浏览 | 禁用 `ScrollTrigger` `pin` 与 `scrub`，直接切换为与移动端一致的原生横向滚动/按钮翻页走廊，不劫持纵向滚动 |
| **6.5 全屏作品无缝展开**<br/>(GSAP `Flip` ArtworkViewer) | 点击画框角落**专属放大按钮（Expand Button）**（或键盘聚焦放大按钮按 `Enter`/`Space`） | 1. 若当前画框处于背面翻转态，先同步归零外层翻转或直接捕获画框外层非旋转定位容器（`.frameOuterAnchor`）的 `Flip.getState()`，避免 `rotateY(180deg)` 矩阵扭曲投影<br/>2. 锁定背景滚动，挂载 `ArtworkViewer`<br/>3. 画作从原画框坐标以 `0.55s expo.out` 无缝放大至屏幕中央，背景雾蓝毛玻璃遮罩淡入，支持在弹窗内查看高清大图与完整创作档案 | 点击关闭按钮、遮罩空白处或按 `Esc`：执行反向 GSAP `Flip` 动画缩回原画框位置，恢复完全一致的滚动坐标并将键盘焦点归还至触发按钮 | 支持单指下滑手势或右上角大尺寸关闭按钮退出，保持原横向/纵向滚动位置不丢失 | 不执行跨屏幕缩放飞行，改用 `0.2s` 柔和淡入淡出打开/关闭详情层 |
| **6.6 展区切换与导航**<br/>(Wing Navigation) | 点击顶部导航、Atrium 门户卡片，或详情页内切换上/下一幅 | 1. 展区间跳转：通过 ` getLayoutOffsetTop()` 计算不受 `ScrollTrigger` transform 影响的精确文档流坐标，用 `ScrollToPlugin`（`autoKill: false` + 显式 `wheel`/`touchmove` 用户中断监听清理）平滑巡航至目标展厅<br/>2. 详情页上/下一幅：仅在 `published !== false` 的作品序列内循环/边界切换 | 动画完成后或用户手动滚轮中断时立即通过 `abortCleanupRef` 清理中断监听器并更新状态 | 同样支持精确锚点滚动；详情页支持左右滑动手势切图 | 导航立即跳转定位（`window.scrollTo` 0ms），无长距离滚动动画 |
| **6.7 环境动效**<br/>(Ambient Atmosphere) | 页面处于可见状态（`document.visibilityState === 'visible'`） | 顶部两层极低透明度晨雾光斑以 `18s–24s` 周期做缓慢正弦漂移（纯 CSS `transform: translate3d`）；按钮悬停时内嵌柔光微移 | 当浏览器标签页不可见（`hidden`）或打开全屏作品检视器时自动 `animation-play-state: paused` 省电 | 仅保留静态渐变光影，关闭周期性漂移动画以节省手机电量 | 彻底关闭所有周期性环境动画 |
| **6.8 双面画框翻转**<br/>(Dual-Sided Frame 3D Flip · `[Batch D 新增]`) | 点击作品画框主体（或聚焦画框主体按 `Enter`/`Space`） | 1. 画框内层 `.frameFlipper` 执行 `0.68s cubic-bezier(0.22, 1, 0.36, 1)`（或 GSAP `power3.inOut`）的 `rotateY(0deg → 180deg)` 3D 翻转，同时伴随轻微 Z 轴抬升峰值避免边角穿模<br/>2. 正面与背面均设 `backface-visibility: hidden`（及 `-webkit-backface-visibility: hidden`），背面预设 `transform: rotateY(180deg)`，保证背面文字正立清晰、绝不镜像反字<br/>3. 背面展示珍珠白典藏档案卡（AI Art 显示模型/采样器/步数/Seed/可选 Prompt；Photography 显示拍摄时间/地点/器材/快门光圈 ISO/背后故事），长文本支持框内独立滚动 | 再次点击背面空白处、点击背面「返回作品正面」按钮或按 `Esc` 键：以相同阻尼曲线从 `180deg → 0deg` 翻回正面；翻回正面后恢复桌面端鼠标悬停微倾角 | 轻触画框主体直接执行 3D 翻转（背面内部长文本可上下滑动阅读，不误触发翻回正面） | **不执行 3D 旋转**（避免前庭眩晕），改为 `0.15s` 原位透明度淡入淡出切换正反面显示（`opacity` + `visibility`/`inert` 切换） |

### 5.1 双面画框 3D 翻转（`rotateY`）与全屏检视器（GSAP `Flip`）防冲突架构设计（`[2026-11-02 专项架构规范]`）

由于 **Batch D** 同时包含 **「画框原位 3D 正反翻转（CSS/GSAP `rotateY(180deg)`）」** 与 **「全屏模态框共享元素过渡（GSAP `Flip` Plugin）」**，为彻底杜绝事件冒泡冲突、3D 矩阵投影畸变与键盘焦点混乱，确立以下 5 维隔离规范：

1. **交互触发与事件边界隔离（Event Propagation Boundary）**：
   - **主触发区（点击画框主体 `.frameBodyTrigger`）**：触发画框正反面翻转（`isFlipped: boolean`）。
   - **独立次级控件（画框角落放大按钮 `.expandViewerBtn`）**：拥有独立 `<button type="button" aria-label="Expand artwork in fullscreen viewer">`，点击时显式调用 `event.stopPropagation()`，直接触发 `onOpenViewer(artwork)`，绝不触发或改变画框翻转状态。
   - **背面长文本滚动防穿透（Scrollable Backface Isolation）**：背面档案卡内容区设置 `overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y;`；在背面滚动条区域滚动或拖拽滚动条时，不触发返回正面；仅点击背面「返回正面（Flip to Front）」按钮、背面头部/底部非滚动触发区或按 `Esc` 时翻回正面。
2. **组件状态正交设计（Orthogonal State Model）**：
   - **翻转状态（Local / Per-Frame State）**：由单个 `ArtworkFrame` 内部 `isFlipped` 状态（或父级按 `artwork.id` 索引的集合）管理，允许用户在画廊中独立翻看某幅作品的背面档案而不打断页面滚动。
   - **全屏检视状态（Global Modal State）**：由顶层 `useArtworkNavigation` 管理唯一 `activeArtworkId: string | null`。
3. **键盘无障碍与焦点管理（Keyboard Focus & `inert` Isolation）**：
   - 正面激活（`isFlipped === false`）时，背面容器绑定原生 `inert` 属性与 `aria-hidden="true"`，防止 `Tab` 键误入背面的隐藏按钮或可滚动区域；反之当翻至背面（`isFlipped === true`）时，正面绑定 `inert` 与 `aria-hidden="true"`，且将焦点平滑移至背面的「返回正面」按钮或档案容器。
   - 当焦点位于画框背面内部时，按下 `Esc` 键优先将画框翻回正面并将焦点归还至正面画框触发器（若全屏 `ArtworkViewer` 未打开）。
4. **动画生命周期与 3D 矩阵防畸变（3D Matrix & GSAP `Flip` Isolation）**：
   - **悬停倾角互斥**：当 `isFlipped === true` 时，`ArtworkFrame` 立即调用 `rotXTo(0)`、`rotYTo(0)`、`frameYTo(0)` 并暂停 `pointermove` 倾角计算，防止 `rotateX/Y(±4.8deg)` 与 `rotateY(180deg)` 叠加导致背面文字倾斜难读。
   - **GSAP `Flip` 测量锚点解耦**：`data-flip-id={`frame-${artwork.id}`}` 严格绑定在**不参与 `rotateY(180deg)` 旋转的外层几何锚点容器（`.frameViewportAnchor`）**上，或者在触发 `ArtworkViewer` 展开前将内层 `.frameFlipper` 同步归位至正面，确保 `Flip.getState()` 获取的始终是正立、无 180° 镜像矩阵的标准矩形边界框。
5. **信息缺省优雅降级（Graceful Fallback for Sparse Metadata）**：
   - 当某幅真实作品或占位作品未填写任何可选 `aiMeta` / `photoMeta` 详细字段（或 `publicPromptVisible === false`）时，背面档案卡绝不显示空白或报错，而是自动渲染**「典藏基础档案视图（Archival Plate Summary）」**：展示作品标题、副标题、典藏编号、创作年代、画幅比例、媒介分类与策展导语（`description`），底部附上克制的 *"Detailed technical parameters archived privately by the curator."* 说明。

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

### 7.2 作品元数据、动态集合与背面档案规范（`src/types/gallery.ts` · `[2026-11-02 需求补充与扩展]`）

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
  alt: string;
}

/**
 * NovelAI 插画作品专属背面档案与生成元数据 (Batch C 预留，Batch D 翻转展示)
 * 所有非必要字段均为可选；真实作品缺失时不得伪造数据。
 */
export interface AiArtworkMeta {
  /** 生成模型名称，如 "NovelAI Diffusion V4 Curated" */
  model?: string;
  /** 艺术主题标签，如 "Architectural Solitude" */
  themeTag?: string;
  /** 正向提示词 (Prompt) —— 仅在 publicPromptVisible !== false 且实际提供时展示 */
  prompt?: string;
  /** 负面提示词 (Negative Prompt) —— 可选公开 */
  negativePrompt?: string;
  /** 是否公开显示 Prompt 与 Negative Prompt (默认 true；设为 false 时仅保留给自己备查而不渲染到前端背面卡) */
  publicPromptVisible?: boolean;
  /** 随机种子 (Seed) */
  seed?: string | number;
  /** 采样步数 (Steps)，如 28 */
  steps?: number;
  /** 采样器 (Sampler)，如 "Euler a" / "DPM++ 2M SDE" */
  sampler?: string;
  /** 提示词引导系数 (CFG Scale / Prompt Guidance)，如 5.5 */
  cfgScale?: number;
  /** 生成时间或批次记录 */
  generatedAt?: string;
  /** 创作备注与后期修图说明（仅限公开展示备注，严禁写入私人敏感笔记） */
  curatorNote?: string;
}

/**
 * 个人摄影作品专属背面档案与拍摄元数据 (Batch C 预留，Batch D 翻转展示)
 * 所有非必要字段均为可选；严禁包含原始精确 GPS 经纬度或私人未公开位置。
 */
export interface PhotoArtworkMeta {
  /** 拍摄时间，如 "2025.11 · Dawn" */
  capturedAt?: string;
  /** 拍摄地点（仅限公开城市/区域级名称，如 "Kyoto, Japan"，严禁暴露私人住址或精确 GPS 坐标） */
  location?: string;
  /** 照片背后的故事 / 现场光影随笔 */
  story?: string;
  /** 机身型号，如 "Sony A7C II" / "Fujifilm X-T5" */
  camera?: string;
  /** 镜头型号，如 "FE 35mm F1.4 GM" */
  lens?: string;
  /** 等效焦段，如 "35mm" */
  focalLength?: string;
  /** 光圈值，如 "f/2.0" */
  aperture?: string;
  /** 快门速度，如 "1/500s" */
  shutterSpeed?: string;
  /** 感光度，如 "ISO 160" */
  iso?: string | number;
  /** 综合曝光参数简写（兼容旧字段，如 "35mm · f/2.0 · 1/500s · ISO 160"） */
  settingsSummary?: string;
  /** 摄影师现场手记 */
  photographerNote?: string;
}

export interface ArtworkItem {
  /** 稳定且全局唯一的作品 ID（如 "ai-01"、"photo-kyoto-mist"），调整排序绝不改变 id */
  id: string;
  /** 典藏序号标签（可选；若省略则由动态列表索引自动生成如 "No. 01"） */
  catalogNumber?: string;
  title: string;
  subtitle?: string;
  category: ArtworkCategory;
  /** 作品发布状态：默认 true；设为 false 时在所有展厅、门户统计与检视器中自动隐藏下架 */
  published?: boolean;
  /** 展区内自定义排序权重（越小越靠前；未指定时保持数组声明顺序） */
  order?: number;
  createdAt: string;              // 如 "2026.03" 或 "2025 Autumn"
  medium: string;
  aspectRatio: AspectRatioPreset;
  frameVariant: 'compact' | 'generous' | 'hero';
  description: string;
  isPlaceholder: boolean;         // 严格区分 SVG 占位图 (true) 与真实作品 (false)
  featuredInEntrance?: boolean;   // 是否作为首屏代表作
  featuredInAtrium?: boolean;     // 是否作为中央展厅门户预览
  /** 画廊空间排版控制：可选，若省略则由展厅组件根据索引与宽高比自动分配黄金错落布局 */
  spatialLayout?: {
    colSpan: 'compact' | 'medium' | 'wide' | 'hero';
    offsetY: 'none' | 'up-sm' | 'down-sm' | 'down-md';
    depthLayer: 1 | 2 | 3;
  };
  image: ResponsiveArtworkImage;
  /** AI 插画专属可选背面元数据 */
  aiMeta?: AiArtworkMeta;
  /** 个人摄影专属可选背面元数据 */
  photoMeta?: PhotoArtworkMeta;
}
```

#### 7.2.1 动态作品集合管理规范（增删改查 / 隐藏 / 排序与极端数量兼容 · `[2026-11-02 新增]`）
1. **破除固定数量假设**：
   - 现有 `12` 幅占位作品（`6` AI Art + `6` Photography）仅用于初期视觉与交互测试，**严禁在任何组件、样式、页码指示器（如 `01 / N`）、Atrium 门户统计、导航边界或 GSAP 动画目标中硬编码 `6` 或 `12`**。
2. **结构化增删改查与排序语义**：
   - **新增作品**：只需将图片放入 `public/artworks/{ai-art|photography}/` 并在 [`src/data/artworks.ts`](file:///home/csy/projects/personal_website/src/data/artworks.ts) 数组中追加一个 `ArtworkItem` 对象（无需指定复杂的 `spatialLayout` 即可由组件自动推导错落列宽与偏移），**零组件代码修改**。
   - **隐藏/下架作品（`published: false`）**：通过统一的数据选择器 `getPublishedArtworks(category?)` 过滤 `item.published !== false`。设为 `published: false` 的作品保留在 `artworks.ts` 源码中备查，但不会出现在 `AtriumHall` 计数、`AiArtWing`、`PhotographyWing` 或 `ArtworkViewer` 上下切换序列中。
   - **删除作品**：从 `artworks.ts` 移除对应条目；若被删除或隐藏的作品恰好带有 `featuredInEntrance` / `featuredInAtrium` 标记，选择器自动回退至该分类下第一幅已发布作品，防止首屏或门户报错崩溃。
   - **调整顺序（`order?: number`）**：选择器按 `(a.order ?? Infinity) - (b.order ?? Infinity)` 结合原数组相对顺序做稳定排序；修改 `order` 或移动数组元素绝不改变作品的唯一 `id`、DOM `key` 或 `data-flip-id`。
3. **极端数量与大规模作品兼容性**：
   - **`0` 幅作品（空展厅兜底）**：当某展区已发布作品为 `0` 幅时，展厅优雅渲染珍珠白「策展筹备中（Exhibition in Preparation）」静态典藏告示牌，不报错、不产生空 `ScrollTrigger` 异常。
   - **`1` 幅或少量作品（`2–3` 幅）**：`AiArtWing` 自动居中或双栏舒展排布；`PhotographyWing` 在桌面端当总宽度不足以超出视口时自动跳过横向 `ScrollTrigger` 锁止（仅当 `track.scrollWidth > viewportWidth` 时才启用横向滚动推进），避免单幅作品出现无效的空白滚动行程。
   - **`20+` 幅作品（大规模藏品性能保障）**：所有非首屏图片严格保持 `loading="lazy"` + `decoding="async"` + 内联 `aspect-ratio` 预留；桌面端 `PhotographyWing` 横向滚动距离按 `track.scrollWidth - container.clientWidth` 动态实时计算（开启 `invalidateOnRefresh: true`）。

#### 7.2.2 作品背面档案元数据与隐私安全规范（`[2026-11-02 新增]`）
1. **全部非核心参数均为可选（Optional by Default）**：
   - 真实作品可能只记录了标题与一句话故事，或者只记录了部分 NovelAI 参数 / 部分相机焦段。UI 层必须按字段存在性逐项优雅渲染，缺失字段自动省略，缺失全部扩展字段时回退至基础典藏铭牌摘要。
2. **真实性原则（Zero Fabrication）**：
   - 对于占位作品（`isPlaceholder: true`），可提供具有教学/演示意义的示例参数（并明确标注 `Sample Archive Metadata`）；对于用户后续替换的**真实作品（`isPlaceholder: false`）**，**严禁由代码或 AI 编造虚假的 Prompt、Seed、相机型号、快门参数或虚构拍摄故事**。
3. **隐私与选择性公开红线（Privacy & Selective Disclosure）**：
   - **NovelAI 作品**：支持通过 `aiMeta.publicPromptVisible: false`（或直接省略 `prompt` / `negativePrompt`）隐藏完整咒语，仅公开展示模型版本、采样器或创作手记。
   - **摄影作品**：`photoMeta.location` 仅限填写用户主动公开的城市/景区名称（如 `"Uji, Kyoto"`）；**严禁在源码、元数据或上传原图中保留/展示个人住宅位置、未公开行程、精确 GPS 经纬度或私人敏感备注**。
4. **数据与视图解耦**：
   - Batch C 仅在 `src/types/gallery.ts` 与 `src/data/artworks.ts` 中完成上述类型扩展与示例数据预留；背面的 3D 翻转 UI 与全屏检视器整合统一在 **Batch D** 中实现。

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
| **Stage 1.3 (Batch C)**<br/>动态作品集、双面元数据预留与 AI Art / Photography 双展区 | 扩展动态作品集管理与背面元数据结构；实现 AI Art 错落沙龙画廊与 Photography 桌面横向走廊 + 手机横向触控吸附长廊 | Stage 1.2 | 扩展后的 `gallery.ts` 与 `artworks.ts`、`AiArtWing`、`PhotographyWing` | 1. 展区动态渲染 `published !== false` 且按 `order` 排序的作品，绝不硬编码 12；兼容 0 / 1 / 少量 / 20+ 幅作品<br/>2. 预留类型安全的 `aiMeta`（Prompt/Seed/采样器/选择性公开）与 `photoMeta`（拍摄时间/地点/故事/EXIF）<br/>3. Photography 桌面端支持 `ScrollTrigger` 横向平滑浏览，手机端支持原生横向触摸滑动 + `scroll-snap-type: x mandatory` 单张居中吸附且不阻塞纵向滚出（备选纵向吸附）<br/>4. 所有图片预留精确宽高比，目标 CLS ≤ 0.02 |
| **Stage 1.4 (Batch D)**<br/>双面画框翻转、Artwork Viewer 无缝展开与 About 空间 | 实现点击画框主体 3D 翻转背面档案卡、点击专属放大按钮触发 GSAP `Flip` 全屏检视器，以及策展人风格 About 页面 | Stage 1.3 | 升级版双面 `ArtworkFrame`、`ArtworkViewer`、`useArtworkNavigation`、`AboutSpace`、`GalleryFooter` | 1. 点击画框主体平滑 `rotateY(180deg)` 翻转至背面档案卡（背面文字不镜像，支持长文本内部滚动，`Reduced Motion` 下瞬时/淡入切换，缺省字段优雅回退）<br/>2. 点击画框专属放大按钮从原位置自然展开全屏 `ArtworkViewer`，与 3D 翻转互不冲突<br/>3. 支持 `Esc`、`←`/`→`、`Enter`/`Space` 键盘操作与手机触控，关闭后精确回到原画廊滚动位置<br/>4. About 自然融入展馆风格，展示个人介绍、技术栈与 GitHub/联系方式 |
| **Stage 1.5**<br/>全链路质量保障与性能优化 | 完成桌面/移动端响应式、可访问性、60 FPS 动画性能与构建产物校验 | Stage 1.4 | 生产构建包 `dist/`、性能与无障碍自检报告 | 1. `tsc -b && vite build` 及 `eslint` 100% 通过<br/>2. 开启 `prefers-reduced-motion` 后所有复杂位移/视差优雅降级<br/>3. 桌面端滚动与悬停稳定 60 FPS，无未清理的 ScrollTrigger 内存泄漏 |
| **Stage 1.6**<br/>Azure Nginx 静态发布 | 将本地 `dist/` 安全发布至 Azure Nginx（`80/443`，先验证 HTTP，证书配置成功后再启用 HTTPS），严格保护 `8443` `sing-box` 服务 | Stage 1.5 + 远程监听状态与代理连通性只读核实 | 线上可访问的静态站点、版本目录软链接切换与可验证回滚机制 | 1. 先验证 80 端口 HTTP 正常返回网站首页及静态资源，证书就绪后再启用 443 HTTPS<br/>2. `sing-box`（`8443`）服务零中断、零配置修改、零重启 |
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
   - **双面画框翻转验收（Batch D）**：点击任意画框主体，检查画框是否平滑 180° 翻转展示背面档案卡（NovelAI 参数或摄影故事/EXIF）、背面文字是否正立不镜像、长文本是否支持框内滚动、翻转态下鼠标悬停倾角是否已自动暂停归零；再次点击或点击背面返回按钮是否平滑翻回正面。
   - **全屏检视器验收（Batch D）**：点击画框角落专属放大按钮打开 `ArtworkViewer`，测试右上角关闭按钮、背景遮罩点击、键盘 `←` / `→` 切换上一张/下一张、以及按 `Esc` 关闭后页面是否精准停留在原画框所在的滚动高度。
2. **移动端与多视口响应式验收（Chrome DevTools 设备仿真：`375x812` iPhone、`768x1024` iPad、`1440x900` 桌面）**：
   - 确认 `< 768px` 下页面整体无非预期横向溢出；在 **Photography 展区**测试手指左右滑动横向长廊（`scroll-snap-type: x mandatory` 单张居中吸附）以及上下滑动顺畅离开摄影区域，作品详情页图片完整保持原宽高比且不超出视口。
   - 确认图片断链兜底：临时将一个作品图片 URL 改为不存在的路径，验证画框内优雅显示晨雾几何典藏占位牌而非裂图图标。
3. **无障碍与减少动画偏好验收（Accessibility & Reduced Motion）**：
   - 全程仅用键盘 `Tab` / `Shift+Tab` / `Enter` / `Space` / `Esc` 浏览全站：验证所有导航项、展厅入口、画框主体（翻转）、画框放大按钮（打开 Viewer）均具备高对比度深色焦点轮廓（`:focus-visible`），正反面切换时隐藏面带有 `inert` 不截留焦点，打开 `ArtworkViewer` 时焦点自动移入弹窗内部，关闭后焦点归还至触发按钮。
   - 在 Chrome Rendering 面板勾选 `Emulate CSS media feature prefers-reduced-motion: reduce`（或点击顶栏动效开关），验证所有视差、3D 倾角、横向固定滚动锁止与 3D 180° 旋转翻转均立即停用（画框正反面切换降级为无旋转瞬时/透明度切换），网站变为安静、克制、流畅的标准画册布局。

---

## 10. Azure Ubuntu 24.04 部署与代理隔离方案

### 10.1 部署红线与架构约束（`[2026-11-02 更新]`）
- **严格构建与运行分离（本地 WSL2 构建，Azure 仅运行 Nginx 静态站点）**：Azure 虚拟机仅有 **约 836 MiB 物理内存**，绝不在 Azure 上运行 `npm install`、`tsc` 或 `vite build`（极易触发 OOM 导致系统卡死并波及 `sing-box`）。所有编译构建 100% 在本地 WSL2 完成，Azure 仅运行 Nginx 静态托管编译后的 `dist/` 产物。
- **端口分配调整（`sing-box` 使用 `8443`，Nginx 线上运行 `80/443` 托管 `https://csyverse.dev`）与实测核验**：
  - 用户已将现有 `sing-box` 代理节点端口从 `443` 迁移至 `8443`，Nginx 在 `80` 与 `443` 端口运行并已通过 `https://csyverse.dev` 提供线上 HTTPS 访问。
  - **状态核验铁律**：端口状态与可用性**必须以 Azure 服务器实际监听状态（`ss -tlnp`）与代理连通性检查为准**。
- **严禁触碰 `sing-box` 服务**：
  - 绝不允许修改 `/etc/sing-box/` 任何配置，绝不允许重启、停止或破坏现有 `sing-box` 服务。
- **渐进式协议启用（先 HTTP，后 HTTPS）**：
  - 部署时先配置并验证 HTTP（`80` 端口）访问正常；待 TLS 证书配置成功并验证无误后，再启用 HTTPS（`443` 端口）。
- **阶段边界约束（Batch D 稳定版提前部署说明）**：
  - 针对已验收通过的 `Batch D` 稳定版本（`batch-d-approved`）进行的提前部署属于阶段性上线预览，**不自动视为 `Batch E`（Stage 1.5）或 `Batch F`（Stage 1.6）完成**。

### 10.2 上线前只读安全检查清单（Pre-flight Audit on Azure）
在发布前，先通过 SSH 在 Azure 虚拟机上执行以下**纯只读命令**确认环境与端口迁移现状：

```bash
# 1. 确认内存与磁盘余量
free -m && df -h /var/www

# 2. 确认实际端口监听状态：核实 sing-box 已在 8443 监听，且 80/443 端口无冲突
sudo ss -tlnp | grep -E ':(80|443|8443)\b'

# 3. 确认现有 Nginx 配置结构，检查是否已有 default 站点
sudo nginx -T | grep -E 'listen |server_name |root '

# 4. 确认 UFW 防火墙状态（确认 80/443/8443 及 22/tcp 规则状态，切勿破坏现有代理端口）
sudo ufw status verbose
```
*(同时结合代理客户端实际连通性检查与 Azure Portal **Network Security Group (NSG)** 规则核实)*。

### 10.3 版本化目录结构与 Nginx 站点配置（`[2026-11-07 实况校准]`）
采用**语义化版本目录 + `flock` 并发锁 + 同目录临时软链接 `mv -Tf` 原子切换**结构，配合配置备份、校验与平滑重载实现零停机发布与秒级回滚：

```text
/var/www/between-frames/
├── releases/
│   ├── batch-d-05b8b4e/      # Batch D 稳定验收版
│   ├── hotfix-1d18475/       # Batch D 移动端真机 Hotfix 版
│   └── batch-e-1a18c05/      # Batch E 候选发布版（含 .release-meta.json 与 SHA256SUMS）
├── current -> /var/www/between-frames/releases/batch-e-1a18c05
└── deploy-history.log        # 每次发布与回滚的审计台账
```

线上 `/etc/nginx/sites-available/between-frames`（仓库模板 [`scripts/nginx-between-frames.conf`](file:///home/csy/projects/personal_website/scripts/nginx-between-frames.conf)）配置要点：
- **域名与 TLS**：托管 `csyverse.dev` 与 `www.csyverse.dev`（Let's Encrypt / Certbot ECDSA 证书自动续期，80 端口 301 重定向至 443 HTTPS）。
- **避免重复 `Cache-Control` 与安全头丢失**：不使用 `expires` 与 `add_header Cache-Control` 混用（防止输出双 `Cache-Control` 头），并在每个含 `add_header` 的 `location` 块中显式声明 `X-Frame-Options`、`X-Content-Type-Options`、`Referrer-Policy`：
  - `location = /index.html` 与 `location = /.release-meta.json`：`Cache-Control: no-cache, no-store, must-revalidate`
  - `location ^~ /assets/`（带内容 Hash 的 JS/CSS 分包）：`Cache-Control: public, max-age=31536000, immutable`
  - `location ^~ /artworks/`（可能同名替换的作品图）：`Cache-Control: public, max-age=300, must-revalidate` + `ETag`

### 10.4 标准原子发布与一键回滚流程
1. **一键本地构建、打包、上传与原子发布（`scripts/deploy-azure.sh`）**：
   ```bash
   ./scripts/deploy-azure.sh --release-id <release-id>
   ```
   - 在本地 WSL2 执行 `tsc -b`、`npm run lint`、`npm run build`、`npm audit --omit=dev`，写入 `dist/.release-meta.json` 与 `SHA256SUMS`。
   - 上传至远程 `/tmp/` 并校验 SHA256，解压至 `/var/www/between-frames/releases/<release-id>`（绝不覆盖已有目录）。
   - 在 `flock` 锁保护下创建同目录临时软链接 `.current.tmp.$$` 并通过 `sudo mv -Tf` 原子替换 `/var/www/between-frames/current`（不使用存在短暂空窗期的 `ln -sfn`）。
   - 自动校验 `https://csyverse.dev`、`https://www.csyverse.dev`、所有 `/assets/*` 静态文件 HTTP 200 以及 `sing-box`（`8443`）进程 PID 未变。
2. **一键原子回滚方案（`scripts/rollback-azure.sh`）**：
   ```bash
   # 查看所有保留的历史版本与发布记录
   ./scripts/rollback-azure.sh --list

   # 秒级原子回滚至指定历史版本并校验全部资源与 sing-box 状态
   ./scripts/rollback-azure.sh hotfix-1d18475
   ```

---

## 11. 主要技术风险与应对策略

| 风险类别 | 具体风险表现 | 预防与应对措施 |
| :--- | :--- | :--- |
| **1. 过度动画与眩晕感** | 视差幅度过大、画框倾斜过度或文字跟随晃动导致访客视觉疲劳 | 严格限制画框 3D 倾角在 `±5deg` 以内（标准值 `±4.8deg`）、背景位移在 `±16px` 以内；**文字层严禁参与鼠标视差**；顶栏常驻一键切换 `Motion: Reduced` 按钮。 |
| **2. 高清图片引发性能骤降与 CLS** | 多张 NovelAI 原图（常为数 MB PNG）直接加载导致带宽占满、页面卡顿与布局跳动 | 强制执行三级图片策略（画廊仅加载 WebP 展示图，点击才加载高清大图）；所有画框强制绑定 `aspect-ratio` 容器；仅首屏图 `eager`，其余全部 `lazy` + `decoding="async"`。 |
| **3. React 19 与 GSAP DOM 状态冲突** | React 重渲染覆盖 GSAP 内联样式，或 `ScrollTrigger` / `Flip` 未清理导致内存泄漏 | 严格使用 `@gsap/react` 的 `useGSAP` Hook 并指定 `scope` 容器 Ref；鼠标高频更新统一使用 `gsap.quickTo` 而非修改 React `useState`（避免每帧触发 React 重渲染）。 |
| **4. 横向滚动长廊在移动端体验不佳** | 桌面端 `pin: true` 横向滚动在手机触屏上可能产生卡滞或手势冲突 | 使用 `gsap.matchMedia()` 进行断点隔离：仅在 `(min-width: 1024px) and (prefers-reduced-motion: no-preference)` 且轨道超出视口时启用横向固定长廊；移动端与减少动画模式自动切换为原生横向触控滑动 + CSS `scroll-snap-type: x mandatory` 单张居中吸附走廊（配置 `touch-action: pan-x pan-y` 保证纵向滚出顺畅，备选纵向分段吸附）。 |
| **5. 2.5D 到未来 3D 升级重构成本** | 第一版写死 DOM 结构导致第二版引入 Three.js 时需要推倒重来 | 数据层（`artworks.ts`）已包含 `spatialLayout.depthLayer` 等空间属性；背景组件 `AmbientArchitecture` 与展厅容器解耦，v2.0 可直接将背景层或 Atrium 替换为懒加载的 R3F `<Canvas>`。 |
| **6. 双面画框 3D 翻转与 GSAP `Flip` 全屏展开冲突（`[2026-11-02 新增]`）** | 点击翻转与点击全屏事件冲突、`rotateY(180deg)` 导致背面文字镜像或破坏 `Flip.getState()` 矩形测量、悬停 `±4.8°` 倾角叠加导致眩晕 | 1. 触发职责分离：画框主体点击触发 3D Y 轴翻转，角落独立按钮（`stopPropagation`）触发全屏 `ArtworkViewer`；<br/>2. 正反面均设 `backface-visibility: hidden` + 非激活面设 `inert`；<br/>3. 翻转至背面时自动暂停并归零 `±4.8°` 悬停倾角；<br/>4. `data-flip-id` 绑定于外层非旋转几何锚点容器，确保 GSAP `Flip` 投影矩阵始终正立无畸变。 |

---

## 12. 第一阶段（v1.0）具体执行计划与推荐开发优先顺序

本节将第一阶段细化为 **10 个原子级可执行任务（Task 1.1 – Task 1.10）**，粒度可直接交付编码 Agent 按顺序实施与独立验证：

### 推荐开发优先顺序（Development Priority Order）
1. **先立骨骼与视觉基底（Task 1.1 – 1.3）**：版本控制 → 设计令牌与字体 → 类型化数据与高审美晨雾占位图。
2. **再造核心视觉器物（Task 1.4 – 1.5）**：珍珠白立体画框（`ArtworkFrame`）+ 建筑光影背景与顶栏导航。
3. **自上而下贯通空间叙事（Task 1.6 – 1.7）**：Entrance 首屏仪式感 → Atrium 中央展厅 → AI Art 沙龙展区 → Photography 摄影长廊。
4. **收口闭环交互与个人空间（Task 1.8 – 1.10）**：双面画框翻转 + FLIP 作品详情检视器 → About 策展人空间 → 全链路响应式/性能/无障碍验收。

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
| **Task 1.8** | 动态作品集合、背面元数据预留与 AI Art / Photography 双展区 (`[2026-11-02 更新]`) | `src/types/gallery.ts`、`src/data/artworks.ts`、`src/components/sections/AiArtWing.tsx`、`PhotographyWing.tsx` | 1. **动态作品集合与背面数据结构**：支持 `published` 隐藏、`order` 排序、稳定 `id` 及 `getPublishedArtworks` 动态选择器；扩展可选 `aiMeta`（Prompt/Seed/Steps/Sampler/Model/选择性公开）与 `photoMeta`（拍摄时间/地点/故事/EXIF）<br/>2. **AI Art**：实现 12 列非对称错落画框网格（支持任意数量动态排布与 0 幅空状态兜底）<br/>3. **Photography**：桌面端通过 `ScrollTrigger` 实现横向平滑长廊（动态计算宽度与 `01 / N` 刻度）；手机端实现原生横向触摸滑动 + `scroll-snap-type: x mandatory` 单张居中吸附长廊（备选纵向吸附） | 两个展区支持动态增删/隐藏/排序作品而无需改动组件代码；手机端摄影长廊左右滑动吸附自然且不阻塞页面上下滚动 |
| **Task 1.9** | 双面画框 3D 翻转、Artwork Viewer 无缝检视器与 About 个人空间 (`[2026-11-02 更新]`) | `src/components/frame/ArtworkFrame.tsx`、`src/hooks/useArtworkNavigation.ts`、`src/components/viewer/ArtworkViewer.tsx`、`src/components/sections/AboutSpace.tsx` | 1. **双面画框翻转**：实现点击画框主体原位 `rotateY(180deg)` 翻转展示珍珠白背面档案卡（含内部滚动、`inert` 焦点隔离、`Reduced Motion` 无旋转切换及缺省元数据优雅回退）<br/>2. **全屏检视器**：画框角落设独立放大按钮，使用 GSAP `Flip` 从外层非旋转几何锚点无缝展开至全屏检视器，关闭后缩回原位并保持滚动高度<br/>3. **AboutSpace**：实现融入展馆美学的策展人档案、技术栈、GitHub/联系方式与 Creative Lab 预告 | 点击画框主体翻转背面与点击放大按钮打开全屏检视器互不干扰；背面文字正立不镜像；键盘与触屏操作完备 |
| **Task 1.10** | 全站联调、构建验证与部署脚本准备 | `src/App.tsx`、`scripts/deploy-azure.sh` | 1. 串联全部展区与 URL Hash 状态同步<br/>2. 执行 `tsc -b`、`npm run lint`、`npm run build`、`npm audit --omit=dev`<br/>3. 编写供 Stage 1.6 使用的 Azure 静态发布与回滚辅助脚本模板 | 所有自动化检查 100% 通过，桌面与移动端预览达到可公开展示品质 |

---

## 13. 六批次阶段性交付方案与人工验收关卡规范（Batch A – Batch F）

为确保视觉审美与工程质量可控，整个 V1.0 实施拆分为 **六个独立交付批次（交付 A — 交付 F）**，每批次单独立项、独立验证、独立 Git 提交，并在用户明确批准后方可进入下一批次（Three.js / R3F / Shader 保留至 V2.0）。

### 13.1 六批次全景执行矩阵（任务、文件、成果、验收与回滚边界 · `[2026-11-02 同步更新]`）

| 批次 | 1. 具体执行任务 | 2. 预期修改/新增文件 | 3. 可供查看的实际成果 | 4. 自动化与人工验收标准 | 5. Git 提交与回滚边界 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **交付 A**<br/>工程基础与视觉设计系统<br/>*(Stage 1.0 + 1.1)* | 1. 初始化 Git 基线提交<br/>2. 安装 `gsap` 与 `@gsap/react` 并在入口注册插件<br/>3. 建立奶油白/雾蓝/珍珠白设计令牌（`tokens.css`）、全局动画规范与字体引入<br/>4. 建立类型化作品数据与 12 幅明确标记的晨雾艺术 SVG 占位图<br/>5. 实现环境建筑光影背景（`AmbientArchitecture`）、顶栏（`GalleryHeader`）、珍珠白立体画框（`ArtworkFrame`）及**可视化设计系统与画框材质样板页（Design System Atelier）** | - `.git/` (init)<br/>- `package.json`, `package-lock.json`<br/>- `index.html`, `src/main.tsx`, `src/index.css`<br/>- `src/styles/tokens.css`, `src/styles/animations.css`<br/>- `src/types/gallery.ts`, `src/data/artworks.ts`, `src/data/profile.ts`<br/>- `public/artworks/placeholders/*.svg`<br/>- `src/hooks/useReducedMotion.ts`<br/>- `src/components/layout/AmbientArchitecture.tsx`, `GalleryHeader.tsx`<br/>- `src/components/frame/ArtworkFrame.tsx` (+ `.module.css`)<br/>- `src/components/atelier/DesignSystemShowcase.tsx` (+ `.module.css`)<br/>- `src/App.tsx` (挂载样板页) | 浏览器可交互预览的 **「Between Frames 视觉系统与材质样板间」**：<br/>- 奶油白+雾蓝晨光建筑透视背景<br/>- 色板色卡、衬线/无衬线排版层级展示<br/>- 珍珠白画框三层物理材质（外框斜面、卡纸内衬、微折射层）及 `3:4`、`16:9`、`1:1` 悬停微倾角与断链兜底实测样板<br/>- 顶栏 Reduced Motion 实时切换验证 | **自动化**：`tsc -b`、`npm run lint`、`npm run build` 零错误；`npm audit --omit=dev` 0 漏洞。<br/>**人工**：检查色调是否明亮柔和（无暗黑/紫蓝 SaaS 感）、字体搭配是否优雅、珍珠白画框悬停光影与倾角是否自然。 | - 基线：`chore: initial Vite + React + TypeScript project baseline` (`37cd7b8`)<br/>- 最终验收提交：`3b0bc30` (`style(batch-a): tune ArtworkFrame hover 3D tilt to ±4.8deg per user feedback`)<br/>- 稳定 Tag（已创建并同步）：`batch-a-approved` |
| **交付 B**<br/>沉浸式首页与中央展厅<br/>*(Stage 1.2 · 强制视觉关卡)* | 1. 实现 `usePointerParallax` 桌面端多层阻尼视差 Hook<br/>2. 实现 `EntranceHero`（5.1 沉浸式首屏：晨雾揭幕时间轴、悬浮代表作画框、主副标题、`Enter Gallery`、`Scroll to Explore`）<br/>3. 实现 `AtriumHall`（5.2 中央展厅：CSS 3D 拱廊景深推进、AI Art 与 Photography 双展翼立体门户画框）<br/>4. 提供样板页切换开关或整合至主空间流 | - `src/hooks/usePointerParallax.ts`<br/>- `src/components/sections/EntranceHero.tsx` (+ `.module.css`)<br/>- `src/components/sections/AtriumHall.tsx` (+ `.module.css`)<br/>- `src/App.tsx` | 完整的 **Entrance 首屏仪式感入场 + 鼠标空间分层视差 + 向下滚动步入 Atrium 中央展厅** 连续空间体验 | **自动化**：`tsc -b`、`npm run lint`、`npm run build` 通过。<br/>**人工（强制视觉关卡）**：首屏入场动画柔和且滚动可立即跳过；鼠标移动时远景/建筑/画框层次分明且文字不动；滚动进入 Atrium 具备空间推进感；Active/Reduced 导航均稳定定位。 | - 最终验收提交：`c579364` (`fix(batch-b): prevent abort listener leak on rapid navigation and sync progress docs`)<br/>- 稳定 Tag（已创建并同步）：`batch-b-approved`<br/>- 安全回滚：`git switch -c rollback/batch-b batch-a-approved` |
| **交付 C**<br/>AI Art 与 Photography 双展区<br/>*(Stage 1.3 · 强制视觉关卡 · `[2026-11-02 更新]`)* | 1. **动态作品集合与背面数据结构预留**：在 `gallery.ts` 与 `artworks.ts` 中扩展 `published`、`order`、稳定 `id`、动态过滤/排序选择器，以及可选 `aiMeta`（Prompt/Negative Prompt/Seed/Steps/Sampler/Model/选择性公开）与 `photoMeta`（拍摄时间/公开地点/背后故事/相机/镜头/焦段/光圈/快门/ISO）；**不提前实现背面翻转动画**<br/>2. 实现 `AiArtWing`（12 列非对称沙龙网格，支持动态数量 0 / 1 / 少量 / 20+ 幅自适应排布）<br/>3. 实现 `PhotographyWing`（桌面端 `ScrollTrigger` 动态宽度横向平滑走廊 + **手机端原生横向触摸滑动 `scroll-snap-type: x mandatory` 摄影长廊**；备选回退为纵向分段吸附） | - `src/types/gallery.ts`<br/>- `src/data/artworks.ts`<br/>- `src/components/sections/AiArtWing.tsx` (+ `.module.css`)<br/>- `src/components/sections/PhotographyWing.tsx` (+ `.module.css`)<br/>- `src/components/sections/AtriumHall.tsx` (动态读取已发布作品计数)<br/>- `src/App.tsx` | 可从首屏/Atrium/顶栏顺畅游览、支持动态增删/隐藏/排序作品的 **AI Art 插画馆** 与 **Photography 摄影长廊（含手机端横向滑动吸附长廊）** | **自动化**：`tsc -b`、`npm run lint`、`npm run build`、`npm audit --omit=dev` 通过。<br/>**人工（强制视觉关卡）**：AI Art 错落有致；Photography 桌面端横向推进与手机端横向触控滑动吸附均自然顺畅且不卡死纵向滚动；修改 `artworks.ts` 的 `published` / `order` 可实时改变展厅展示而无需改组件代码。 | - 提交：`feat(batch-c): build dynamic AI Art wing, horizontal Photography corridor, and backface metadata schema`<br/>- 稳定 Tag（验收批准后）：`batch-c-approved`<br/>- 安全回滚：`git revert <batch-c-sha>` 或 `git switch -c rollback/batch-c <batch-b-sha>` |
| **交付 D**<br/>双面画框翻转、Artwork Viewer 与 About<br/>*(Stage 1.4 · `[2026-11-02 更新]`)* | 1. **实现双面画框 3D 翻转（`ArtworkFrame` Backface Flip）**：点击画框主体原位 `rotateY(180deg)` 翻转展示珍珠白背面档案卡（NovelAI 参数或摄影故事/EXIF，支持内部滚动、`inert` 焦点管理、`Reduced Motion` 无旋转淡入切换、缺省数据优雅兜底）；翻转时暂停 `±4.8°` 悬停倾角<br/>2. **实现专属放大按钮与 `ArtworkViewer`（GSAP `Flip`）**：点击画框角落放大按钮从外层非旋转几何锚点无缝展开至全屏检视器，支持上下张切换、键盘 `Esc`/`←`/`→`、URL Hash 同步与相邻大图预加载<br/>3. 实现 `AboutSpace` 与 `GalleryFooter`（策展人个人空间、技术栈、GitHub/联系入口与 Creative Lab 预留位） | - `src/components/frame/ArtworkFrame.tsx` (+ `.module.css`)<br/>- `src/hooks/useArtworkNavigation.ts`<br/>- `src/components/viewer/ArtworkViewer.tsx` (+ `.module.css`)<br/>- `src/components/sections/AboutSpace.tsx` (+ `.module.css`)<br/>- `src/components/layout/GalleryFooter.tsx` (+ `.module.css`)<br/>- `src/utils/imageAssets.ts`<br/>- `src/App.tsx` | **点击画框主体原位 180° 翻转看背面档案 + 点击放大按钮无缝展开全屏大图检视器**的双重交互闭环，以及融入艺术馆美学的 About 个人空间 | **自动化**：`tsc -b`、`npm run lint`、`npm run build`、`npm audit --omit=dev` 通过。<br/>**人工**：点击画框主体 3D 翻转平滑、背面文字正立不反字、长文可框内滚动；点击放大按钮全屏展开与关闭缩回自然，两者零冲突；键盘与触控完备；About 无简历模板感。 | - 提交：`feat(batch-d): add dual-sided ArtworkFrame 3D flip, FLIP ArtworkViewer modal, and curator About space`<br/>- 稳定 Tag（验收批准后）：`batch-d-approved`<br/>- 安全回滚：`git revert <batch-d-sha>` 或 `git switch -c rollback/batch-d <batch-c-sha>` |
| **交付 E**<br/>性能、响应式、无障碍与完整验收<br/>*(Stage 1.5)* | 1. 全站桌面/平板/手机多断点精细调优<br/>2. 键盘 `Tab` 焦点环、双面画框 `inert` 焦点隔离、模态框焦点陷阱、`aria-*` 语义及 `prefers-reduced-motion` 全面核查<br/>3. 结合实际测试环境测量帧率表现、LCP、CLS 与包体积，修复潜在重渲染或未释放监听器 | - 各组件 `.module.css` 与无障碍属性微调<br/>- `src/styles/animations.css`<br/>- `README.md`（更新项目运行与动态增删/替换作品及背面元数据说明） | 达到生产上线标准的 **Between Frames V1.0 完整候选发布版（RC）** 及实测质量报告 | **自动化**：`tsc -b`、`npm run lint`、`npm run build`、`npm audit --omit=dev` 全部通过。<br/>**人工**：桌面与移动端视口无溢出；纯键盘可完整浏览；开启减少动画后立即静态化；输出真实构建体积与性能测量数据。 | - 提交：`perf(batch-e): polish responsive layout, accessibility focus, and animation cleanup`<br/>- 稳定 Tag（验收批准后）：`batch-e-approved`<br/>- 安全回滚：`git revert <batch-e-sha>` 或 `git switch -c rollback/batch-e <batch-d-sha>` |
| **交付 F**<br/>Azure Nginx 正式部署工程化<br/>*(Stage 1.6 · `[2026-11-07 更新]`)* | 1. 编写本地构建打包上传与远程 `flock` + `mv -Tf` 原子切换脚本 `scripts/deploy-azure.sh` 及回滚脚本 `scripts/rollback-azure.sh`<br/>2. 备份并优化线上 `/etc/nginx/sites-available/between-frames` 分级缓存策略（`scripts/nginx-between-frames.conf`），验证 Certbot 自动续期<br/>3. 在完整保留 `batch-d-05b8b4e` 与 `hotfix-1d18475` 的前提下将 `batch-e-1a18c05` 候选版原子发布至 `https://csyverse.dev` 并完成回滚演练 | - `scripts/deploy-azure.sh`<br/>- `scripts/rollback-azure.sh`<br/>- `scripts/nginx-between-frames.conf`<br/>- 远程 `/var/www/between-frames/releases/batch-e-1a18c05` 与 `/etc/nginx/sites-available/between-frames` | 线上公网（`https://csyverse.dev` / `https://www.csyverse.dev`）可正式访问的候选版及可审计发布/回滚工具链，且 `sing-box`（`8443`）代理服务零受影响 | **自动化**：`sudo nginx -t` 通过，HTTPS 首页与全部 `/assets/*` 返回 `200 OK`。<br/>**人工**：真机访问验证陀螺仪视差与整站交互；验证 `sing-box` 进程 PID、8443 端口监听前后完全一致；验证 `mv -Tf` 原子回滚有效。 | - 提交：`ops(batch-f): add atomic Azure deployment/rollback scripts, Nginx cache config, and release verification`<br/>- 稳定 Tag（验收批准后）：`batch-f-approved`<br/>- 线上回滚：`./scripts/rollback-azure.sh hotfix-1d18475` |

### 13.2 各批次之间的依赖关系与核心风险管控

```mermaid
flowchart LR
  Base["Git Baseline"] --> BA["交付 A: 工程与视觉样板<br/>(审美方向确认关卡)"]
  BA -->|用户批准| BB["交付 B: 首屏与中央展厅<br/>(强制视觉关卡 1)"]
  BB -->|用户批准| BC["交付 C: AI Art & Photo 双展区<br/>(强制视觉关卡 2)"]
  BC -->|用户批准| BD["交付 D: 作品检视器与 About<br/>(功能闭环关卡)"]
  BD -->|用户批准| BE["交付 E: 性能/响应式/无障碍<br/>(上线准入关卡)"]
  BE -->|用户批准| BF["交付 F: Azure Nginx 部署<br/>(80/443 发布与 8443 代理保护)"]
```

- **批次依赖关系**：
  - **交付 B、C、D** 均强依赖 **交付 A** 确立的 CSS 令牌、`ArtworkFrame` 画框组件与 `artworks.ts` 数据契约；因此在交付 A 中提前通过可视化样板间确认配色、字体、背景光影与画框材质，可从源头避免后续返工。
  - **交付 D（Artwork Viewer）** 依赖 **交付 B、C** 中画廊画框的 DOM 节点与 `data-flip-id` 标记以实现原位缩放过渡。
  - **交付 F（Azure 正式部署）与 Batch D 稳定版提前部署说明**：绝不在 836 MiB 内存的 Azure 主机上执行构建（仅在本地 WSL2 构建静态 `dist/`）。用户可在 `Batch D` 验收通过后对 `batch-d-approved` 稳定版执行提前预览部署，但该提前部署**不自动视为 `Batch E` 或 `Batch F` 完成**。
- **阶段关键风险**：
  - **交付 A/B/C 审美偏差风险**：若背景过暗、画框玻璃感过重或字体比例失调，立即在当前批次迭代样式令牌，绝不带病进入下一批。
  - **交付 C/D 动画与滚动冲突风险**：横向 `ScrollTrigger` 与全屏 `Flip` 检视器同时存在时，打开检视器必须锁定原滚动位置而不触发 `ScrollTrigger.refresh()` 重排。
  - **部署阶段代理服务保护与端口核验风险**：`sing-box` 迁移至 `8443` 必须以服务器实际 `ss -tlnp` 监听状态与代理连通性实测为准，严禁修改、重启、停止或破坏 `sing-box`；Nginx 必须先验证 HTTP（80），待证书配置成功后再启用 HTTPS（443）。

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

### 5. Git 提交、稳定版本 Tag 与安全回滚说明
- 本批 Git Commit：`<new-commit-sha> (<commit-message>)`
- 稳定版本 Git Tag 状态：`<待用户最终验收批准后创建 batch-x-approved>`
- GitHub 私有仓库同步状态：`<待用户授权后推送 origin/master 与 Tag>`
- 安全回滚方式：确认 `git status` 干净后，使用 `git revert --no-edit <new-commit-sha>` 或切出恢复分支 `git switch -c rollback/<batch> <prev-commit-sha>`（避免直接使用破坏性的 `git reset --hard`）

### 6. 人工亲自验收与功能检测指南（Step-by-Step Manual Verification Guide）
- `<按分步操作列出本批次所有可交互点：点击、悬停、滚动、键盘快捷键、多视口切换、Reduced Motion 切换，及每步预期看到的视觉与功能表现>`

### 7. 遗留问题与下一批准入请求
- 当前已知限制/待替换占位说明：`<明确区分占位素材与后续阶段功能>`
- **请您审阅当前批次网页效果（或交由 Claude Opus Reviewer 审查），确认无误并明确批准后，我将为您创建本批次稳定版本 Tag（并根据您的授权推送 GitHub），随后开始实施下一批次。**
```

### 13.4 多 Agent 协作与知识交接机制（Gemini 开发 ↔ Claude Opus 审查）

1. **共享基准文件体系**：
   - [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md)：正式六阶段开发计划与验收标准。
   - [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md)：长期有效的项目视觉设计规范、技术约束、安全红线与开发/审查协作规则。
   - [`docs/progress.md`](file:///home/csy/projects/personal_website/docs/progress.md)：实时维护的阶段进度、已完成任务、每批次版本 Tag 与 GitHub 同步台账、阶段交付报告、待解决问题、最近 Git 提交与下一步计划。
2. **强制交接纪律**：
   - **Gemini 开发 Agent**：每完成一个交付批次（`交付 A` – `交付 F`）或审查修复后，必须将最新状态与交付报告写入 `docs/progress.md`，并在回复用户的报告中提供详尽的 **《人工亲自验收与功能检测指南》**，严禁未获批准提前进入下一阶段。
   - **Claude Opus 审查 Agent (`between-frames-reviewer`)**：每次审查前必须读取 `AGENTS.md` 与 `docs/progress.md`，对 `implementation_plan.md` 优先读取当前阶段相关章节（必要时才读全文），并结合实际源码/Git diff 审查，不依赖 Gemini 的聊天记忆。

### 13.5 每阶段稳定版本保护与 GitHub 私有仓库备份规范（`[2026-11-02 新增]`）

#### 1. 已确认的 Git 与远程仓库基线信息
- **本地工作区路径**：`/home/csy/projects/personal_website`
- **GitHub 私有仓库地址**：`https://github.com/csycsycsy18/between-frames`
- **远程名称（Remote）**：`origin`
- **主分支与跟踪关系**：`master` → `origin/master`（首次远程推送已成功完成）

#### 2. 阶段稳定版本 Tag 与远程备份标准流程
1. **阶段验收后打标规则**：
   - 每个 Batch 完成功能开发、独立审查修复以及**用户最终亲自验收批准**后，创建一个稳定版本 Git Tag：
     - `batch-a-approved`
     - `batch-b-approved`
     - `batch-c-approved`
     - `batch-d-approved`
     - `batch-e-approved`
     - `batch-f-approved`
   - **严禁违规打标**：Tag 必须严格指向对应批次**最终验收通过的 Git Commit**，绝不指向未经用户批准的中间开发提交或待修复提交。
2. **历史批次 Tag 补建原则（Batch A / Batch B）**：
   - `Batch A`（最终验收提交 `3b0bc30`）与 `Batch B`（最新收口提交 `c579364`）已有历史提交记录。
   - 如需补建 `batch-a-approved` 与 `batch-b-approved`，**必须先向用户核对确认实际最终验收 Commit SHA 并获得用户明确指令后方可创建**，Agent 绝不擅自自动补打历史标签。
3. **授权推送 GitHub 私有仓库**：
   - 在阶段验收完成并**获得用户明确授权**后，执行 `git push origin master` 及 `git push origin <tag-name>` 将当前分支与对应稳定版本 Tag 同步备份至 GitHub 私有仓库 `origin`。
4. **进度台账强制记录**：
   - 在 [`docs/progress.md`](file:///home/csy/projects/personal_website/docs/progress.md) 中为每个批次持续维护：
     - **最终验收 Commit SHA**
     - **Git Tag 名称与创建状态**
     - **GitHub 同步状态（`origin/master` & Tag）**
     - **用户批准情况**
     - **可恢复版本信息（安全回滚命令）**
5. **安全与资产备份红线**：
   - **严禁未授权操作**：严禁未经用户授权创建公开仓库、推送私人未公开素材、上传任何 API Key / Token / 密钥 / 敏感配置，或执行 `git push --force`、`git reset --hard` 等破坏性 Git 操作。
   - **代码备份与原片备份分离**：GitHub 私有仓库主要用于备份源代码、工程配置、轻量级 Web 展示资源及版本演进历史；**正式 NovelAI 原图工程文件与摄影 RAW 无损原片应由用户单独进行本地/云端冷备份**，不以 GitHub 仓库代替全部原始素材库备份。

### 13.6 2026-11-02 需求补充对工期、复杂度与现有组件的影响评估（`[2026-11-02 新增]`）

| 评估维度 | 影响范围与涉及文件 | 复杂度变化与架构兼容性分析 | 是否存在规则冲突 |
| :--- | :--- | :--- | :--- |
| **1. 每阶段 Git Tag 与 GitHub 备份** | `AGENTS.md`、`implementation_plan.md`、`docs/progress.md` | **零运行时复杂度增加**：纯工程研发管理与版本保护规范，显著提升跨阶段回滚安全性与远程容灾能力。 | 无冲突；完全契合原子提交与可回滚原则。 |
| **2. Batch C 动态作品集合（增删/隐藏/排序）** | `src/types/gallery.ts`、`src/data/artworks.ts`、`AtriumHall.tsx`、`AiArtWing.tsx`、`PhotographyWing.tsx` | **低复杂度增量，高可维护性收益**：引入 `published?: boolean`、`order?: number` 与 `getPublishedArtworks()` 选择器；将 `spatialLayout` 设为可选并提供按索引自动推导错落布局的纯函数，消除 `12` 幅硬编码假设，兼容 `0`、`1`、`2–3` 及 `20+` 幅作品。 | 无冲突；是对现有数据驱动设计的强化。 |
| **3. Batch C 摄影展区手机端横向滑动长廊** | `src/components/sections/PhotographyWing.tsx` (+ `.module.css`) | **中等交互精细度，降低移动端 JS 负担**：桌面端保持 `ScrollTrigger` 横向走廊不变；手机端（`< 1024px`）与 `Reduced Motion` 采用原生 CSS `scroll-snap-type: x mandatory` + `touch-action: pan-x pan-y`，无需在手机端运行重型 `ScrollTrigger` pin，既保留摄影长廊仪式感，又完全兼容 Batch B 已修复的锚点滚动导航。纵向分段吸附作为设计回退预案记录在案，不重复开发。 | 已同步更新 `AGENTS.md` 第 5 节表格描述，消除原先“移动端纵向流”的表述差异。 |
| **4. Batch C 预留作品背面元数据结构** | `src/types/gallery.ts`、`src/data/artworks.ts` | **低复杂度，前向兼容**：在 Batch C 仅扩展 `AiArtworkMeta`（Prompt / Seed / Steps / Sampler / Model / `publicPromptVisible`）与 `PhotoArtworkMeta`（拍摄时间 / 公开地点 / 背后故事 / 完整 EXIF 字段），全部设为可选字段，不改动 Batch A/B 已交付 UI。 | 无冲突；严格遵守不伪造真实作品数据、不暴露私人备注与精确 GPS 的隐私红线。 |
| **5. Batch D 双面画框 3D 翻转 + GSAP `Flip` 全屏检视器** | `src/components/frame/ArtworkFrame.tsx` (+ `.module.css`)、`src/components/viewer/ArtworkViewer.tsx` (+ `.module.css`)、`src/hooks/useArtworkNavigation.ts` | **中高交互复杂度（集中于 Batch D）**：需将 `ArtworkFrame` 改造为外层非旋转几何锚点（供 GSAP `Flip` 采样）+ 内层 `preserve-3d` 双面翻转容器（点击主体 `rotateY(180deg)` 翻转背面档案卡，点击角落独立放大按钮打开全屏 `ArtworkViewer`）。通过第 5.1 节确立的 5 维隔离规范（事件 `stopPropagation`、悬停倾角互斥归零、`backface-visibility: hidden`、`inert` 焦点隔离、`Reduced Motion` 透明度降级），可彻底规避 3D 翻转与全屏 `Flip` 的矩阵冲突。 | 已同步写入 `AGENTS.md` 第 3.4 节与第 5 节，完全遵循单一 GSAP + CSS 3D 技术栈约束。 |
