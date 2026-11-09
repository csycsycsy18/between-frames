# Between Frames — 方案 C（GitHub + Codex + Codex Sites + Azure）迁移与协同架构指南 (`CODEX_SITES_MIGRATION.md`)

> **文档定位**：本文档专门针对 **方案 C（GitHub 唯一源码仓库 + Codex 开发 + Codex Sites 独立测试站点 + Azure 正式生产站点）** 提供技术可行性分析、构建与前端特性兼容要求、单源码同步策略、环境隔离红线及待验证清单。
>
> **边界与事实声明**：
> - **[源码/构建直接验证]**：本地 Vite 8 + React 19 + TypeScript 5.9 + GSAP 3.15 静态构建要求、产物体积、浏览器 API 依赖均已由本地源码与构建实测验证。
> - **[尚待确认 — 需 Codex/用户在实际环境中核实]**：当前交接环境无法直接访问或操作 OpenAI **Codex 网页端（Cloud Container）**、**Codex CLI** 或 **Codex Sites** 托管服务。凡涉及 Codex Sites 的具体部署触发方式、分配域名格式、HTTPS 证书策略、静态路由配置、访问权限控制与计费配额，均在本文件中明确标注为 **`[尚待确认]`**，绝不将未证实的平台细节写成既定事实。

---

## 1. 方案 C 核心角色划分与能力边界

### 1.1 四个核心环境的角色矩阵

| 环境 / 工具 | 角色定位 | 源码与分支权限 | 允许的操作 | 严禁的操作 |
| :--- | :--- | :--- | :--- | :--- |
| **1. GitHub 私有仓库**<br>(`csycsycsy18/between-frames`) | **唯一权威源码中心 (SSOT)** | 保存 `master` 主分支、功能开发分支（`feat/*`、`fix/*`）及 `batch-*-approved` 稳定标签 | PR 代码合并、Tag 归档、供 Codex 与本地 WSL2 同步代码 | 严禁改为公开仓库；严禁提交私钥/Token/含原始 GPS 的照片；严禁 `push --force` 改写 `master` 或历史 Tag |
| **2. Codex 开发环境**<br>(Codex 网页端云容器 / Codex CLI) | **主力日常编码与验证环境** | 基于 GitHub 最新 `master` 切出短期特性分支（如 `fix/photo-corridor-pin`） | 编写/修改组件代码、运行 `tsc -b` / `lint` / `build`、向 GitHub 提交分支与 PR | **Codex 网页端云容器无权（也不应）持有 Azure SSH 私钥**；严禁在 Codex 云端容器内配置或尝试连接 `20.78.103.30` |
| **3. Codex Sites 独立测试站**<br>*(待接入验证)* | **独立预发布预览与真机测试站 (Staging / Preview)** | 构建自当前待验收的特性分支或候选 `master` 提交 | 供用户在桌面端与真实手机上预览 UI、测试 `ScrollTrigger`、画框翻转与手机陀螺仪 | **严禁绑定或修改 `csyverse.dev` / `www.csyverse.dev` 的正式 DNS**；不得替代 Azure 成为正式生产站 |
| **4. 本地 WSL2 + Azure 生产站**<br>(`https://csyverse.dev`) | **正式生产环境 (Production)** | 仅在 Codex 修改合入 GitHub `master` 且通过用户测试站验收后，在本地 WSL2 拉取并执行发布 | 由本地 WSL2 运行 `./scripts/deploy-azure.sh` 上传静态包并原子切换 `/var/www/between-frames/current` | 严禁未经用户明确批准擅自发布生产环境；严禁在 Azure 上执行 `npm build`；严禁触碰 `sing-box` (`8443`) |

### 1.2 Codex 网页端、Codex CLI 与 Codex Sites 的能力边界区分
1. **Codex 网页端（Cloud Sandbox / Web Agent）**：
   - 运行在隔离的云端容器内，直接连接 GitHub 仓库 `csycsycsy18/between-frames`。
   - **优势**：适合阅读交接文档、分析源码、编写修复/新功能代码、运行 `npx tsc -b` / `npm run lint` / `npm run build` 并创建 GitHub PR。
   - **边界**：默认处于隔离网络或受限出站环境，**没有也不应导入本地 WSL2 的 `~/.ssh/azure-vps-key` 私钥**，无法直接操作 Azure 生产服务器。
2. **Codex CLI（本地终端 Agent，若在 WSL2 中使用）**：
   - 运行在本地 WSL2 `/home/csy/projects/personal_website` 目录，具备访问本地文件系统与 `~/.ssh/` 的潜在能力。
   - **强制安全护栏**：即使使用本地 Codex CLI，在未收到用户明确的「发布生产环境」指令前，也**严禁调用 `./scripts/deploy-azure.sh`、`./scripts/rollback-azure.sh` 或执行任何 `ssh`/`scp` 连接 `20.78.103.30`**。
3. **Codex Sites（独立测试/预览托管服务，`[尚待确认]`）**：
   - 用于将静态构建产物（`dist/`）部署到平台分配的独立预览 URL，供用户在合并或正式上线前使用电脑和手机真机测试。

---

## 2. 当前 Vite / React 静态网站的构建与托管兼容要求 **[源码/构建直接验证]**

Between Frames 是一个**纯客户端静态单页应用（Pure Static SPA）**，无任何 Node.js SSR、数据库或后端 API 依赖，天然适合部署在任何静态托管服务（包括 Codex Sites 与 Azure Nginx）。在接入 Codex Sites 时，需满足以下技术要求：

### 2.1 构建环境与产物规范
- **Node.js 版本要求**：基线验证版本为 **Node `v24.22.2`**（最低建议 Node `>= 20.19.0` 或 `>= 22.12.0` 以完全兼容 `vite@8.3.5` 与 `@types/node@24.19.2`）。
- **安装与构建命令**：
  ```bash
  npm ci
  npx tsc -b && npm run lint && npm run build
  ```
- **构建输出目录**：`dist/`（包含 `index.html`、`favicon.svg`、`icons.svg`、`artworks/placeholders/*.svg` 及 `assets/*.{js,css}`）。
- **静态资源路径基准（`base`）**：
  - 当前 [`../../vite.config.ts`](../../vite.config.ts) 使用默认根路径 `base: '/'`，生成的 `index.html` 引用 `/assets/index-*.js`（绝对根路径），且 [`../../src/data/artworks.ts`](../../src/data/artworks.ts) 中的作品图片路径为 `'/artworks/placeholders/...'`。
  - **对 Codex Sites 的关键兼容要求**：
    - 如果 Codex Sites 为每个站点分配**独立子域名**（例如 `https://<site-name>.<codex-domain>/`，根路径为 `/`），则现有代码与 `vite.config.ts` **零修改即可 100% 正常工作**。
    - **`[尚待确认]`** 如果 Codex Sites 采用**子路径托管**（例如 `https://<domain>/sites/<project-id>/`），由于 `artworks.ts` 使用了以 `/` 开头的根路径，直接部署会导致图片 404；届时需确认 Codex Sites 是否提供独立根域名，或是否需要通过 `import.meta.env.BASE_URL` 统一解析静态图片路径。

### 2.2 核心前端特性在 Codex Sites 上的兼容性要求
1. **移动端陀螺仪空间视差（[`../../src/hooks/useGyroscopeParallax.ts`](../../src/hooks/useGyroscopeParallax.ts)）**：
   - **强制 HTTPS 要求**：浏览器原生 `DeviceOrientationEvent` 与 iOS 13+ `DeviceOrientationEvent.requestPermission()` **仅在安全上下文（HTTPS 或 `localhost`）下可用**。Codex Sites 预览地址必须提供有效 HTTPS，才能在真实手机上测试 `Tilt: Off → Tilt: Active`。
   - **Permissions-Policy 响应头要求**：若 Codex Sites 在外层代理或 `<iframe sandbox>` 中嵌套预览页面，必须确保未通过响应头 `Permissions-Policy: accelerometer=(), gyroscope=()` 禁用传感器，且若为 iframe 预览需允许直接在新标签页打开顶层预览 URL。
2. **GSAP `ScrollTrigger`、画框 3D 翻转与 `ArtworkViewer` 全屏 `<dialog>`**：
   - 全部基于标准浏览器 DOM / CSS 3D Transform (`preserve-3d`, `backface-visibility: hidden`)、CSS Container Queries (`container-type: size`, `100cqw`/`100cqh`) 与 HTML5 `<dialog>.showModal()` 实现，不依赖任何特定服务器运行时。
   - **字体加载**：[`../../index.html`](../../index.html) 从 `https://fonts.googleapis.com` 与 `https://fonts.gstatic.com` 异步加载 `Cormorant Garamond` 与 `Plus Jakarta Sans`；Codex Sites 的 Content-Security-Policy (CSP)（如有）需允许加载 Google Fonts 样式与字体文件。
3. **按需懒加载分包（`React.lazy`）与 SPA 路由**：
   - 页面导航使用文档内锚点滚动与 URL Hash（如 `#artwork=ai-01`），不依赖多路径 History 路由，因此即使静态服务器仅托管根路径 `/` 也能完整运行所有展厅与作品深度链接。
   - 点击顶栏 `Design Atelier` 时会动态请求 `/assets/DesignSystemShowcase-*.js` 与 `.css`，静态托管需正常提供 `dist/assets/` 下的所有文件并附加正确的 MIME 类型（`.js` → `application/javascript`，`.css` → `text/css`，`.svg` → `image/svg+xml`）。

---

## 3. GitHub 唯一源码同步策略与推荐开发发版工作流

为确保**绝不产生两个无法同步的长期代码分支**（防止 Codex Sites 测试站一套代码、Azure 生产站另一套代码），必须严格执行以下单主干（Trunk-Based / Short-Lived Feature Branch）流程：

```mermaid
sequenceDiagram
  autonumber
  participant Dev as Codex 开发环境
  participant GH as GitHub 私有仓库<br/>(csycsycsy18/between-frames)
  participant Sites as Codex Sites 测试站<br/>(独立预览 URL)
  participant User as 用户 (策展人)
  participant WSL as 本地 WSL2 终端
  participant Azure as Azure 生产站<br/>(https://csyverse.dev)

  Dev->>GH: 1. git fetch origin && 基于 origin/master 创建短期分支 (如 fix/photo-pin)
  Dev->>Dev: 2. 编码并运行 tsc -b, npm run lint, npm run build, npm audit --omit=dev
  Dev->>Sites: 3. 构建并部署至 Codex Sites 独立测试站 (写入测试版 .release-meta.json)
  Dev->>GH: 4. 推送短期分支至 GitHub 并提交 PR / 预览报告
  User->>Sites: 5. 在桌面端与手机真机访问 Sites 测试站验收功能
  alt 验收发现问题
    User->>Dev: 提出修改意见，在原短期分支继续迭代 (回到步骤 2)
  else 验收正式通过
    User->>Dev: 批准合并至 GitHub master
    Dev->>GH: 6. 将短期分支 Fast-Forward / Merge 合入 master 并更新 docs/progress.md
    User->>WSL: 7. 授权发布生产环境
    WSL->>GH: 8. git pull origin master (确认 HEAD SHA 与测试通过版本一致)
    WSL->>Azure: 9. 执行 ./scripts/deploy-azure.sh --release-id <id> 原子发布至 csyverse.dev
    WSL->>GH: 10. (如属里程碑版本) 创建 approved Tag 并 git push origin --tags
  end
```

### 3.1 防止分支分叉的 4 条铁律
1. **禁止维护独立的 `codex-sites` 长期分支**：所有针对 Codex Sites 的兼容性配置（如构建脚本或环境变量）必须以向后兼容的方式合入主仓库，使得**同一份 `master` 源码既能部署到 Codex Sites，又能原封不动通过 `deploy-azure.sh` 部署到 Azure**。
2. **所有代码修改必须先经过 GitHub，再进入 Azure**：严禁在本地 WSL2 直接手改业务代码后绕过 GitHub 直接发布 Azure；也严禁在 Codex 中修改代码只部署 Sites 而不推送回 GitHub。
3. **如何确认 Codex Sites 测试站与 GitHub / Azure 使用完全同一套源码？**
   - 建议在 Codex Sites 构建流程中同样生成 `dist/.release-meta.json`（与 [`../../scripts/deploy-azure.sh`](../../scripts/deploy-azure.sh) 第 127–141 行格式一致，记录 `branch`、`headCommitSha`、`codeCommitSha`、`builtAtUtc` 与 `"deployedTo": "codex-sites"`）。
   - 验收时只需访问 `<codex-sites-url>/.release-meta.json` 与 `https://csyverse.dev/.release-meta.json`，比对两者的 `codeCommitSha` 与 `git rev-parse HEAD`，即可 100% 确认源码一致性。
4. **如何防止测试环境误触生产环境？**
   - **物理凭证隔离**：Azure 生产服务器的 SSH 私钥（`~/.ssh/azure-vps-key`）仅保存在用户本地 WSL2 机器上，**绝不上传至 GitHub Secrets、Codex 环境变量或云端容器**。因此 Codex 云端环境与 Codex Sites 在物理上没有任何途径接触 `20.78.103.30` 或 `csyverse.dev`。
   - **DNS 严格隔离**：`csyverse.dev` 与 `www.csyverse.dev` 的 A 记录永久指向 Azure `20.78.103.30`，严禁将正式域名或子域名 CNAME 指向测试环境（测试环境仅使用 Codex Sites 默认提供的预览域名）。

---

## 4. 待 Codex / 用户在实际环境中核实的事项清单（`[尚待确认]`）

在首次配置并使用 Codex Sites 时，请 Codex Agent 与用户逐项核实以下 6 个问题，并将确认结果补充更新至本文档：

| 序号 | 待确认维度 | 具体核查问题 | 验证方法建议 |
| :--- | :--- | :--- | :--- |
| **1** | **发布触发方式** | Codex Sites 是通过 Codex 网页端一键发布 `dist/` 目录、通过 CLI 命令发布，还是通过绑定 GitHub 分支自动构建？ | 在 Codex 界面或文档中查看 Sites 部署入口与构建目录设置（需指定输出目录为 `dist`）。 |
| **2** | **预览 URL 结构** | Codex Sites 分配的预览地址是独立子域名根路径（`https://xxx.<domain>/`）还是带子路径（`https://<domain>/xxx/`）？ | 部署一次当前 `master` 后检查首页图片 `/artworks/placeholders/*.svg` 是否正常加载。 |
| **3** | **HTTPS 与传感器策略** | 手机浏览器访问 Codex Sites 预览地址时，点击顶栏 `Tilt: Off` 能否正常触发陀螺仪权限并进入 `Tilt: Active`？ | 用手机直接打开 Sites 顶层 HTTPS URL（勿在嵌套 iframe 内测试）并点击 `Tilt` 按钮。 |
| **4** | **访问权限控制** | Codex Sites 预览链接是公开可访问，还是需要登录 OpenAI 账号 / 访问口令？手机端未登录浏览器能否直接访问测试？ | 用手机无痕浏览模式打开预览链接，确认真机测试便利性与隐私边界。 |
| **5** | **静态文件体积与限制** | 后续导入真实高清摄影/NovelAI 作品（单张 WebP 约 `300 KB – 2 MB`）时，Codex Sites 是否有单文件大小或总站点容量上限？ | 查阅平台配额说明，并在导入首批真实作品时实测上传与加载速度。 |
| **6** | **费用与生命周期** | Codex Sites 测试站是否计入订阅配额、是否会自动休眠或过期清理？ | 查阅当前 OpenAI / Codex 账户订阅说明（测试站可随时重部署，正式生产站始终由 Azure 长期稳定承载）。 |
