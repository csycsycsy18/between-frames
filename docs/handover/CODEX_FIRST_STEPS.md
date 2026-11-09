# Between Frames — Codex Agent 首次接管标准操作手册 (`CODEX_FIRST_STEPS.md`)

> **文档定位**：本手册专为首次接手 **Between Frames** 项目的 **Codex Agent（网页端云容器或本地 CLI）** 编写。
>
> **核心执行纪律**：首次接管必须严格分为 **「阶段一：第一轮纯只读接管核验（零文件写入）」** 与 **「阶段二：获批后的隔离环境构建与开发验证」** 两个独立阶段。在未完成阶段一汇报并获得用户明确批准前，**严禁执行任何会产生文件写入或依赖安装的命令**。

---

## 一、环境差异前置说明（Codex Cloud 云容器 vs 本地 WSL2）

在执行任何 Shell 命令前，必须区分当前所处的运行环境，**切勿在 Codex 云端容器中硬编码本地 WSL2 的绝对路径**：

1. **当运行在 Codex 网页端（Cloud Container）时**：
   - 容器内自带预装的 Node.js 与 npm 环境，直接使用系统默认 `PATH` 即可（通过 `node -v && npm -v` 核实）。
   - 仓库克隆路径通常为容器工作目录（如 `/workspace/...`），并非 `/home/csy/projects/personal_website`。
   - 云端容器没有（也不应配置）Azure SSH 私钥。
2. **当运行在用户本地 WSL2 终端时**：
   - 本地 WSL2 的 Node `v24.22.2` 与 npm `11.19.1` 安装在 NVM 目录下。可通过以下自适应判断脚本按需加载，兼容云端与本地双环境：
     ```bash
     if [ -d "/home/csy/.nvm/versions/node/v24.22.2/bin" ]; then
       export PATH="/home/csy/.nvm/versions/node/v24.22.2/bin:$PATH"
     fi
     ```

---

## 二、阶段一：第一轮纯只读接管核验（严禁产生任何文件写入）

> **为什么第一轮只读任务禁止运行 `npm ci`、`npx tsc -b` 和 `npm run build`？**
> - `npm ci` / `npm install` 会创建或改写 `node_modules/` 目录。
> - `npx tsc -b` 会根据 [`tsconfig.app.json`](../../tsconfig.app.json) 第 3 行配置写入增量编译缓存文件 `./node_modules/.tmp/tsconfig.app.tsbuildinfo`。
> - `npm run build` 会清空并写入生产构建目录 `dist/`。
>
> 因此，在 **第一轮只读接管任务** 中，**严禁执行 `npm ci`、`npx tsc -b`、`npm run build`**，仅允许读取文件与执行下方列出的纯只读 Git / 环境查询命令。

### 2.1 第一步：按顺序阅读 4 份交接文档与 2 份核心规则文件
1. **[`./CODEX_HANDOVER.md`](./CODEX_HANDOVER.md)**：全面掌握项目定位、V1.0 九大已交付功能、核心技术机制、作品数据系统、Azure 部署架构与版本状态。
2. **[`./KNOWN_ISSUES_AND_BACKLOG.md`](./KNOWN_ISSUES_AND_BACKLOG.md)**：明确当前全部待办事项与统一编号：
   - **`ISSUE-1`**：Photography 横向长廊 Pin 抖动修复（方案 A，涉及 [`../../src/components/sections/PhotographyWing.tsx`](../../src/components/sections/PhotographyWing.tsx) 与 [`../../src/components/sections/PhotographyWing.module.css`](../../src/components/sections/PhotographyWing.module.css)）
   - **`ISSUE-2`**：`SHA256SUMS` 公网访问限制
   - **`ISSUE-3`**：异步 Chunk 跨版本加载容错
   - **`ISSUE-4`**：部署并发锁读取时机
   - **`FEAT-1`**：真实作品导入
   - **`FEAT-2`**：本地作品管理工具
3. **[`./CODEX_SITES_MIGRATION.md`](./CODEX_SITES_MIGRATION.md)**：理解方案 C（GitHub 唯一源码 + Codex 开发 + Codex Sites 测试站 + Azure 生产站）的角色划分、单源码同步策略与待核实事项。
4. **[`../../AGENTS.md`](../../AGENTS.md) & [`../progress.md`](../progress.md)**：了解长期视觉设计令牌约束、TypeScript 严格规范、V1.0 六阶段版本保护台账及第 `1.5` 节 Codex 接管规则。

### 2.2 第二步：按数据流顺序只读审阅 9 个核心源码文件
1. **全局设计令牌与引导入口**：
   - [`../../src/styles/tokens.css`](../../src/styles/tokens.css)（全部色彩、间距、字阶与响应式 `--header-height` 变量）
   - [`../../src/main.tsx`](../../src/main.tsx)（GSAP 插件 `useGSAP`、`ScrollTrigger`、`Flip`、`ScrollToPlugin` 顶层一次性注册）
2. **数据契约与作品集合**：
   - [`../../src/types/gallery.ts`](../../src/types/gallery.ts)（`ArtworkItem`、`AiArtworkMeta`、`PhotoArtworkMeta`、`CuratorProfile`）
   - [`../../src/data/artworks.ts`](../../src/data/artworks.ts)（`ARTWORKS_COLLECTION` 与动态过滤/排序选择器）
3. **顶层状态与空间流编排**：
   - [`../../src/App.tsx`](../../src/App.tsx)（五大展区串联、`scrollToElementById`、`rAF` ScrollSpy、陀螺仪与全屏查看器状态）
4. **核心器物与交互组件**：
   - [`../../src/components/frame/ArtworkFrame.tsx`](../../src/components/frame/ArtworkFrame.tsx)（四层 DOM 结构、正反面统一上沿操作栏 `.frameTopRail`、180° 3D 翻转与背面防误触）
   - [`../../src/components/viewer/ArtworkViewer.tsx`](../../src/components/viewer/ArtworkViewer.tsx)（`<dialog>` + GSAP `Flip` 原位展开 + `1×–3×` 细节缩放/Pointer Capture 拖拽/双指捏合）
   - [`../../src/hooks/useGyroscopeParallax.ts`](../../src/hooks/useGyroscopeParallax.ts)（移动端陀螺仪权限、姿态校准、死区滤波与单例 `IntersectionObserver`）
   - [`../../src/components/sections/PhotographyWing.tsx`](../../src/components/sections/PhotographyWing.tsx) 及 [`../../src/components/sections/PhotographyWing.module.css`](../../src/components/sections/PhotographyWing.module.css)（桌面端 `ScrollTrigger` 横向长廊 + 移动端原生 `scroll-snap` 走廊）

### 2.3 第三步：执行纯只读 Git 基线与运行环境核查命令
```bash
# 自适应加载本地 WSL2 NVM 路径（若在 Codex 云端容器则自动跳过，使用容器默认 Node）
if [ -d "/home/csy/.nvm/versions/node/v24.22.2/bin" ]; then
  export PATH="/home/csy/.nvm/versions/node/v24.22.2/bin:$PATH"
fi

# 1. 只读检查当前工作区、分支、HEAD Commit SHA 与最近提交
git status -s
git branch -a -vv
git rev-parse HEAD
git log -n 8 --oneline --decorate

# 2. 只读核实全部 6 个已批准的阶段稳定标签 (batch-a-approved ~ batch-f-approved)
git tag -n1
git show-ref --tags -d

# 3. 只读检查 Node 与 npm 版本（不执行 npm ci / tsc / build）
node -v && npm -v
```

**预期基线对照值**：
- `master` 分支 V1.0 验收归档提交：`bb44c84` (`bb44c84004f5afbdfae3a869f09be558592c57bd` — 或归档本交接文档集后的最新文档提交)
- 六个已归档稳定标签（指向的目标 Commit SHA 必须严格一致）：
  - `batch-a-approved` → `3b0bc30` (`3b0bc30b6eb63566fa0f485a513f78bd8345fcae`)
  - `batch-b-approved` → `c579364` (`c5793640ef05f230f78886ff1cb94675d292bb74`)
  - `batch-c-approved` → `0271745` (`027174566e29847efb051ddb04854188660cb496`)
  - `batch-d-approved` → `05b8b4e` (`05b8b4e5bff2f71960c3ab764cd2b197dfecf887`)
  - `batch-e-approved` → `1a18c05` (`1a18c05725f93c92446b4d2b1d33e488099fec50`)
  - `batch-f-approved` → `bb44c84` (`bb44c84004f5afbdfae3a869f09be558592c57bd`)

### 2.4 第四步：输出《Codex 接管确认报告（阶段一：纯只读核验）》并停机等待授权
完成以上只读核查后，请按以下模板向用户输出第一轮报告，然后**立即停止并等待用户授权进入阶段二**：
1. **项目定位与方案 C 架构理解摘要**：简述奶油白艺术馆设计红线、技术栈（React 19 + TS 5.9 + Vite 8 + GSAP 3.15 + CSS Modules）以及方案 C（GitHub 唯一源码仓库 + Codex 开发 + Codex Sites 独立测试站 + Azure `https://csyverse.dev` 正式生产站）的权限边界。
2. **Git 基线与标签核验表**：列出当前分支、`HEAD` Commit SHA、`git status -s` 纯净度以及 `batch-a-approved` ～ `batch-f-approved` 六个历史标签的核对结果。
3. **后续待办（`ISSUE-1` ～ `ISSUE-4`、`FEAT-1`、`FEAT-2`）执行规划摘要**：
   - `ISSUE-1`：`PhotographyWing`（`src/components/sections/PhotographyWing.tsx` / `src/components/sections/PhotographyWing.module.css`）横向长廊 Pin 抖动基于 4 项候选假设的受控 A/B 排查与修复方案（保留方案 A）；
   - `ISSUE-2`：`SHA256SUMS` 公网访问限制；
   - `ISSUE-3`：异步 Chunk 跨版本加载容错；
   - `ISSUE-4`：部署并发锁读取时机；
   - `FEAT-1`：真实作品导入；
   - `FEAT-2`：本地作品管理工具。
4. **请示下一步指令**：询问用户是否批准进入「阶段二：在隔离分支/工作树中执行四项构建验证（`npx tsc -b`、`npm run lint`、`npm run build`、`npm audit --omit=dev`）」以及优先启动哪一项待办任务。

---

## 三、阶段二：获批后的隔离分支/工作树创建与四项构建验证

在收到用户明确授权开始开发或构建验证后，按以下步骤在**独立开发分支、独立 `git worktree` 或隔离云容器**中执行操作：

### 3.1 创建隔离开发分支或工作树
严禁直接在 `master` 上修改业务代码：
```bash
# 方式 A：在隔离容器或本地创建短期特性/修复分支
git switch master
git pull --ff-only origin master
git switch -c fix/photography-corridor-pin

# 方式 B：在本地使用 git worktree 创建完全独立的目录进行实验与构建
# git worktree add ../bf-fix-photo -b fix/photography-corridor-pin master
```

### 3.2 执行依赖安装与四项强制验证（获批后执行）
```bash
if [ -d "/home/csy/.nvm/versions/node/v24.22.2/bin" ]; then
  export PATH="/home/csy/.nvm/versions/node/v24.22.2/bin:$PATH"
fi

# 1. 若隔离环境中尚未安装 node_modules，按 package-lock.json 严格安装
if [ ! -d node_modules ]; then npm ci; fi

# 2. 运行四项强制质量与安全检查（注意：tsc -b 会写入 tsbuildinfo，build 会写入 dist/）
npx tsc -b
npm run lint
npm run build
npm audit --omit=dev

# 3. 如需在本地或容器内启动开发预览服（默认 http://localhost:5173）
npm run dev
```

---

## 四、提交 PR、部署 Codex Sites 测试站与回流 GitHub 流程

### 4.1 提交前的 6 项强制自检
1. [ ] `npx tsc -b` 零错误（遵守 `verbatimModuleSyntax: true` 与 `erasableSyntaxOnly: true`，类型导入使用 `import type`，不使用 TS `enum`）。
2. [ ] `npm run lint` 零错误、零警告。
3. [ ] `npm run build` 成功生成 `dist/`，且 `react-vendor` / `gsap-vendor` 拆包正常。
4. [ ] `npm audit --omit=dev` 为 `0 vulnerabilities`。
5. [ ] 样式均使用 CSS Modules + [`../../src/styles/tokens.css`](../../src/styles/tokens.css) 变量，未引入暗黑背景或硬编码杂色。
6. [ ] 桌面端（`1440×900`）与手机端（`390×844`）双视口下验证无横向溢出，且 `Motion: Active` 与 `Motion: Reduced` 均工作正常。

### 4.2 部署至 Codex Sites 独立测试站进行预览验收
1. 在特性分支构建静态产物后，写入测试站点标识元数据以便核对源码版本：
   ```bash
   npm run build
   cat > dist/.release-meta.json <<EOF
   {
     "project": "Between Frames",
     "deployedTo": "codex-sites-preview",
     "branch": "$(git rev-parse --abbrev-ref HEAD)",
     "headCommitSha": "$(git rev-parse HEAD)",
     "codeCommitSha": "$(git log -n 1 --format='%H' -- src/ index.html vite.config.ts package.json)",
     "builtAtUtc": "$(date -u +'%Y-%m-%dT%H:%M:%SZ')"
   }
   EOF
   ```
2. 将 `dist/` 部署至 **Codex Sites** 独立测试站点，并向用户提供预览 URL、`<preview-url>/.release-meta.json` 校验结果及分步人工验收指南。

### 4.3 验收通过后回流 GitHub 主分支
当用户在 Codex Sites 测试站确认功能与视觉效果验收通过后：
1. 更新 [`../progress.md`](../progress.md) 记录本次完成项与最新 Commit SHA。
2. 将特性分支合并回 `master` 并推送至 GitHub 私有仓库（`origin`）：
   ```bash
   git switch master
   git merge --no-ff fix/photography-corridor-pin -m "Merge branch 'fix/photography-corridor-pin'"
   git push origin master
   ```

---

## 五、何时以及如何发布至 Azure 正式生产站（`https://csyverse.dev`）

> **生产发布铁律**：将代码合并到 GitHub `master` **绝不等于**自动发布到 `https://csyverse.dev`。只有当用户明确下达 **「批准将当前版本发布至 Azure 生产站」** 指令时，才可在本地 WSL2 环境调用 [`../../scripts/deploy-azure.sh`](../../scripts/deploy-azure.sh) 执行生产发布。

获批后的标准生产发布与回滚命令（仅限本地 WSL2 执行，参数与真实脚本完全一致）：
```bash
# 1. 在本地 WSL2 同步 GitHub 最新已验收的 master
cd /home/csy/projects/personal_website
git switch master
git pull --ff-only origin master

# 2. 先执行 --dry-run 预检（本地构建打包 + 远程只读预检，不上传不切换）
./scripts/deploy-azure.sh --release-id <semantic-release-id> --dry-run

# 3. 执行正式原子发布（自动完成上传、SHA256 校验、flock + mv -Tf 切换与 HTTPS 全资源检查）
./scripts/deploy-azure.sh --release-id <semantic-release-id> --stage production --approval user-approved

# 4. 如需查看或秒级原子回滚至上一稳定版本（不删除任何目录）
./scripts/rollback-azure.sh --list
./scripts/rollback-azure.sh batch-e-1a18c05
```

---

## 六、十条绝对禁止事项（Do NOTs）

1. **禁止在第一轮只读接管任务中写入文件**：未获批准前不得执行 `npm ci`、`npx tsc -b`、`npm run build` 或修改任何源码文件。
2. **禁止删除或移动历史稳定标签**：不得删除或强制覆盖 `batch-a-approved` ～ `batch-f-approved` 及 `hotfix/mobile-1d18475`。
3. **禁止破坏性 Git 命令**：不得对 `master` 执行 `git reset --hard` 或 `git push --force`。
4. **禁止在 Azure 服务器上执行构建**：Azure 主机仅有 `836 MiB` 内存，严禁在服务器上运行 `npm install`、`tsc` 或 `vite build`。
5. **禁止触碰 `sing-box` 服务（TCP `8443`）**：严禁修改 `/etc/sing-box/`，严禁停止、重启 `sing-box` 或将其端口改回 `443`。
6. **禁止使用 `ln -sfn` 切换生产软链接**：生产环境 `/var/www/between-frames/current` 必须通过 `scripts/deploy-azure.sh` 或 `scripts/rollback-azure.sh` 中的 `flock` + 同目录临时软链接 + `sudo mv -Tf` 原子切换。
7. **禁止删除服务器历史版本目录**：不得删除 `/var/www/between-frames/releases/` 下的 `batch-d-05b8b4e`、`hotfix-1d18475`、`batch-e-1a18c05` 等任何历史目录。
8. **禁止修改正式域名 DNS**：不得将 `csyverse.dev` 或 `www.csyverse.dev` 指向 Codex Sites 测试环境。
9. **禁止泄露或提交凭据与隐私数据**：不得在代码、文档或日志中输出 SSH 私钥、Token，不得导入未清除 GPS EXIF 的原始照片。
10. **禁止推翻已验收的视觉与交互核心设计，禁止未经授权直接发布生产环境或提前启动 V2.0 WebGL 3D 展厅开发**。
