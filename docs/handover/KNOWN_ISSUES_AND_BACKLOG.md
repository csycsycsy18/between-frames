# Between Frames — 已知问题、技术假设与后续开发路线图 (`KNOWN_ISSUES_AND_BACKLOG.md`)

> **文档定位**：本文档汇总 **Between Frames V1.0** 交接至 Codex 时的全部已知待解决问题、Batch F 审查遗留的 P2 改进项以及后续功能演进计划。
>
> **重要约束**：本次交接为纯文档归档任务，**不在本次交接中直接修改业务代码或部署脚本**。Codex 接手后应严格按本文档列出的优先级、排查假设、A/B 验证步骤与可测量验收标准逐项推进。

---

## 一、全局待办优先级总览矩阵

| 编号 | 优先级 | 类别 | 事项名称 | 影响范围 | 涉及核心文件 | 当前状态 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **ISSUE-1** | **P1（最高优先体验修复）** | 桌面端滚动交互 | **`PhotographyWing` 横向摄影长廊 Pin 上下跳动与横向移动冲突修复（已锁定方案 A）** | 桌面端（`>= 1024px` 且 `Motion: Active`）浏览摄影展区 | [`../../src/components/sections/PhotographyWing.tsx`](../../src/components/sections/PhotographyWing.tsx)<br>[`../../src/components/sections/PhotographyWing.module.css`](../../src/components/sections/PhotographyWing.module.css)<br>[`../../src/index.css`](../../src/index.css) / [`../../src/App.module.css`](../../src/App.module.css) | 待 Codex 接手后优先调查与修复 |
| **ISSUE-2** | **P2（部署脚本加固 1）** | 生产运维安全 | **屏蔽线上 `/SHA256SUMS`（及构建校验清单）的公网直接访问** | Azure Nginx 静态站点安全与目录信息最小化暴露 | [`../../scripts/nginx-between-frames.conf`](../../scripts/nginx-between-frames.conf)<br>[`../../scripts/deploy-azure.sh`](../../scripts/deploy-azure.sh) | Batch F 审查 P2 遗留 |
| **ISSUE-3** | **P2（部署脚本加固 2）** | 跨版本切换容错 | **跨版本原子切换时旧页面请求按需懒加载异步 Chunk (`DesignSystemShowcase`) 的 404 容错** | 版本切换瞬间已打开旧页面但尚未点击 `Design Atelier` 的访客 | [`../../src/main.tsx`](../../src/main.tsx)<br>[`../../src/App.tsx`](../../src/App.tsx)<br>[`../../scripts/deploy-azure.sh`](../../scripts/deploy-azure.sh) | Batch F 审查 P2 遗留 |
| **ISSUE-4** | **P2（部署脚本加固 3）** | 并发锁严谨性 | **`deploy-azure.sh` 与 `rollback-azure.sh` 应在获取 `flock` 排他锁后重新读取 `PREV_TARGET`** | 极端并发执行部署/回滚脚本时的回滚目标准确性 | [`../../scripts/deploy-azure.sh`](../../scripts/deploy-azure.sh)<br>[`../../scripts/rollback-azure.sh`](../../scripts/rollback-azure.sh) | Batch F 审查 P2 遗留 |
| **FEAT-1** | **P1（核心内容建设）** | 馆藏内容替换 | **导入真实 NovelAI 插画与个人光学摄影作品及真实背面档案** | 全站所有展区（替换 12 幅 SVG 占位图） | [`../../src/data/artworks.ts`](../../src/data/artworks.ts)<br>`public/artworks/*` | 待分批导入 |
| **FEAT-2** | **P2（策展工具链）** | 本地开发效率 | **构建本地可视化/交互式作品管理工具（图片处理 + 元数据维护）** | 本地 WSL2 作品增删改查、WebP 转换与尺寸提取 | `scripts/` 或 `tools/` 新增工具 | 待规划开发 |
| **FEAT-3** | **P3（持续体验打磨）** | 响应式/性能/A11y | **真实大图加载渐进模糊过渡（LQIP）、键盘快捷键提示与细节润色** | 全站观展体验 | `ArtworkFrame`、`ArtworkViewer` | 长期迭代 |
| **VISION-1** | **远期构想（Phase 2 / v2.0）** | 3D 空间实验室 | **`Room 06 · Creative Lab`（Three.js / R3F / GLSL Shader 实验展厅）** | 独立按需加载的实验展厅 | 未创建 | **严禁提前开发** |

---

## 二、重点问题深度剖析与调查修复方案

### ISSUE-1 [P1]：`PhotographyWing` 横向摄影长廊 Pin 上下跳动问题（用户已批准「方案 A」）

#### 1. 现象描述与用户已批准的方案边界
- **用户已批准的设计方向（方案 A）**：在桌面端（`>= 1024px` 且 `Motion: Active`）**保留由鼠标滚轮/纵向滚动驱动摄影作品横向平移（`ScrollTrigger` Pin 模式）**，不改为纯点击轮播或普通纵向网格；目标是消除滚动浏览摄影长廊时的**页面上下跳动（Vertical Jitter）与横向移动冲突感**。
- **移动端保持不变**：`< 1024px` 或 `Motion: Reduced` 下继续使用现有的原生横向触摸滑动 `scroll-snap-type: x mandatory` 走廊（该模式不启用 `ScrollTrigger` Pin）。

#### 2. 源码现状与候选技术怀疑因素（需通过真实浏览器实证排查）
查看 [`../../src/components/sections/PhotographyWing.tsx`](../../src/components/sections/PhotographyWing.tsx)（第 116–144 行）与 [`../../src/components/sections/PhotographyWing.module.css`](../../src/components/sections/PhotographyWing.module.css)（第 146–164 行），当前桌面端配置如下：
```ts
const tween = gsap.to(trackEl, {
  x: () => -getScrollDistance(),
  ease: 'none',
  scrollTrigger: {
    trigger: pinStageEl,
    pin: true,
    pinType: 'transform',
    anticipatePin: 1,
    scrub: 0.65,
    start: 'top top',
    end: () => `+=${getScrollDistance()}`,
    invalidateOnRefresh: true,
    // ...
```
> **认识论声明**：以下因素是基于源码审查与 GSAP `ScrollTrigger` 官方机制梳理的**候选技术假设**。**在获得真实浏览器的 A/B 对照测试证据前，不得断言单凭切换 `pinType: 'fixed'` 就一定能 100% 解决全部抖动问题**，必须综合核查以下 4 个相互关联的环节：

1. **首要怀疑因素（Hypothesis 1）：`pinType: 'transform'` 与浏览器异步滚动合成线程的时序差**：
   - 在 Batch E 调优 CLS 指标时，代码第 122 行显式添加了 `pinType: 'transform'`（旨在规避 Chrome PerformanceObserver 将 `position: fixed` 切换记录为 LayoutShift）。
   - 根据 GSAP `ScrollTrigger` 官方文档，当主滚动容器为原生 `window` / `documentElement` 时，浏览器的滚轮滚动在**合成器线程（Compositor Thread）**异步执行，而 `pinType: 'transform'` 依赖主线程 JS 在 `scroll` 事件中持续设置 `transform: translate3d(0px, <scrollOffset>px, 0px)` 来抵消页面位移。由于两个线程存在帧间不同步，被 Pin 的容器极易在滚轮滚动时产生肉眼可见的上下微幅抖动。
2. **第二怀疑因素（Hypothesis 2）：祖先容器 CSS 属性、`pin-spacer` 盒模型与 `will-change` 影响**：
   - 需全面检查 `.corridorPinStage` 的所有祖先元素（`.photoWingSection`、`.galleryMain`、`#root`、`body`、`html`）是否存在非 `none` 的 `transform`、`perspective`、`filter`、`backdrop-filter`、`contain` 或常驻 `will-change`。若任何祖先存在上述属性，即使移除 `pinType: 'transform'`，浏览器中的 `position: fixed` 也会退化为相对于该祖先定位，或者迫使 `ScrollTrigger` 自动回退到 `transform` 模式。
   - 同时需检查 `ScrollTrigger` 自动生成的 `.pin-spacer` 容器在进出 Pin 状态时是否因外边距折叠（margin collapse）、`box-sizing` 或滚动条宽度变化引发高度瞬时跳变。
3. **第三怀疑因素（Hypothesis 3）：舞台高度（`min-height: 100vh`）、竖幅作品高度溢出与 Sticky Header（`--header-height`）冲突**：
   - 当前 [`PhotographyWing.module.css`](../../src/components/sections/PhotographyWing.module.css) 第 159–164 行设置 `.corridorPinStage[data-corridor-mode='scrolltrigger'] { min-height: 100vh; padding-top: calc(var(--header-height) + 1rem); }`，且 `ScrollTrigger` 触发点为 `start: 'top top'`、`anticipatePin: 1`。
   - 当横向轨道内包含竖构图作品（如 `photo-03` `2:3` 或 `photo-01` `4:5`）加上顶部 HUD 栏与底部进度条时，若舞台实际总高度超过 `100vh`，在进入/离开 Pin 边界（以及 `anticipatePin` 预判切换瞬间）会产生纵向位移跳动或内容被视口底边截断。
4. **第四怀疑因素（Hypothesis 4）：上游布局变化后的 `ScrollTrigger.refresh()` 时序与 `scrub` 参数耦合**：
   - 当字体异步加载完成、上方 `AiArtWing` 切换画幅比例筛选器、或窗口尺寸改变时，若 `ScrollTrigger.refresh()` 未在 DOM 几何尺寸完全稳定后执行，`PhotographyWing` 的 `start` / `end` 偏移量会出现偏差；此外需实测 `scrub: 0.65` 与 `anticipatePin` 不同取值组合对进出 Pin 边界平滑度的影响。

#### 3. 分步调查与修复执行计划（供 Codex 实施）
1. **第一步：设计并执行 `pinType` 的 A/B 对照实验（先取证，后定案）**：
   - 在隔离分支中构建两组对照：
     - **对照组 A（现状）**：保留 `pinType: 'transform'`。
     - **实验组 B**：移除强制 `pinType: 'transform'`（确认 `ScrollTrigger` 在 `window` 滚动下采用默认的 `pinType: 'fixed'`）。
   - 在真实浏览器（`1440×900`）下模拟滚轮连续滚过 `PhotographyWing`，通过 `requestAnimationFrame` 记录 `.corridorPinStage.getBoundingClientRect().top` 在 Pin 区间内的逐帧曲线，并同时采集 `LayoutShift` (`CLS`) 条目，用实测数据确认 `pinType` 对垂直抖动和 CLS 的真实贡献度。
2. **第二步：核查祖先样式链与 `pin-spacer` 几何一致性**：
   - 编程检查从 `pinStageRef.current` 向上直到 `document.documentElement` 的每一层 `getComputedStyle(el)`，确认 `transform === 'none'`、`filter === 'none'`、`perspective === 'none'`。
   - 检查 `.corridorPinStage` 在未 Pin 与 Pinned 状态下的 `offsetWidth`、`offsetHeight` 与 `padding` 是否 100% 一致，防止切换瞬间产生几何跳变。
3. **第三步：校准 Pinned 舞台一屏高度约束与 Sticky Header 避让**：
   - 测试将桌面端 ScrollTrigger 模式下的 `.corridorPinStage` 约束为确定的一屏高度（如 `height: 100vh` / `100dvh; box-sizing: border-box`），顶部预留 `padding-top: calc(var(--header-height) + 0.75rem)`，中间横向轨道容器设为 `flex: 1; min-height: 0; align-items: center`，并根据可用视口高度动态约束单张摄影画框的最大高度，确保竖幅作品、顶部 HUD 与底部进度条在 `1024×768` 与 `1440×900` 下均完整落在一屏内。
4. **第四步：核验 `ScrollTrigger.refresh()` 时序与 `ArtworkViewer` 弹窗交互兼容性**：
   - 验证在 `AiArtWing` 切换筛选、以及在 `PhotographyWing` Pin 途中点击 `Expand` 打开/关闭 `ArtworkViewer`（触发 `html:has(dialog:modal)` 滚动锁）时，`ScrollTrigger` 不会发生位置重置或水平跳变。

#### 4. 可测量的验收标准（Acceptance Criteria）
1. **Pin 期间垂直稳定性实测**：在 `1440×900` 与 `1920×1080` 桌面视口下，从 `AiArtWing` 向下滚动滑过全部摄影作品并进入 `AboutSpace`：
   - 在 Pin 激活区间（`0.02 <= progress <= 0.98`）内，逐帧采样 `.corridorPinStage.getBoundingClientRect().top`，其相对于视口顶部的坐标波动必须 **`<= 0.5px`**（肉眼完全无上下跳动）。
2. **一屏完整性实测**：在 `1440×900` 与 `1024×768` 桌面视口下，Pinned 舞台内的顶部 HUD（`01 / 06`）、中间作品画框（含 `2:3` / `4:5` 竖幅作品）与底部进度条全部完整可见，不被顶部 Sticky Header 遮挡，也不超出视口底边。
3. **布局稳定性指标（CLS）**：从页面顶部完整滚动到底部，PerformanceObserver 实测 `CLS <= 0.02`。
4. **全交互无回归**：在 Pin 状态下点击任意摄影画框正反面翻转、点击 `Expand` 打开/关闭 `ArtworkViewer`（关闭后 `scrollY` 与横向进度不变）、点击 HUD 编号胶囊跳转均 100% 正常；`< 1024px` 手机/平板端原生 `scroll-snap` 走廊不受影响。

---

### ISSUE-2 [P2]：`SHA256SUMS` 公网可访问性拦截（Batch F 审查遗留）

- **问题描述**：
  - [`../../scripts/deploy-azure.sh`](../../scripts/deploy-azure.sh)（第 142–145 行）在 `dist/` 根目录生成了 `SHA256SUMS` 文件并随压缩包解压至 `/var/www/between-frames/releases/<release-id>/SHA256SUMS`。
  - 由于 Nginx 配置 `location / { try_files $uri $uri/ /index.html; }` 会直接返回存在的文件，外部访客请求 `https://csyverse.dev/SHA256SUMS` 时可下载该校验清单。
- **涉及文件**：
  - [`../../scripts/nginx-between-frames.conf`](../../scripts/nginx-between-frames.conf)
  - [`../../scripts/deploy-azure.sh`](../../scripts/deploy-azure.sh)
- **建议解决方式**：
  - 在 [`../../scripts/nginx-between-frames.conf`](../../scripts/nginx-between-frames.conf) 中新增精确匹配规则拦截 `/SHA256SUMS`：
    ```nginx
    location = /SHA256SUMS {
        return 404;
    }
    ```
  - 保留远程服务器本地 shell 在发布时执行 `sha256sum -c SHA256SUMS` 的能力。
- **验收标准**：服务器本地仍可执行 `sha256sum -c SHA256SUMS`，但公网执行 `curl -I https://csyverse.dev/SHA256SUMS` 返回 `HTTP 404`。

---

### ISSUE-3 [P2]：跨版本切换时旧页面请求异步懒加载 Chunk 的容错（Batch F 审查遗留）

- **问题描述**：
  - [`../../src/App.tsx`](../../src/App.tsx)（第 32–36 行）使用 `React.lazy()` 按需加载 `DesignSystemShowcase`（编译为带 Hash 的 `/assets/DesignSystemShowcase-<hash>.js` 与 `.css`）。
  - 当线上 `current` 软链接通过 `mv -Tf` 切换到新版本后，如果某位访客在切换前已打开旧页面但尚未点击 `Design Atelier`，切换后首次点击时会向 `/assets/` 请求旧版本 Hash 的文件名。若该组件在新版本中 Hash 发生变化，新版本的 `releases/<new>/assets/` 下没有旧 Hash 文件，会导致动态 `import()` 失败。
- **涉及文件**：
  - [`../../src/main.tsx`](../../src/main.tsx)
  - [`../../src/App.tsx`](../../src/App.tsx)
- **建议解决方式**：
  1. **前端 Vite 预加载错误自愈（首选）**：在 [`../../src/main.tsx`](../../src/main.tsx) 中监听 Vite 官方 [`vite:preloadError`](https://vite.dev/guide/build#load-error-handling) 事件（配合 `sessionStorage` 15 秒防无限刷新守卫），当检测到异步 Chunk 因发版更新而 404 时，平滑刷新页面加载最新 `index.html`：
     ```ts
     window.addEventListener('vite:preloadError', (event) => {
       const reloadKey = 'bf-chunk-reload-ts';
       const lastReload = Number(sessionStorage.getItem(reloadKey) ?? '0');
       if (Date.now() - lastReload > 15000) {
         event.preventDefault();
         sessionStorage.setItem(reloadKey, String(Date.now()));
         window.location.reload();
       }
     });
     ```
  2. **可选配合**：为 `<Suspense>` 外层包裹轻量级 React ErrorBoundary，提供优雅的重新加载提示按钮。
- **验收标准**：模拟阻塞或缺失 `DesignSystemShowcase-*.js` 后点击 `Design Atelier`，页面不会白屏崩溃，而是自动或引导刷新恢复。

---

### ISSUE-4 [P2]：`PREV_TARGET` 应在获取 `flock` 排他锁后重新读取（Batch F 审查遗留）

- **问题描述**：
  - 在 [`../../scripts/deploy-azure.sh`](../../scripts/deploy-azure.sh)（第 158–185 行，步骤 `[3/6]` 预检阶段）和 [`../../scripts/rollback-azure.sh`](../../scripts/rollback-azure.sh)（第 93–97 行，步骤 `[1/3]` 预检阶段）中，脚本在获取 `flock -n 9` 锁之前读取了 `PREV_TARGET=$(readlink -f /var/www/between-frames/current)`。
  - 若在步骤 `[4/6]` 上传压缩包的数秒窗口内有其他操作更改了 `current`，步骤 `[3/6]` 缓存的 `PREV_TARGET` 就会过时（TOCTOU 窗口）。
- **涉及文件**：
  - [`../../scripts/deploy-azure.sh`](../../scripts/deploy-azure.sh)
  - [`../../scripts/rollback-azure.sh`](../../scripts/rollback-azure.sh)
- **建议解决方式**：
  - 在 `deploy-azure.sh` 步骤 `[5/6]`（第 203–207 行 `flock -n 9` 成功之后、`sudo mv -Tf` 之前）以及 `rollback-azure.sh` 的 `flock -n 9` 临界区内部，**重新读取一次 `PREV_TARGET="$(readlink -f '${REMOTE_CURRENT_LINK}')"`**，并将其用于该临界区内的 `nginx -t` 失败回滚、日志记录与返回给外层的回滚变量。
- **验收标准**：`bash -n` 语法检查通过，`--dry-run` 测试正常，且 `deploy-history.log` 记录的 `prev=` 严格来自 `flock` 锁保护下读取的真实软链接目标。

---

## 三、后续功能开发规划（Post-V1.0 Feature Roadmap）

### FEAT-1 [P1]：导入真实 NovelAI 插画与个人摄影作品
- **目标**：将 [`../../src/data/artworks.ts`](../../src/data/artworks.ts) 中的 12 幅晨雾 SVG 占位图（`isPlaceholder: true`）分批替换为真实的个人创作。
- **实施与兼容规范**：
  1. **图片格式与多分辨率**：
     - 画廊列表展示图（`image.display`）：导出为高质量 WebP（建议长边 `1200px – 1600px`，体积控制在 `150 KB – 400 KB`）。
     - 全屏检视器大图（`image.full`）：导出为高清 WebP 或 JPG（建议长边 `2048px – 2800px`），以充分发挥 `ArtworkViewer` 的 `1×–3×` 细节缩放能力。
  2. **必填与隐私检查清单**：
     - 准确填入真实像素 `width` 与 `height`（防止画框拉伸或 CLS）。
     - 将真实作品的 `isPlaceholder` 设为 `false`。
     - **摄影作品强制脱敏**：使用 `exiftool -gps:all= ...` 或图像处理工具彻底清除图片文件中的 GPS 经纬度与序列号隐私信息，在 `photoMeta` 中仅填写希望公开的相机/镜头/参数与拍摄故事。
     - **AI 作品选择性公开**：若某幅作品希望公开 Prompt，填入 `aiMeta.prompt` 并设 `publicPromptVisible: true`；若不希望公开 Prompt，**切勿将私密 Prompt 写入 `artworks.ts`**，直接省略 `prompt` 字段并设 `publicPromptVisible: false`。

### FEAT-2 [P2]：本地可视化 / 交互式作品管理工具
- **目标**：避免每次新增或调整作品时手动测量图片宽高、手动转换 WebP 和手改 `src/data/artworks.ts` 大型数组。
- **建议架构**：
  - 在仓库 `tools/` 或 `scripts/` 下开发一个仅在本地 WSL2 运行的轻量工具（如 Node.js CLI 或仅在本地开发服挂载的管理工具）。
  - **核心能力**：
    1. 自动扫描待导入原图，自动生成 `display.webp` 与 `full.webp`、自动剥离隐私 EXIF、自动读取真实 `width`/`height` 与主色调 `dominantTint`。
    2. 提供表单化或命令行交互录入标题、分类（`ai-art` / `photography`）、排序权重 `order`、`published` 开关及背面 `aiMeta` / `photoMeta`。
    3. 自动校验并格式化更新 [`../../src/data/artworks.ts`](../../src/data/artworks.ts)，运行 `npx tsc -b` 确认类型无误。
  - **硬性兼容约束**：生成的数据结构必须 100% 遵守 [`../../src/types/gallery.ts`](../../src/types/gallery.ts) 中的 `ArtworkItem` 接口，且**绝不能把管理后台代码打包进生产前端 Bundle (`dist/`)**。

### VISION-1 [远期构想 · Phase 2 / v2.0]：`Room 06 · Creative Lab` 3D 展厅
- **边界声明**：[`../../src/components/sections/AboutSpace.tsx`](../../src/components/sections/AboutSpace.tsx) 底部的 `Room 06 · Creative Lab (Three.js / R3F / Custom GLSL Shaders)` 属于 V2.0 远期愿景。在完成 ISSUE-1～4 及导入充足的真实作品库之前，**严禁安装 `three` / `@react-three/fiber` 或提前开发 WebGL 3D 展厅**。
