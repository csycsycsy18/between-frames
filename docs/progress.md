# Between Frames — 项目进度与多 Agent 交接主控台 (`docs/progress.md`)

> **文档职责**：本文件是 **Gemini 开发 Agent** 与 **Claude Opus 审查 Agent (`between-frames-reviewer`)** 协同工作的实时进度与交付证据中心。每次完成一个交付批次（或完成审查修复）必须同步更新本文件；审查 Agent 每次审查前必须读取 [`AGENTS.md`](file:///home/csy/projects/personal_website/AGENTS.md) 与本文件，对 [`implementation_plan.md`](file:///home/csy/projects/personal_website/implementation_plan.md) 优先读取当前阶段相关章节（必要时才读全文），无需依赖任何聊天上下文记忆。

---

## 1. 当前开发阶段与门禁状态（Current Stage & Gate Status）

| 维度 | 当前状态 |
| :--- | :--- |
| **当前所处批次** | **V1.0 全阶段圆满收官（Batch A – Batch F 全部完成并通过最终用户验收 · Stage 1.0 – Stage 1.6 闭环归档）** |
| **开发状态** | **已完成 V1.0 全部六个批次开发与线上发布：交付 A（`3b0bc30`）、交付 B（`c579364`）、交付 C（`0271745`）、交付 D（`05b8b4e` + 移动端 Hotfix `a7bb5f2`/`1d18475`）、交付 E（`1a18c05`/`8c8a725`）、交付 F（`e452098`）** |
| **审查状态 (`between-frames-reviewer`)** | **交付 A – 交付 F 均已完成 Claude Opus 独立代码与工程审查并通过（`PASS`）** |
| **用户验收状态** | **✅ V1.0 全阶段（Batch A – Batch F）已于 `2026-11-09` 正式通过用户最终验收（含手机真机陀螺仪空间视差与线上发布验收）；已创建全部六个阶段稳定标签 `batch-a-approved` ~ `batch-f-approved`** |
| **GitHub 私有仓库备份状态** | **✅ 已连接并同步至 `origin` (`https://github.com/csycsycsy18/between-frames`)；`master` 主分支及 `batch-a-approved`、`batch-b-approved`、`batch-c-approved`、`batch-d-approved`、`batch-e-approved`、`batch-f-approved` 六个验收标签全部同步完毕** |
| **阶段门禁（Stage Gate）** | 🔒 **LOCKED — V1.0 正式验收归档完成；未经用户明确指令，不自动启动 Batch G，不修改 Azure 配置或执行新部署** |
| **最近更新日期** | `2026-11-09` |

---

## 2. 六阶段全局开发进度矩阵与版本保护台账（Batch A – Batch F）

### 2.1 六阶段全局开发进度矩阵

| 批次 | 对应阶段 | 核心范围 | 状态 | 对应 Git Commit | 审查结论 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **基线** | Pre-Stage 1.0 | 初始 Vite + React 19 + TS 5.9 模板与技能库归档 | ✅ 已完成 | `37cd7b8` | N/A |
| **交付 A** | Stage 1.0 + 1.1 | 工程基础、标准设计令牌、字体排版、空间光影背景、顶栏、珍珠白立体画框 `ArtworkFrame`、12 幅占位作品与视觉设计系统样板页 | ✅ **已完成（用户验收通过 · `batch-a-approved`）** | `8b53880`, `3161d61`, `3b0bc30` | 已通过 (`PASS`) |
| **交付 B** | Stage 1.2 | 沉浸式首页 `EntranceHero`（入场仪式+跳过机制）、鼠标多层视差 `usePointerParallax` 与中央展厅 `AtriumHall`（强制视觉关卡 1） | ✅ **已完成（用户验收通过 · `batch-b-approved`）** | `9ed75a6`, `83f18ad`, `c579364` | 已通过 (`PASS`) |
| **交付 C** | Stage 1.3 | **动态作品集合（增删/隐藏 `published`/排序 `order`）+ 背面元数据预留（`aiMeta`/`photoMeta`）**、`AiArtWing`（12 列非对称沙龙画廊）与 `PhotographyWing`（桌面端 `ScrollTrigger` 横向长廊 + **手机端横向触摸滑动 `scroll-snap-type: x mandatory` 摄影长廊**）（强制视觉关卡 2） | ✅ **已完成（用户验收通过 · `batch-c-approved`）** | `3565d7c`, `0271745` | 已通过 (`PASS`) |
| **交付 D** | Stage 1.4 | **双面画框对称 3D 翻转 + 统一画框上沿操作栏（`Frame Top Rail` 移出画面零遮挡）+ `ArtworkViewer`（GSAP `Flip` 原位放大 + `cqw`/`cqh` 容器自适应最大化 + 1×~3× 细节缩放/Pointer Capture 拖拽/双指捏合）** + `AboutSpace` 策展人空间与 `GalleryFooter` + 上线后 Android 真机 Hotfix（功能闭环关卡） | ✅ **已完成（用户最终验收通过 · `batch-d-approved`，含移动端 Hotfix `a7bb5f2`/`1d18475`）** | `0ea26a3`, `e6bd4d6`, `253b82a`, `7efd2a1`, `05b8b4e`, `a7bb5f2` | 已通过 (`PASS`) |
| **交付 E** | Stage 1.5 | **版本前置核对与 `Expand` 矢量 SVG 替换（`E0`）、全站 7 视口响应式与安全区校准（`E1`）、移动端可选陀螺仪空间视差 `useGyroscopeParallax`（`E2`）、数据驱动性能优化（`React.lazy` + Vendor 拆包 + 非阻塞字体 + `CLS = 0.0000`，`E3`）、无障碍回归验证与完整 `README.md`（`E4`）**（候选发布关卡） | ✅ **已完成（Opus 审查 `PASS` + 用户真机最终验收通过 · `batch-e-approved`）** | `1a18c05`, `8c8a725` | 已通过 (`PASS`) |
| **交付 F** | Stage 1.6 | **Azure Ubuntu 24.04 (`https://csyverse.dev` / `https://www.csyverse.dev`) 只读环境调查（`F0`）、`flock` + `mv -Tf` 原子发布/回滚脚本（`F1`）、Nginx 配置备份与无重复 `Cache-Control` 分级缓存优化及 Certbot 续期验证（`F2`）、`batch-e-1a18c05` 线上发布与真实回滚演练（`F3`）、部署文档校准（`F4`）**（生产安全关卡） | ✅ **已完成（Opus 审查 `PASS` + 用户最终验收通过 · `batch-f-approved`）** | `e452098`, `c5d834d` | 已通过 (`PASS`) |

### 2.2 每批次稳定版本 Git Tag 与 GitHub 私有仓库备份台账（Version Protection & GitHub Backup Ledger）

- **本地仓库路径**：`/home/csy/projects/personal_website`
- **GitHub 私有仓库（`origin`）**：`https://github.com/csycsycsy18/between-frames`（分支：`master` → `origin/master`）
- **本地与线上版本 `batch-e-1a18c05` 对应关系**：
  - 线上当前运行目录：`/var/www/between-frames/releases/batch-e-1a18c05`（`current` 软链接指向该目录）
  - 线上 `/.release-meta.json` 记录的业务代码提交：`codeCommitSha = 1a18c05725f93c92446b4d2b1d33e488099fec50` (`1a18c05`)，构建时文档 `HEAD` 提交：`headCommitSha = 8c8a725c6fd277ae4cf5e1bdabe2f8decba18112` (`8c8a725`，`1a18c05` 与 `8c8a725` 的 `src/`、`public/`、`index.html`、`vite.config.ts` 代码树 100% 一致）
  - 线上完整保留的历史版本目录：`batch-d-05b8b4e`、`hotfix-1d18475`、`batch-e-1a18c05`（随时可通过 `./scripts/rollback-azure.sh <release-id>` 秒级原子回滚）

| 批次 | 最终验收 Commit SHA | 稳定版本 Git Tag | GitHub 同步状态 (`origin`) | 用户批准情况 | 可恢复版本信息（非破坏性回滚命令） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **基线 (Baseline)** | `37cd7b8` | — | ✅ 已同步至 `origin/master` | ✅ 已确认 | `git switch -c rollback/baseline 37cd7b8` |
| **交付 A (Batch A)** | `3b0bc30` | `batch-a-approved` *(✅ 指向 `3b0bc30`)* | ✅ Commit 与 Tag 均已推送至 `origin` | ✅ 用户已验收通过 | `git switch -c rollback/batch-a batch-a-approved` |
| **交付 B (Batch B)** | `c579364` | `batch-b-approved` *(✅ 指向 `c579364`)* | ✅ Commit 与 Tag 均已推送至 `origin` | ✅ 用户已验收通过 | `git switch -c rollback/batch-b batch-b-approved` |
| **交付 C (Batch C)** | `0271745` | `batch-c-approved` *(✅ 指向 `0271745`)* | ✅ Commit 与 Tag 均已推送至 `origin` | ✅ 用户已验收通过 | `git switch -c rollback/batch-c batch-c-approved` |
| **交付 D (Batch D)** | `05b8b4e` *(代码 `7efd2a1`)* | `batch-d-approved` *(✅ 指向 `05b8b4e`)* | ✅ Commit 与 Tag 均已推送至 `origin` | ✅ 用户已验收通过（`2026-11-02`） | `git switch -c rollback/batch-d batch-d-approved` |
| **交付 D 移动端 Hotfix** | `1d18475` *(代码 `a7bb5f2`)* | 分支保护: `hotfix/mobile-1d18475` | ✅ 包含在 `origin/master` 历史中（线上保留 `releases/hotfix-1d18475`） | ✅ 已部署验证并完整保留 | 本地: `git switch -c rollback/mobile-hotfix hotfix/mobile-1d18475`<br>线上: `./scripts/rollback-azure.sh hotfix-1d18475` |
| **交付 E (Batch E)** | `1a18c05` *(代码终态，对应线上 `batch-e-1a18c05`；文档同步 `8c8a725`)* | `batch-e-approved` *(✅ 指向 `1a18c05`)* | ✅ Commit 与 `batch-e-approved` Tag 均已推送至 `origin` | ✅ **Opus 审查 `PASS` + 用户最终验收通过（`2026-11-09`）** | 本地: `git switch -c rollback/batch-e batch-e-approved`<br>线上: `./scripts/rollback-azure.sh batch-e-1a18c05` |
| **交付 F (Batch F / V1.0 终态)** | `e452098` *(脚本与配置)* + V1.0 最终验收归档提交 | `batch-f-approved` *(✅ 指向 V1.0 最终验收归档提交)* | ✅ Commit 与 `batch-f-approved` Tag 均已推送至 `origin` | ✅ **Opus 审查 `PASS` + 用户最终验收通过（`2026-11-09`）** | 本地: `git switch -c rollback/batch-f batch-f-approved` |

---

## 3. 已完成任务清单（Completed Tasks — V1.0 全量闭环）

### 3.1 – 3.5 交付 A 至交付 D（全部已完成并归档）
- [x] **交付 A (`batch-a-approved` → `3b0bc30`)**：设计令牌、字体系统、空间光影背景、珍珠白三层画框（`±4.8°` 倾角）、12 幅占位作品与设计系统样板间。
- [x] **交付 B (`batch-b-approved` → `c579364`)**：`EntranceHero` 晨雾入场仪式与跳过机制、`usePointerParallax` 多层阻尼鼠标视差、`AtriumHall` 中央展厅空间推进与双展翼门户。
- [x] **交付 C (`batch-c-approved` → `0271745`)**：动态作品集合管理、背面元数据契约、`AiArtWing` 12 列非对称沙龙画廊与 `PhotographyWing` 桌面横向 `ScrollTrigger` 长廊 / 移动端原生 `scroll-snap` 触控长廊。
- [x] **交付 D (`batch-d-approved` → `05b8b4e` + 移动端 Hotfix `a7bb5f2`/`1d18475`)**：双面画框对称 3D 翻转、专属 `.frameTopRail` 上沿操作栏零遮挡、`ArtworkViewer` 全屏检视器（GSAP `Flip` + `1×–3×` 缩放/平移/双指捏合）、`AboutSpace` 策展人空间、`GalleryFooter` 及上线后 Android 真机 3 项 Hotfix。

### 3.6 交付 E：全站响应式校准、移动端可选陀螺仪空间视差、数据驱动性能优化与文档收口（`batch-e-approved` → `1a18c05` / `8c8a725`）
- [x] **`E0` 前置版本核对、Hotfix 保护与 `Expand` 矢量 SVG 替换（[`ArtworkFrame.tsx`](file:///home/csy/projects/personal_website/src/components/frame/ArtworkFrame.tsx)）**：保留 `hotfix/mobile-1d18475` 与全部历史 Tag，将正反面 `Expand` 图标替换为内联矢量 `<FrameExpandSvgIcon />`（翻转前后 `0px` 偏差）。
- [x] **`E1` 全站 7 视口响应式与安全区精调**：适配 `360×800` ~ `1440×900` 全部 7 视口（`overflowPx = 0`，对称偏差 `0px`），增加 `viewport-fit=cover`、`env(safe-area-inset-*)` 与响应式 `--header-height`。
- [x] **`E2` 移动端可选陀螺仪空间视差（[`src/hooks/useGyroscopeParallax.ts`](file:///home/csy/projects/personal_website/src/hooks/useGyroscopeParallax.ts)）**：默认关闭（`Tilt: Off`）、点击显式请求权限（iOS `requestPermission()`）、`1400ms` 传感器检测、初始参考姿态校准与横竖屏重映射、`±1.1°` 死区、`0.22` 低通滤波、`±4.2deg` 最大倾角钳制、共享 `IntersectionObserver` 及翻转/弹窗/减弱动态自动暂停归零。
- [x] **`E3` 数据驱动性能优化（[`vite.config.ts`](file:///home/csy/projects/personal_website/vite.config.ts)、[`src/App.tsx`](file:///home/csy/projects/personal_website/src/App.tsx)）**：`DesignSystemShowcase` `React.lazy` 按需加载 + `react-vendor` / `gsap-vendor` 拆包（业务主包缩减 77% 至 `36.77 kB` gzip）、非阻塞字体加载（`LCP = 528ms`）、ScrollSpy `rAF` 节流与 `CLS = 0.0000`。
- [x] **`E4` 无障碍回归测试与 `README.md` 重写**。

### 3.7 交付 F：Azure Nginx 原子发布/回滚工具链、分级缓存配置优化与线上正式验收（`batch-f-approved` → `e452098` + 验收归档提交）
- [x] **`F0` 只读部署环境调查**：核实 `csyfreemachine` (`20.78.103.30`) 内存、磁盘、`sing-box` (`:8443`)、Nginx (`:80/:443`)、Let's Encrypt 证书与 `/var/www/between-frames/releases/` 结构。
- [x] **`F1` 本地一键构建上传与远程 `flock` + `mv -Tf` 原子切换/回滚脚本（[`scripts/deploy-azure.sh`](file:///home/csy/projects/personal_website/scripts/deploy-azure.sh)、[`scripts/rollback-azure.sh`](file:///home/csy/projects/personal_website/scripts/rollback-azure.sh)、[`scripts/nginx-between-frames.conf`](file:///home/csy/projects/personal_website/scripts/nginx-between-frames.conf)）**。
- [x] **`F2` Nginx 配置备份（`/etc/nginx/backups/between-frames.20261107-092141.bak`）、无重复 `Cache-Control` 三级缓存策略部署与 `certbot renew --dry-run` 自动续期验证**。
- [x] **`F3` 发布 `batch-e-1a18c05` 至 `https://csyverse.dev` 并完成 `hotfix-1d18475` ⇄ `batch-e-1a18c05` 真实原子回滚演练**。
- [x] **`F4` 文档校准、用户最终验收确认、创建 `batch-e-approved` / `batch-f-approved` 标签并同步至 GitHub 私有仓库**。

---

## 4. V1.0 最终验收与线上发布状态摘要

- **线上正式访问地址**：[`https://csyverse.dev`](https://csyverse.dev) / [`https://www.csyverse.dev`](https://www.csyverse.dev)
- **线上当前生效版本 (`readlink -f /var/www/between-frames/current`)**：
  `/var/www/between-frames/releases/batch-e-1a18c05`（对应 Git 代码提交 `1a18c05` / 文档同步 `8c8a725`）
- **线上完整保留的可回滚版本目录 (`/var/www/between-frames/releases/`)**：
  1. `batch-e-1a18c05`（当前生效的 V1.0 正式验收版本）
  2. `hotfix-1d18475`（Batch D 移动端 Hotfix 稳定版）
  3. `batch-d-05b8b4e`（Batch D 初始验收稳定版）
- **服务器隔离与安全状态**：`sing-box` 独立运行于 TCP `8443`（`MainPID=1057401` 全程零中断），Nginx 运行于 TCP `80/443`，配置备份保存在 `/etc/nginx/backups/`。

---

## 5. 后续待办事项与演进积压列表（Post-V1.0 Backlog）

> **说明**：V1.0（Batch A – Batch F）已正式验收完成。以下事项作为后续专项迭代待办保留，**在未收到用户明确启动指令前，不自动开启新批次开发**：

1. **`PhotographyWing` 横向长廊的 Pin 抖动修复（保留方案 A）**：
   - 针对桌面端摄影长廊在进入/离开 `ScrollTrigger` Pin 区域时的微抖动问题，保留经评估的 **方案 A** 作为后续专项优化项。
2. **真实作品导入（Real Artwork Import）**：
   - 将当前 `src/data/artworks.ts` 与 `public/artworks/placeholders/` 下的 12 幅晨雾测试占位图（`isPlaceholder: true`）逐步替换为真实的 NovelAI 插画与个人光学摄影作品及真实背面创作档案。
3. **本地作品管理工具（Local Artwork Management Tool）**：
   - 开发运行于本地 WSL2 的作品管理辅助工具（自动化完成原图缩放/WebP 转换、宽高比提取、`artworks.ts` 条目与背面元数据增删改排序及一键调用 `scripts/deploy-azure.sh` 发布）。

---

## 6. 最近 Git 提交记录与安全回滚说明（Recent Git Commits & Safe Rollback）

| Commit SHA | 提交时间 | Commit Message | 变更规模 | 阶段角色 |
| :--- | :--- | :--- | :--- | :--- |
| *(本提交)* | `2026-11-09` | `docs(progress): mark Batch E and Batch F as approved and archive V1.0 completion` | `1 file changed` | **V1.0（Batch E & Batch F）最终用户验收归档提交（Tag: `batch-f-approved`）** |
| `c5d834d` | `2026-11-07 17:30:51 +0800` | `docs(progress): record Batch F atomic deployment pipeline, Nginx cache verification, and rollback drill` | `1 file changed, 119 insertions(+), 145 deletions(-)` | **交付 F 进度文档记录** |
| `e452098` | `2026-11-07 17:29:13 +0800` | `ops(batch-f): add atomic Azure deployment/rollback scripts, Nginx cache config, and release verification` | `6 files changed, 664 insertions(+), 80 deletions(-)` | **交付 F 原子发布/回滚脚本、Nginx 缓存配置与部署文档校准** |
| `8c8a725` | `2026-11-07 16:39:23 +0800` | `docs(progress): record Batch E delivery report, performance metrics, and multi-viewport verification` | `1 file changed, 109 insertions(+), 114 deletions(-)` | **交付 E 进度文档记录（线上 `batch-e-1a18c05` 构建时的 `HEAD`）** |
| `1a18c05` | `2026-11-07 16:35:54 +0800` | `feat(batch-e): implement mobile gyroscope parallax, multi-viewport responsive polish, SVG expand icon, and bundle/CLS optimization` | `15 files changed, 1167 insertions(+), 146 deletions(-)` | **交付 E 功能终态提交（Tag: `batch-e-approved`，对应线上 `batch-e-1a18c05`）** |
| `1d18475` | `2026-11-03 12:05:19 +0800` | `docs(progress): record Batch D post-deployment mobile hotfix (P1-1, P1-2, P1-3)` | `1 file changed, 20 insertions(+), 12 deletions(-)` | **交付 D 上线后移动端 Hotfix 进度归档（分支: `hotfix/mobile-1d18475`）** |
| `a7bb5f2` | `2026-11-03 12:04:21 +0800` | `fix(batch-d): resolve mobile blue tap highlight, backface flip lock, and mobile layout alignment` | `11 files changed, 314 insertions(+), 79 deletions(-)` | **交付 D 上线后 Android 真机 3 项移动端独立 Hotfix** |
| `05b8b4e` | `2026-11-02 19:01:47 +0800` | `docs(progress): mark Batch D as approved and archive final acceptance status` | `1 file changed, 28 insertions(+), 23 deletions(-)` | **交付 D 用户最终验收归档提交（Tag: `batch-d-approved`）** |
| `0271745` | `2026-11-02 15:58:39 +0800` | `fix(batch-c): define missing CSS tokens, bind spatialLayout in AiArtWing, and refine PhotographyWing pin/a11y` | `4 files changed, 95 insertions(+), 20 deletions(-)` | **交付 C 审查定点修复（Tag: `batch-c-approved`）** |
| `c579364` | `2026-11-01 21:58:02 +0800` | `fix(batch-b): prevent abort listener leak on rapid navigation and sync progress docs` | `2 files changed, 29 insertions(+), 8 deletions(-)` | **交付 B 审查收口微调（Tag: `batch-b-approved`）** |
| `3b0bc30` | `2026-11-01 21:15:29 +0800` | `style(batch-a): tune ArtworkFrame hover 3D tilt to ±4.8deg per user feedback` | `5 files changed, 36 insertions(+), 36 deletions(-)` | **交付 A 画框 `±4.8°` 倾角微调提交（Tag: `batch-a-approved`）** |

- **线上与本地安全回滚说明**：
  1. **线上秒级原子回滚至任意历史版本（保留 `batch-e-1a18c05`、`hotfix-1d18475`、`batch-d-05b8b4e`）**：
     ```bash
     ./scripts/rollback-azure.sh --list
     ./scripts/rollback-azure.sh hotfix-1d18475
     ```
  2. **本地基于任意阶段稳定标签切出恢复分支（非破坏性）**：
     ```bash
     git switch -c rollback/batch-f batch-f-approved
     git switch -c rollback/batch-e batch-e-approved
     git switch -c rollback/batch-d batch-d-approved
     ```

---

## 7. 下一步计划（Next Steps）

1. **V1.0 正式归档完成，保持门禁锁定（`LOCKED`）**：
   - 不自动开始 Batch G，不修改 Azure 服务器配置，也不执行新的部署。
2. **等待用户后续按需启动专项迭代**：
   - 待用户明确下达指令时，再按优先级推进 **Photography 横向长廊 Pin 抖动修复（保留方案 A）**、**真实作品导入** 或 **本地作品管理工具**。
