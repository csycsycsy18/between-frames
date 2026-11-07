# Between Frames — 项目进度与多 Agent 交接主控台 (`docs/progress.md`)

> **文档职责**：本文件是 **Gemini 开发 Agent** 与 **Claude Opus 审查 Agent (`between-frames-reviewer`)** 协同工作的实时进度与交付证据中心。每次完成一个交付批次（或完成审查修复）必须同步更新本文件；审查 Agent 每次审查前必须读取 [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md) 与本文件，对 [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md) 优先读取当前阶段相关章节（必要时才读全文），无需依赖任何聊天上下文记忆。

---

## 1. 当前开发阶段与门禁状态（Current Stage & Gate Status）

| 维度 | 当前状态 |
| :--- | :--- |
| **当前所处批次** | **交付 F（Batch F：Azure Nginx 原子发布/回滚工具链、分级缓存配置优化与 Batch E 候选版 `batch-e-1a18c05` 线上发布 / Stage 1.6 · 生产安全关卡）** |
| **开发状态** | **已完成交付 E（`1a18c05`，已通过 Claude Opus 独立代码审查 `PASS`）与交付 F（`e452098`：`F0` 只读调查、`F1` 原子发布/回滚脚本、`F2` Nginx 备份与分级缓存优化及 Certbot 模拟续期验证、`F3` 将 `batch-e-1a18c05` 候选版安全发布至 `https://csyverse.dev` 并完成真实原子回滚演练、`F4` 文档校准）** |
| **审查状态 (`between-frames-reviewer`)** | **交付 A–E 均已通过 Claude Opus 独立审查（`PASS`）；交付 F 工程化脚本与线上候选版待审查与用户真机验收** |
| **用户验收状态** | **交付 A–D 均已最终验收通过（`batch-a-approved` ~ `batch-d-approved`）；交付 E（候选版 `batch-e-1a18c05` 已上线 `https://csyverse.dev`）与交付 F（`e452098`）等待用户在真实手机上验收陀螺仪空间视差与线上发布效果（暂不创建 `batch-e-approved` / `batch-f-approved` Tag）** |
| **GitHub 私有仓库备份状态** | **已连接 `origin` (`https://github.com/csycsycsy18/between-frames`)；`batch-a-approved`、`batch-b-approved`、`batch-c-approved`、`batch-d-approved`（`05b8b4e`）及本地分支 `hotfix/mobile-1d18475` 均保留不变；未经用户明确授权不自动推送远程** |
| **阶段门禁（Stage Gate）** | 🔒 **LOCKED — `batch-e-1a18c05` 候选版已上线 `https://csyverse.dev` 供真机验收；等待用户手机真机验收与最终批准，严禁自动创建 `batch-e-approved`/`batch-f-approved` 标签或进入 Batch G/H** |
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
| **交付 E** | Stage 1.5 | **版本前置核对与 `Expand` 矢量 SVG 替换（`E0`）、全站 7 视口响应式与安全区校准（`E1`）、移动端可选陀螺仪空间视差 `useGyroscopeParallax`（`E2`）、数据驱动性能优化（`React.lazy` + Vendor 拆包 + 非阻塞字体 + `CLS = 0.0000`，`E3`）、无障碍回归验证与完整 `README.md`（`E4`）**（候选发布关卡） | 🔄 **已通过 Opus 审查并上线候选版 `batch-e-1a18c05`（待手机真机陀螺仪验收）** | `1a18c05`, `8c8a725` | **已通过 (`PASS`)** |
| **交付 F** | Stage 1.6 | **Azure Ubuntu 24.04 (`https://csyverse.dev` / `https://www.csyverse.dev`) 只读环境调查（`F0`）、`flock` + `mv -Tf` 原子发布/回滚脚本（`F1`）、Nginx 配置备份与无重复 `Cache-Control` 分级缓存优化及 Certbot 续期验证（`F2`）、`batch-e-1a18c05` 候选版发布与真实回滚演练（`F3`）、部署文档校准（`F4`）**（生产安全关卡） | 🔄 **已实施完成并上线验证（待用户最终验收）** | `e452098` | 待验收 |

### 2.2 每批次稳定版本 Git Tag 与 GitHub 私有仓库备份台账（Version Protection & GitHub Backup Ledger）

- **本地仓库路径**：`/home/csy/projects/personal_website`
- **GitHub 私有仓库（`origin`）**：`https://github.com/csycsycsy18/between-frames`（分支：`master` → `origin/master`）
- **Azure 线上版本目录（`/var/www/between-frames/releases/`）**：
  - `batch-d-05b8b4e`（已完整保留）
  - `hotfix-1d18475`（已完整保留，随时可通过 `./scripts/rollback-azure.sh hotfix-1d18475` 秒级切回）
  - `batch-e-1a18c05`（当前 `current` 指向的候选发布版，内含 `.release-meta.json` 与 `SHA256SUMS`）

| 批次 | 最终验收 Commit SHA | 稳定版本 Git Tag | GitHub 同步状态 (`origin`) | 用户批准情况 | 可恢复版本信息（非破坏性回滚命令） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **基线 (Baseline)** | `37cd7b8` | — | ✅ 已同步至 `origin/master` | ✅ 已确认 | `git switch -c rollback/baseline 37cd7b8` |
| **交付 A (Batch A)** | `3b0bc30` | `batch-a-approved` *(✅ 已创建，指向 `3b0bc30`)* | ✅ Commit 与 `batch-a-approved` Tag 均已推送至 `origin` | ✅ 用户已验收通过 | `git switch -c rollback/batch-a batch-a-approved` |
| **交付 B (Batch B)** | `c579364` | `batch-b-approved` *(✅ 已创建，指向 `c579364`)* | ✅ Commit 与 `batch-b-approved` Tag 均已推送至 `origin` | ✅ 用户已验收通过 | `git switch -c rollback/batch-b batch-b-approved` |
| **交付 C (Batch C)** | `0271745` | `batch-c-approved` *(✅ 本地已创建，指向 `0271745`)* | ✅ Commit 已在 `origin/master`（Tag 待授权推送） | ✅ 用户已正式批准通过验收 | `git switch -c rollback/batch-c batch-c-approved` |
| **交付 D (Batch D)** | `05b8b4e` *(代码 `7efd2a1`)* | `batch-d-approved` *(✅ 本地已创建，指向 `05b8b4e`)* | ✅ `05b8b4e` 与 `1431608` 已在 `origin/master`（Tag 待授权推送） | ✅ 用户已正式批准最终验收通过（`2026-11-02`） | `git switch -c rollback/batch-d batch-d-approved` |
| **交付 D 移动端 Hotfix** | `1d18475` *(代码 `a7bb5f2`)* | 分支保护: `hotfix/mobile-1d18475` | ⏳ 本地已保存（线上保留 `releases/hotfix-1d18475`） | ✅ 已部署验证并完整保留 | 线上: `./scripts/rollback-azure.sh hotfix-1d18475` |
| **交付 E (Batch E)** | `1a18c05` *(代码)* / `8c8a725` *(文档)* | `batch-e-approved` *(⏳ 待真机陀螺仪验收通过后创建)* | ⏳ 本地已提交（线上已发布候选版 `releases/batch-e-1a18c05`） | ⏳ Opus 审查 `PASS`，待用户手机真机验收 | 线上: `./scripts/rollback-azure.sh hotfix-1d18475` |
| **交付 F (Batch F)** | `e452098` *(待最终验收)* | `batch-f-approved` *(⏳ 待用户最终批准后创建)* | ⏳ 本地已提交（待用户授权后推送） | ⏳ 待用户最终验收 | `git revert --no-edit e452098` |

---

## 3. 已完成任务清单（Completed Tasks）

### 3.1 – 3.5 交付 A 至交付 D（全部已完成并归档）
- [x] **交付 A (`batch-a-approved` → `3b0bc30`)**：设计令牌、字体系统、空间光影背景、珍珠白三层画框（`±4.8°` 倾角）、12 幅占位作品与设计系统样板间。
- [x] **交付 B (`batch-b-approved` → `c579364`)**：`EntranceHero` 晨雾入场仪式与跳过机制、`usePointerParallax` 多层阻尼鼠标视差、`AtriumHall` 中央展厅空间推进与双展翼门户。
- [x] **交付 C (`batch-c-approved` → `0271745`)**：动态作品集合管理、背面元数据契约、`AiArtWing` 12 列非对称沙龙画廊与 `PhotographyWing` 桌面横向 `ScrollTrigger` 长廊 / 移动端原生 `scroll-snap` 触控长廊。
- [x] **交付 D (`batch-d-approved` → `05b8b4e` + 移动端 Hotfix `a7bb5f2`)**：双面画框对称 3D 翻转、专属 `.frameTopRail` 上沿操作栏零遮挡、`ArtworkViewer` 全屏检视器（GSAP `Flip` + `1×–3×` 缩放/平移/双指捏合）、`AboutSpace` 策展人空间、`GalleryFooter` 及上线后 Android 真机 3 项 Hotfix。

### 3.6 交付 E：全站响应式校准、移动端可选陀螺仪空间视差、数据驱动性能优化与文档收口（Stage 1.5 — Commit `1a18c05`，Opus 审查 `PASS`）
- [x] **`E0` 前置版本核对、Hotfix 保护与 `Expand` 矢量 SVG 替换（[`ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx)）**：保留 `hotfix/mobile-1d18475` 与全部历史 Tag，将正反面 `Expand` 图标替换为内联矢量 `<FrameExpandSvgIcon />`（翻转前后 `0px` 偏差）。
- [x] **`E1` 全站 7 视口响应式与安全区精调**：适配 `360×800` ~ `1440×900` 全部 7 视口（`overflowPx = 0`，对称偏差 `0px`），增加 `viewport-fit=cover`、`env(safe-area-inset-*)` 与响应式 `--header-height`。
- [x] **`E2` 移动端可选陀螺仪空间视差（[`src/hooks/useGyroscopeParallax.ts`](file:///home/csy/projects/personal_website/src/hooks/useGyroscopeParallax.ts)）**：默认关闭（`Tilt: Off`）、点击显式请求权限（iOS `requestPermission()`）、`1400ms` 传感器检测、初始参考姿态校准与横竖屏重映射、`±1.1°` 死区、`0.22` 低通滤波、`±4.2deg` 最大倾角钳制、共享 `IntersectionObserver` 及翻转/弹窗/减弱动态自动暂停归零。
- [x] **`E3` 数据驱动性能优化（[`vite.config.ts`](file:///home/csy/projects/personal_website/vite.config.ts)、[`src/App.tsx`](file:///home/csy/projects/personal_website/src/App.tsx)）**：`DesignSystemShowcase` `React.lazy` 按需加载 + `react-vendor` / `gsap-vendor` 拆包（业务主包缩减 77% 至 `36.77 kB` gzip）、非阻塞字体加载（`LCP = 528ms`）、ScrollSpy `rAF` 节流与 `CLS = 0.0000`。
- [x] **`E4` 无障碍回归测试与 `README.md` 重写**。

### 3.7 交付 F：Azure Nginx 原子发布/回滚工具链、分级缓存配置优化与候选版上线验证（Stage 1.6 — Commit `e452098`）
- [x] **`F0` 只读部署环境调查**：
  - 通过 WSL2 `~/.ssh/azure-vps-key` 对 Azure 主机 `csyfreemachine` (`20.78.103.30`, Ubuntu `24.04.5 LTS`, `836 MiB` RAM) 完成只读核查：确认 `sing-box` 独立运行于 TCP `8443` (`MainPID=1057401`)，Nginx 运行于 TCP `80/443`，`current` 原指向 `/var/www/between-frames/releases/hotfix-1d18475`，历史目录 `batch-d-05b8b4e` 与 `hotfix-1d18475` 完好，Let's Encrypt 证书涵盖 `csyverse.dev` 与 `www.csyverse.dev`（有效期至 `2027-01-31`）。
- [x] **`F1` 编写本地构建打包上传脚本与服务器原子发布/回滚脚本（[`scripts/deploy-azure.sh`](file:///home/csy/projects/personal_website/scripts/deploy-azure.sh)、[`scripts/rollback-azure.sh`](file:///home/csy/projects/personal_website/scripts/rollback-azure.sh)、[`scripts/nginx-between-frames.conf`](file:///home/csy/projects/personal_website/scripts/nginx-between-frames.conf)）**：
  - **严格本地构建与元数据记录**：所有 `tsc -b`、`lint`、`build`、`audit` 均在本地 WSL2 执行，生成 `dist/.release-meta.json`（记录 `releaseId`、`releaseStage`、`approvalStatus`、完整 `headCommitSha` 与 `codeCommitSha`）及全文件 `SHA256SUMS`。
  - **并发锁与真正 POSIX 原子切换（`flock` + 同目录临时软链接 + `mv -Tf`）**：摒弃存在短暂 `unlink` 空窗期的 `ln -sfn`，在 `/var/lock/between-frames-deploy.lock` 文件锁保护下创建同目录临时软链接 `/var/www/between-frames/.current.tmp.$$` 并通过 `sudo mv -Tf` 原子替换 `/var/www/between-frames/current`。
  - **版本保护与审计日志**：绝不覆盖已存在的版本目录，绝不删除任何历史版本，每次发布或回滚自动追加审计记录至 `/var/www/between-frames/deploy-history.log`。
- [x] **`F2` 备份并优化线上 Nginx 分级缓存策略 + 验证 Certbot 自动续期**：
  - 先创建完整备份 `/etc/nginx/backups/between-frames.20261107-092141.bak`，再更新 `/etc/nginx/sites-available/between-frames`。
  - **消除重复 `Cache-Control` 与安全头丢失**：不混用 `expires` 与 `add_header Cache-Control`，并在每个定义 `add_header` 的 `location` 块内显式保留 `X-Frame-Options: SAMEORIGIN`、`X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`：
    - `/index.html` 与 `/.release-meta.json`：`Cache-Control: no-cache, no-store, must-revalidate`
    - `/assets/*`（带 Hash 的分包）：`Cache-Control: public, max-age=31536000, immutable`
    - `/artworks/*`（未来可能同名替换的作品图片）：`Cache-Control: public, max-age=300, must-revalidate` + `ETag`
    - 开启 `gzip_types` 覆盖 JS/CSS/JSON/SVG。
  - 执行 `sudo certbot renew --dry-run` 模拟续期测试通过（`all simulated renewals succeeded`），测试后复核 `sudo nginx -t` 通过且 `sing-box` (`MainPID=1057401`) 状态未变。
- [x] **`F3` 发布 Batch E 候选版（`batch-e-1a18c05`）并执行真实线上回滚演练**：
  - 使用 `./scripts/deploy-azure.sh --release-id batch-e-1a18c05` 将候选版发布至 `/var/www/between-frames/releases/batch-e-1a18c05` 并原子切换 `current`，校验 `https://csyverse.dev`、`https://www.csyverse.dev` 及全部 5 个 `/assets/*` 分包均返回 `HTTP 200`。
  - 执行 `./scripts/rollback-azure.sh hotfix-1d18475` 实测原子回滚至 `hotfix-1d18475`（验证旧版单包 `/assets/index-17_cl8Pu.css` 与 `/assets/index-DXiGvg7W.js` 返回 `HTTP 200`），随后执行 `./scripts/rollback-azure.sh batch-e-1a18c05` 原子切回候选版供用户手机真机验收。全程 `sing-box` (`MainPID=1057401`) 零中断、零重启。
- [x] **`F4` 同步更新 `README.md`、`AGENTS.md`、`implementation_plan.md` 与 `docs/progress.md`**。

---

## 4. 当前批次阶段交付报告（【交付 F 完成报告】发布工程化与 `batch-e-1a18c05` 候选版上线验证）

### 4.1 仓库与线上环境状态核实
- **本地工作目录**：`/home/csy/projects/personal_website`
- **Batch E 功能提交**：`1a18c05`（文档同步：`8c8a725`）
- **Batch F 部署工程提交**：`e452098` (`ops(batch-f): add atomic Azure deployment/rollback scripts, Nginx cache config, and release verification`)
- **远程服务器**：`azureuser@20.78.103.30` (`csyfreemachine`, Ubuntu `24.04.5 LTS`)
- **远程当前生效版本 (`readlink -f /var/www/between-frames/current`)**：
  `/var/www/between-frames/releases/batch-e-1a18c05`
- **远程完整保留的历史版本 (`/var/www/between-frames/releases/`)**：
  - `batch-e-1a18c05`（当前生效候选版）
  - `hotfix-1d18475`（随时可回滚）
  - `batch-d-05b8b4e`（随时可回滚）
- **远程 Nginx 备份路径**：`/etc/nginx/backups/between-frames.20261107-092141.bak`

### 4.2 交付 F 新增 / 修改文件清单
| 操作 | 文件路径 | 核心职责与变更说明 |
| :--- | :--- | :--- |
| `NEW` | [`scripts/deploy-azure.sh`](file:///home/csy/projects/personal_website/scripts/deploy-azure.sh) | 本地一键校验构建、生成 `.release-meta.json` 与 `SHA256SUMS`、上传解压、远程 `flock` + 同目录临时软链接 `mv -Tf` 原子切换、HTTPS 全资源校验与失败自动回滚脚本 |
| `NEW` | [`scripts/rollback-azure.sh`](file:///home/csy/projects/personal_website/scripts/rollback-azure.sh) | 远程版本列表查看（`--list`）与秒级 `flock` + `mv -Tf` 原子回滚/切换脚本（含首页、JS/CSS 静态资源与 `sing-box` 8443 状态核验） |
| `NEW` | [`scripts/nginx-between-frames.conf`](file:///home/csy/projects/personal_website/scripts/nginx-between-frames.conf) | 与线上 `/etc/nginx/sites-available/between-frames` 同步的标准配置：保留 Certbot TLS，实现无重复 `Cache-Control` 的三级缓存策略、Gzip 多类型压缩与安全响应头继承 |
| `MODIFY` | [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md), [`README.md`](file:///home/csy/projects/personal_website/README.md), [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md), [`docs/progress.md`](file:///home/csy/projects/personal_website/docs/progress.md) | 统一更新为 `csyverse.dev` / `www.csyverse.dev`、语义化版本目录、`flock` + `mv -Tf` 原子软链接切换与三级缓存策略规范 |

### 4.3 线上实测验证与回滚演练证据
1. **线上版本元数据 (`curl -sS https://csyverse.dev/.release-meta.json`)**：
   ```json
   {
     "project": "Between Frames",
     "releaseId": "batch-e-1a18c05",
     "releaseStage": "batch-e-release-candidate",
     "approvalStatus": "pending-mobile-gyro-acceptance",
     "branch": "master",
     "headCommitSha": "8c8a725c6fd277ae4cf5e1bdabe2f8decba18112",
     "headShortSha": "8c8a725",
     "codeCommitSha": "1a18c05725f93c92446b4d2b1d33e488099fec50",
     "codeShortSha": "1a18c05",
     "builtAtUtc": "2026-11-07T09:25:14Z",
     "builtIn": "WSL2-local"
   }
   ```
2. **三级缓存与安全响应头实测 (`curl -I -H "Accept-Encoding: gzip"`)**：
   - `https://csyverse.dev/`：`HTTP/1.1 200 OK`，单一 `Cache-Control: no-cache, no-store, must-revalidate`，`Content-Encoding: gzip`，含 `X-Frame-Options: SAMEORIGIN`、`X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`。
   - `https://csyverse.dev/assets/index-ri4QM_4o.js`（及 `react-vendor`、`gsap-vendor`、`rolldown-runtime`、`index-BQq10icN.css`）：全部 `HTTP/1.1 200 OK`，单一 `Cache-Control: public, max-age=31536000, immutable`，`Content-Encoding: gzip`，安全头完整。
   - `https://csyverse.dev/artworks/placeholders/ai-celadon-3x4.svg`：`HTTP/1.1 200 OK`，单一 `Cache-Control: public, max-age=300, must-revalidate`，带 `ETag` 与 `Content-Encoding: gzip`，安全头完整。
3. **真实原子回滚演练记录 (`/var/www/between-frames/deploy-history.log`)**：
   - `2026-11-07T09:25:33Z | action=deploy | release=batch-e-1a18c05 | ... | prev=.../hotfix-1d18475 | current=.../batch-e-1a18c05`
   - `2026-11-07T09:26:23Z | action=rollback-or-switch | target=hotfix-1d18475 | prev=.../batch-e-1a18c05 | current=.../hotfix-1d18475`（实测旧版 HTML 与 JS/CSS 全部 200 OK）
   - `2026-11-07T09:26:36Z | action=rollback-or-switch | target=batch-e-1a18c05 | prev=.../hotfix-1d18475 | current=.../batch-e-1a18c05`（实测切回候选版全部 5 个分包 200 OK）
4. **`sing-box` 服务零干扰验证**：
   - 部署前、Nginx 更新后、Certbot 模拟续期后、候选版发布后、回滚演练后，`sing-box` 始终保持 `active`（监听 `:8443`），主进程 `MainPID=1057401` 零变化。

---

## 5. 待解决问题与已知限制（Open Issues & Non-Blocking Items）

1. **Batch E 真实手机陀螺仪空间视差待用户真机最终验收**：
   - `batch-e-1a18c05` 候选版已上线 `https://csyverse.dev`，等待用户在真实手机浏览器中点击顶栏 `Tilt: Off` → `Tilt: Active` 检验真机陀螺仪体验。在用户确认验收通过前，不创建 `batch-e-approved` 或 `batch-f-approved` 标签。
2. **开发依赖 `minimatch` 低危告警（零生产影响，非阻塞）**：
   - 生产环境审计 `npm audit --omit=dev` 实测为 `0 vulnerabilities`。

---

## 6. 最近 Git 提交记录与安全回滚说明（Recent Git Commits & Safe Rollback）

| Commit SHA | 提交时间 | Commit Message | 变更规模 | 阶段角色 |
| :--- | :--- | :--- | :--- | :--- |
| `e452098` | `2026-11-07 17:29:13 +0800` | `ops(batch-f): add atomic Azure deployment/rollback scripts, Nginx cache config, and release verification` | `6 files changed, 664 insertions(+), 80 deletions(-)` | **交付 F 原子发布/回滚脚本、Nginx 缓存配置与部署文档校准** |
| `8c8a725` | `2026-11-07 16:39:23 +0800` | `docs(progress): record Batch E delivery report, performance metrics, and multi-viewport verification` | `1 file changed, 109 insertions(+), 114 deletions(-)` | **交付 E 进度文档记录** |
| `1a18c05` | `2026-11-07 16:35:54 +0800` | `feat(batch-e): implement mobile gyroscope parallax, multi-viewport responsive polish, SVG expand icon, and bundle/CLS optimization` | `15 files changed, 1167 insertions(+), 146 deletions(-)` | **交付 E 功能、陀螺仪视差、响应式与性能优化主提交（Opus 审查 `PASS`）** |
| `1d18475` | `2026-11-03 12:05:19 +0800` | `docs(progress): record Batch D post-deployment mobile hotfix (P1-1, P1-2, P1-3)` | `1 file changed, 20 insertions(+), 12 deletions(-)` | **交付 D 上线后移动端 Hotfix 进度归档（分支: `hotfix/mobile-1d18475`）** |
| `a7bb5f2` | `2026-11-03 12:04:21 +0800` | `fix(batch-d): resolve mobile blue tap highlight, backface flip lock, and mobile layout alignment` | `11 files changed, 314 insertions(+), 79 deletions(-)` | **交付 D 上线后 Android 真机 3 项移动端独立 Hotfix** |
| `05b8b4e` | `2026-11-02 19:01:47 +0800` | `docs(progress): mark Batch D as approved and archive final acceptance status` | `1 file changed, 28 insertions(+), 23 deletions(-)` | **交付 D 用户最终验收归档提交（Tag: `batch-d-approved`）** |

- **线上与本地安全回滚说明**：
  1. **线上秒级原子回滚至上一稳定版（`hotfix-1d18475` 或 `batch-d-05b8b4e`）**：
     ```bash
     ./scripts/rollback-azure.sh hotfix-1d18475
     ```
  2. **线上 Nginx 配置回滚（如需恢复修改前配置）**：
     ```bash
     ssh -i ~/.ssh/azure-vps-key azureuser@20.78.103.30 "sudo cp -a /etc/nginx/backups/between-frames.20261107-092141.bak /etc/nginx/sites-available/between-frames && sudo nginx -t && sudo systemctl reload nginx"
     ```
  3. **本地 Git 非破坏性回滚**：
     ```bash
     git revert --no-edit e452098
     ```

---

## 7. 下一步计划（Next Steps）

1. **等待用户在真实手机上访问 `https://csyverse.dev` 验收 Batch E 候选版（特别是真机陀螺仪空间视差与 SVG `Expand` 图标）**：
   - 如真机体验发现任何需要微调的手感或阈值问题，可在本地定向调整后通过 `./scripts/deploy-azure.sh` 快速发布新候选版本；如需立即回退线上版本，可执行 `./scripts/rollback-azure.sh hotfix-1d18475`。
2. **待用户正式批准 Batch E 与 Batch F 后完成最终归档**：
   - 在获得用户明确验收批准前，**不创建 `batch-e-approved` 或 `batch-f-approved` 标签，不自动推送 GitHub，也不进入后续阶段**。

---

## 8. 以后每阶段交付的强制进度文档维护要求（Per-Stage Handoff Checklist）

1. [x] 更新本文件 **第 1 节（当前开发阶段与门禁状态）**、**第 2.1 节（六阶段全局开发进度矩阵）** 与 **第 2.2 节（每批次稳定版本 Git Tag 与 GitHub 私有仓库备份台账）**。
2. [x] 在 **第 3 节（已完成任务清单）** 勾选并补充本批次实际完成的任务项与关键文件链接。
3. [x] 在 **第 4 节（当前批次阶段交付报告）** 写入最新批次的完整交付报告（含真实文件变更表、线上实测数据与回滚证据）。
4. [x] 在 **第 5 节（待解决问题与已知限制）** 如实更新待跟踪事项。
5. [x] 在 **第 6 节（最近 Git 提交记录与安全回滚说明）** 记录最新 Commit SHA、Commit Message 与非破坏性安全回滚方式。
6. [x] 在 **第 7 节（下一步计划）** 明确下一阶段目标，并在回复用户的报告中附带分步式 **《人工亲自验收与功能检测指南》**，保持阶段门禁为 `LOCKED` 直至用户明确批准。
