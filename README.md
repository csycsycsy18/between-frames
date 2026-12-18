# Between Frames — 光影与画框之间

> *An archive of imagination, light, and memory.*
> **Website as an artwork, browsing as a spatial experience.**

**Between Frames**（线上访问：[`https://csyverse.dev`](https://csyverse.dev)）是一座融合晨雾建筑空间叙事与触感器物微交互的个人交互式数字艺术馆与摄影档案库。网站确立了 **「奶油白艺术馆（`#F7F3EC`）+ 雾蓝玻璃展厅（`#DCE7F2`）+ 珍珠白立体画框（`#F8F9FB`）」** 的明亮视觉系统，陈列 **NovelAI 生成式插画（Wing I · AI Art）** 与 **个人光学纪实摄影（Wing II · Photography）**。

维护与交付请查看[项目维护与验收](docs/maintenance.md)和[当前进度](docs/progress.md)。

---

## 1. 核心空间叙事与交互特性

### 1.1 五大展厅空间流（Spatial Narrative Flow）
1. **Room 01 · Entrance（沉浸式首屏）**：
   - `1.35s` 晨雾揭幕入场时间轴（支持滚轮、触控、点击或按键立即平滑跳过，零阻塞）。
   - 桌面端三层阻尼鼠标空间视差（远景天光、中景建筑拱廊、前景代表作画框分层位移，文字排版层严格保持 `0px` 静止）。
2. **Room 02 · The Central Glass Atrium（中央玻璃分流展厅）**：
   - CSS 3D 拱廊景深推进过渡（`ScrollTrigger` 驱动），通过左右双立体门户画框连接 **AI Art** 与 **Photography** 两大展翼。
3. **Room 03 · Wing I: AI Art · NovelAI（幻境插画沙龙）**：
   - 12 列黄金比例非对称沙龙画框矩阵（由 `resolveArtworkSpatialLayout` 动态绑定列宽跨度与纵向错落偏移），支持按画幅比例（`All` / `Portrait` / `Panoramic` / `Square 1:1`）实时筛选，兼容 `0`、`1`、少量及 `20+` 幅动态作品规模。
4. **Room 04 · Wing II: Photography（光学摄影长廊）**：
   - **桌面端（`>= 1024px`）**：纵向滚动驱动 `ScrollTrigger` 横向平滑长廊推进，配实时 `PLATE 01 / N` 进度标尺。
   - **手机与平板端（`< 1024px`）及减少动画模式**：原生横向触控滑动长廊 + CSS `scroll-snap-type: x mandatory` 单张居中吸附，兼顾画册翻阅仪式感与顺畅纵向滚出体验。
5. **Room 05 · Curator's Pavilion · About（策展人空间与设计样板间）**：
   - 包含展览前言、AI 插画与光学摄影双媒介创作阐述、策展档案卡、三维技术能力矩阵、`Room 06 · Creative Lab`（v2.0 WebGL / Shader 演进预告），以及可按需懒加载打开的 **Design System Atelier（视觉系统样板间）**。

### 1.2 珍珠白双面立体画框（Dual-Sided `ArtworkFrame`）
- **三层实体结构**：珍珠白高光斜面外框（Outer Pearl Bevel）+ 自适应象牙白卡纸内衬（Passepartout Matboard）+ 预设真实 `aspect-ratio` 的画布视口与晨光微折射层（Morning Glaze）。
- **正反同位上沿操作区（Unified Frame Top Rail）**：
  - 画框上沿预留真实布局高度，右侧固定带有内联矢量 `<svg>` 图标的 `Expand` 按钮，绝不遮挡艺术作品画面；正反两面 `Expand` 按钮位置、尺寸与样式 100% 对齐。
- **双面 3D 原位翻转（`rotateY(180deg)`）**：
  - 单击画框正面图片区域即可绕 Y 轴 `180°` 翻转至珍珠白背面创作档案卡（NovelAI 生成参数与公开 Prompt，或摄影故事与光学 EXIF 记录）。
  - 单击背面任意非按钮区域即可翻回正面，同时内置长文本滚动防误触与移动端长按复制文字保护。
- **桌面悬停微倾角与移动端可选陀螺仪空间视差**：
  - **桌面端**：鼠标悬停触发 `±4.8°` 以内的柔和 3D 倾角与晨光折射位移。
  - **移动端可选陀螺仪视差（`Tilt: Off` / `Tilt: Active`）**：基于原生 `DeviceOrientationEvent`，默认关闭，仅在用户主动点击顶栏 `Tilt` 开关时请求授权并校准当前握持基准姿态；支持死区过滤、一阶低通平滑、屏幕旋转重映射与 `±4.2°` 严格限幅，并在画框翻面、打开全屏查看器、切出后台或开启 `Motion: Reduced` 时自动暂停归零。

### 1.3 全屏高清作品检视器（`ArtworkViewer`）
- 基于原生顶层 `<dialog>` 模态框与 **GSAP `Flip`** 共享几何锚点过渡。
- 利用 CSS Container Queries（`100cqw` / `100cqh`）最大化展示作品原始画幅，并提供 **`1.0×` – `3.0×` 细节缩放与拖拽平移**（支持按钮步进、滚轮/触控板缩放、双击 `1× ↔ 2×`、Pointer Capture 越界安全拖拽及移动端双指捏合缩放）。

---

## 2. 技术栈与工程基线

| 维度 | 技术选型 | 说明 |
| :--- | :--- | :--- |
| **前端框架** | React `19.3.x` + TypeScript `5.9.x` | 类型检查启用 `erasableSyntaxOnly`、`verbatimModuleSyntax` 与未使用变量和参数检查 |
| **构建工具** | Vite `8.3.x` | 按需拆包（`react-vendor`、`gsap-vendor`、主应用包与懒加载 `DesignSystemShowcase`） |
| **样式架构** | CSS Modules (`*.module.css`) + Design Tokens | 统一收口于 [`src/styles/tokens.css`](file:///home/csy/projects/personal_website/src/styles/tokens.css) 与 [`src/styles/animations.css`](file:///home/csy/projects/personal_website/src/styles/animations.css) |
| **动画引擎** | GSAP `3.15.x` + `@gsap/react` | 统一注册 `ScrollTrigger`、`Flip`、`ScrollToPlugin`，通过 `useGSAP` 自动管理生命周期 |

---

## 3. 本地开发与验证命令（WSL2）

> **WSL2 Node 环境说明**：Node `v24.22.2` 与 npm `11.19.1` 安装于 `/home/csy/.nvm/versions/node/v24.22.2/bin`。在非交互式终端中请先导出 `PATH`。

```bash
export PATH="/home/csy/.nvm/versions/node/v24.22.2/bin:$PATH"

# 1. 启动本地开发服务器
npm run dev

# 2. TypeScript 严格类型检查
npx tsc -b

# 3. ESLint 静态代码检查
npm run lint

# 4. 生产环境打包构建
npm run build

# 5. 生产依赖安全审计
npm audit --omit=dev
```

---

## 4. 动态增删、替换作品与配置背面元数据指南

所有展品数据集中维护于 [`src/data/artworks.ts`](file:///home/csy/projects/personal_website/src/data/artworks.ts)，个人档案维护于 [`src/data/profile.ts`](file:///home/csy/projects/personal_website/src/data/profile.ts)，无需修改任何 React 组件代码即可完成作品上新、排序或下架：

1. **放入图片资源**：
   - 将 AI 插画放入 `public/artworks/ai-art/`，摄影作品放入 `public/artworks/photography/`（建议提供展示用 `display` WebP 与全屏高清 `full` WebP/PNG）。
2. **在 `ARTWORKS_COLLECTION` 中新增或修改条目**：
   - `id`：稳定唯一标识（如 `'ai-07'`、`'photo-07'`），用于作品检视器导航与 GSAP `Flip` 锚点。
   - `published`：设为 `true`（默认）公开展示；设为 `false` 即可一键隐藏下架。
   - `order`：数字越小越靠前，自动应用于展厅陈列与全屏检视器上下张切换顺序。
   - `isPlaceholder`：正式作品请设为 `false`（隐藏画框上沿的 `Placeholder` 标记）。
   - `image`：填写真实的 `width` 与 `height` 像素尺寸，画框将自动锁定精确 `aspect-ratio` 以保证 `CLS = 0`。
3. **配置背面创作档案（全部字段可选，缺省自动优雅回退）**：
   - **AI Art (`aiMeta`)**：支持 `generator`、`model`、`sampler`、`steps`、`cfgScale`、`seed`、`prompt`、`negativePrompt`、`publicPromptVisible`（设为 `false` 时隐藏具体 Prompt 文本并展示策展人私密归档提示）及 `curatorNote`。
   - **Photography (`photoMeta`)**：支持 `capturedAt`、`location`（仅填公开城市/景点，切勿填写精确私人 GPS）、`story`、`camera`、`lens`、`focalLength`、`aperture`、`shutterSpeed`、`iso`。

---

## 5. 生产环境部署架构与自动化运维（Azure Ubuntu 24.04）

- **线上域名**：主域名 [`https://csyverse.dev`](https://csyverse.dev) / 备用域名 [`https://www.csyverse.dev`](https://www.csyverse.dev)（Let's Encrypt / Certbot ECDSA 证书自动续期）。
- **构建与运行分离**：Azure 主机（`csyfreemachine`）物理内存约 `836 MiB`，**严禁在服务器上执行 `npm install`、`tsc` 或 `npm run build`**；所有编译构建必须在本地 WSL2 完成。
- **端口与服务隔离**：
  - Nginx 运行于 TCP `80`（HTTP 301 跳转 HTTPS）与 `443`（HTTPS/TLS），站点配置位于 `/etc/nginx/sites-available/between-frames`（仓库标准模板：[`scripts/nginx-between-frames.conf`](file:///home/csy/projects/personal_website/scripts/nginx-between-frames.conf)）。
  - 既有 `sing-box` 服务独立运行于 TCP `8443`；任何部署或回滚操作**严禁修改、重启或停止 `sing-box` 服务**。
- **版本目录与原子发布/回滚机制**：
  ```text
  /var/www/between-frames/
  ├── releases/
  │   ├── batch-d-05b8b4e/      # Batch D 稳定验收版
  │   ├── hotfix-1d18475/       # Batch D 移动端真机 Hotfix 版
  │   └── batch-e-1a18c05/      # Batch E 候选发布版（含 .release-meta.json 与 SHA256SUMS）
  ├── current -> /var/www/between-frames/releases/batch-e-1a18c05
  └── deploy-history.log        # 每次发布与回滚的审计日志
  ```
- **一键原子发布与安全回滚脚本**：
  ```bash
  # 1. 本地预检与干跑测试（仅本地构建打包 + 远程只读预检，不上传不切换）
  ./scripts/deploy-azure.sh --release-id <release-id> --dry-run

  # 2. 正式一键构建、SHA256 校验、上传与 flock + mv -Tf 原子切换发布
  ./scripts/deploy-azure.sh --release-id <release-id>

  # 3. 查看线上所有保留的历史版本与发布日志
  ./scripts/rollback-azure.sh --list

  # 4. 秒级原子回滚至任意历史版本（自动校验首页、JS/CSS 静态资源与 sing-box 8443 状态）
  ./scripts/rollback-azure.sh hotfix-1d18475
  ```
- **分级缓存策略**：
  - `/index.html` 与 `/.release-meta.json`：`Cache-Control: no-cache, no-store, must-revalidate`（确保原子切换软链接后立即生效）。
  - `/assets/*`（Vite 带内容 Hash 的 JS/CSS 分包）：`Cache-Control: public, max-age=31536000, immutable`（1 年强缓存）。
  - `/artworks/*`（未来可能同名替换的作品图片）：`Cache-Control: public, max-age=300, must-revalidate` + `ETag`（避免同名替换作品图片后长期命中陈旧缓存）。
