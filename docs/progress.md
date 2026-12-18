# Between Frames — 项目进度与多 Agent 交接主控台 (`docs/progress.md`)

Codex 维护期间以本页恢复当前任务，以 [AGENTS.md](../AGENTS.md) 和[项目维护与验收](maintenance.md)核对约束与验收。V1.0 的 Gemini 开发与 Claude Opus 审查证据保留在下方历史台账。

## 2026-12-18 · P6 发布准备，等待私有 Sites v4 复验

候选工作树 /home/csy/bf-p2-20261214/candidate，分支 codex/release-azure-p2。P4 已验收 v3，归集 47d22f0。公开快照 SHA256 8ac8e55fa238ae36e50dde023ab1752a7b78a86492d11cd238998f2c5da1708d。ISSUE-2 c0c2085，ISSUE-3 505316b，ISSUE-4 及 9443 保护 e6c7e7d，V1 测试样本 314885b。
WSL 四项检查退出 0。首次 Studio 114/118，修复旧版数据依赖和中间测试语法错误后 118/118。Windows Chromium 4 组访客、3 组异步加载检查通过。独立 Nginx HTTP 路由与模拟锁测试通过。证据在工作树上级 p6/last-results、p6/sim.py、p6/nginx-test.py。
[私有 v4](https://between-frames-preview.blitheloon512.chatgpt.site) 对应 Sites 源码 12f0619dc406ce86266331779c808237afcbdc3a，归档 40 文件一致。生产未切换。P5 Azure 回滚基线 batch-e-1a18c05，发布时重新核实 current、9443 与 PID、证书和 Nginx 配置备份。待用户批准 GitHub 同步与正式发布。

## 2026-11-27 独立封面累计候选已应用

经用户明确批准，独立封面、“示例作品”提示和关闭回 A 已应用到本地访客站主工作区 `/home/csy/projects/personal_website`。独立封面之外有 5 幅 AI 插画和 6 张摄影。9 个应用文件与批准版本一致，22 个主构建产物全部匹配。类型、Lint、构建、生产依赖审计四项通过；桌面与手机仿真两组浏览器检查通过、0 失败、0 跳过。两组均测得关闭返回 A 时滚动位置差为 0。真实内容导入、Studio 编辑与发布端到端尚未验证。此次应用未提交、未发布。

需要 Studio 配合的独立封面现已进入[正式交接](handover/visitor-studio/independent-cover/visitor.md)，下方撤回记录为应用前的历史状态。本机变更前源码、dist 和累计补丁备份于 `/tmp/bf-cover-applied-9olw1u_k`。

## 2026-11-27 访客端与 Studio 交接规则更正

用户明确批准且改动已实际应用到访客站主工作区后，访客端才对需要 Studio 配合的改动发起[正式交接](handover/visitor-studio/README.md)。独立首页封面仍为访客端预览，先前的“Studio 待接手”登记已撤回。

## 2026-11-26 四项展示效果已获确认并应用

用户确认以原版访客站 `044cf1f` 为基线，将四项预览效果应用至主工作区：方向性画框边缘光、随翻转角度收窄的墙面投影、全屏展示图与高清图的解码接续、AI Art 雾蓝天光和 Photography 浅金反光。首页文案精简仍为独立提案。Studio 字段与工作树未改动。

已批准补丁的 SHA-256 为 `054245042b14ea88d9a532f9e156f0491209265083c3c70b34935868a289031d`。主工作区 7 个源码文件、重新构建的 22 个产物均与预览逐字节一致。WSL2 类型、Lint、生产构建、生产依赖审计 4 项通过，退出码均为 0。Windows Chrome 对本地主构建验证桌面 Active、手机仿真 Reduced，以及合成延迟、失败和乱序解码 3 组通过。实际高分辨率摄影与真机手感未验证。本次为本地未提交应用，未发布 Azure。变更前文件、构建副本与补丁保存在本机 `/tmp/bf-approved-finishes-xdsa3hmk`。

## 2026-11-26 已按用户要求恢复原版访客站

主工作区的访客站恢复至 `044cf1f`，其前端代码与已验收标签 `batch-e-approved` 一致。入口使用原版代表作画框、揭幕与进入中庭的按钮。下方从“门槛镜头与中庭展墙”到“访客页面文案精简”的记录是已撤回的本地试验，本轮到此结束。Studio 的兼容约定和原有工作树另行保留。

## 2026-11-26 门槛镜头与中庭展墙

左侧入口的标记和排版保持此前版本。右侧相机先对准同一中庭远墙的高窗，再沿分段速度曲线前行，在门槛附近稍缓。门框、两侧展作与后墙按进深响应，反向滚动沿原路线返回。两翼真实作品仍可全屏查看和导航。访客端使用原创布局与已有数据，未新增工具依赖或 Studio 字段。

本机独立运行 Seijaku `e0cb3b5` 与 Codrops Exhibition `e10dca0` 作为参考。Exhibition 从展室 0 切到 1，核验后墙、侧墙、地板变换。Seijaku 默认画质下无头渲染过慢；低负载模式通过原作自带定位到门前后发送原生滚轮，相机时间从 4.60 前进至 4.84，位置和朝向均改变。另独立运行原版 Film.sample 于七个时间点。参考源码、模型、照片均未导入本项目。

主工作树本地基线为 `044cf1f` 加既有未提交成果。WSL2 最终隔离版类型、Lint、构建、生产依赖审计通过。Windows Chrome 六组浏览器测试通过：1440×900 Active/Reduced、1024×768 Active、390×844 Active/Reduced、360×800 Active。覆盖同一中庭节点、门槛位置连续、倒退和焦点恢复、两翼画框/操作栏互不遮挡。手机为仿真。交付录屏为本机 1440×900 原生滚轮，连续 9.72 秒，文件名 `walk-into-the-atrium.webm`。生产部署、Studio 实际整合与真机手感未验证。

## 2026-11-26 门洞直视真实中庭

首页左栏沿用上一版。每扇门以独立四分之一圆弧和门轴绘制，扇窗、嵌板和拉手随门扇旋转。入口墙面增加雾蓝、浅金反光与细弧线。滚动时同一个中庭内容节点通过门洞裁切展示，随视点向前恢复原始布局和交互。Reduced 模式使用静态门及直接导航。

主工作树基线 `master@044cf1f` 加此前未提交改动。WSL2 隔离副本通过类型、Lint、生产构建及依赖审计。Windows Chrome 验证 1440×900 Active/Reduced、1024×768 Active、390×844 Active/Reduced，5 组通过。检查门叶自身的曲线轮廓、真实标题在开口内的位置、进出时中庭及标题节点身份、全程内容不透明度、门槛附近的对齐、倒退、键盘导航和中庭全屏检视。验证过程中修正了缺少测量标记、相机缩放与裁切失配以及横向对齐偏差。手机为仿真，Studio 实际整合、生产发布与真机手感本轮未验证。

## 2026-11-26 从入口穿门进入中庭

用户指定恢复初版左栏。主工作树使用原版标题、双语导语、三处入口和馆藏统计，右侧用独立于馆藏的双扇门替代作品画框。滚动开门及视点推进由真实中庭的位置驱动，可随时反向。门后的目的地是同页 `#atrium`；原入口选页移至中庭，保留全屏检视和键盘操作。Studio 工作树、公开格式和私人内容未更改。

基线为本地 `master@044cf1f` 加此前未提交修改。WSL2 类型、Lint、构建与生产依赖审计均已通过。验证期间 Lint 有一次进程退出 139，同一源码重试退出 0，原因未确证。修正了中宽屏退场位置和改变窗口宽度后倒滚时入口透明的问题。最终本地构建在 Windows Chrome 通过 5 组浏览器检查：1440×900 Active/Reduced、1024×768 Active、390×844 Active/Reduced。覆盖初版入口文案、门内零图片、实际滚轮开门/进入/倒退、窄屏触摸仿真、窗口改变后回到首页、键盘进入及中庭选页全屏。未在真机、Studio 整合版或生产站测试。

## 2026-11-26 首屏拱框与运动视差

访客站主工作树在前一版展墙上收窄拱框，增加内壁和薄边。桌面指针在拱框内移动时，内壁反向平移，拱沿轻移，前景画框移动幅度最大。移出回中。选页与侧光继续独立联动。窄屏按展签内容撑高，减弱动效模式保持静态。

本地基线为 `master@044cf1f` 加先前未提交的访客改动。WSL2 隔离副本类型、Lint、构建及生产依赖审计通过。Windows Chrome 在 1440、1024、768、390、360px 宽度的 7 组视口与动效组合通过。1440×900 视口拱框约 456×661px，390×844 视口约 322×555px。桌面实测位移、移出复位、手动及系统 Reduced、作品展签边界、翻面和全屏；手机为视口仿真。本轮未改 Studio，未发布生产站点。

## 2026-11-26 首屏展墙与馆藏选阅

按用户对上一版留白的反馈调整。主工作树在精简版基础上补入短导语、侧光展墙和可拖动的馆藏选页。选页从两翼公开作品各取前三幅，按原有翼内顺序交错呈现，点击或键盘选择接入既有全屏检视器。摄影长廊恢复作品已有的拍摄故事。展示层沿用公开数据，无新增 Studio 字段。旧版记录见下节。

本轮本地基线为 `master@044cf1f` 加已有未提交的访客和文档修改。WSL2 临时构建经类型检查、Lint、构建和生产依赖审计。Windows Chrome 在 1440×900 与 390×844 视口分别验证 Active / Reduced，4 组通过。验收覆盖鼠标或仿真触摸拖动、点击和键盘展开、Esc 关闭与焦点返回、入中庭与宽度检查。侧光初次验证未出现位移，改为在两侧 DOM 挂载后绑定，复验桌面 Active 位移及 Reduced 静止通过。浏览器测试使用现有占位素材；手机真机、Studio 联调、生产发布未执行。

## 2026-11-26 访客页面文案精简

主工作树以主标题和短副标题组织首屏与展翼标题，首页保留一个入场按钮，收起重复目录、转场说明与作品正面参数。作品档案、筛选、全屏及导航保留。基线为本地 `master` 的 `044cf1f` 加本轮访客组件改动。Studio 独立工作树和内容数据未改动。整合时保留其公开快照入口、可编辑文案绑定和展区可见性条件。

隔离候选验证：WSL2 类型检查、Lint、Vite 构建、生产依赖审计 4 项通过。Windows Chrome 以 1440×900 和 390×844 视口分别检查 Active 与 Reduced 模式，4 组均通过标题层级、全屏打开/关闭、入场和页面宽度检查。Active 初次验证在揭幕期间读取文字，改为等待实际可见后复验通过。手机为视口仿真。候选存于本地，线上发布与 Studio 集成未执行。

## 2026-11-26 访客站与 Studio 兼容

主工作树已补充[兼容约定](maintenance.md#studio-兼容约定)。Studio 的接入代码在独立工作树 `codex/between-frames-studio`，基线 `044cf1f` 加未提交改动。其 `App.tsx`、摄影长廊和检视器均有改动，后续前端专项先比对这些文件。使用 WSL2 现有 Node 在该工作树运行手册中的两份测试，9 项通过、0 失败、0 跳过，退出码 0。覆盖公开快照投影、媒体引用校验、旧读取入口与访客选集。在浏览器中编辑、预览及发布的完整流程本轮未运行。

## 2026-11-19 项目准备与接续状态

| 项目 | 状态与证据 |
| --- | --- |
| 主线基线 | 本地 `master` 和远端跟踪引用 `origin/master` 均为 `044cf1f9cca5f6fa60d47e7e3aa355f640cf04b2`。六个验收标签在本地存在，`batch-f-approved` 指向 `bb44c84`。与 `batch-e-approved` 对比，`src/`、`public/`、入口、Vite 配置和依赖锁文件无差异。 |
| ISSUE-1 | 独立工作树的 `codex/issue-1-photography-pin` 已有修复提交 `43894057a350cd79eec0ce94dd33c053e7a95562`，检查时工作树干净。其相对 `master` 的改动涉及摄影长廊 TSX/CSS 与画框 CSS。该提交未进入本地 `master`，浏览器验收、用户验收和远端状态本轮未核实。接续时先找该修订的验证证据，再补缺失项。 |
| 八项准备 | 已补充[项目维护与验收](maintenance.md)、[任务交接模板](handover/TASK_HANDOFF_TEMPLATE.md)、[架构决策 0001](decisions/0001-source-preview-production.md)和 [CI 工作流](../.github/workflows/ci.yml)。准备文件处于本地工作区。 |
| 本地基线验证 | WSL2、Node `24.22.2`、npm `11.19.1`，在 `044cf1f` 的临时源码副本中使用现有依赖副本。按[维护手册 §7](maintenance.md#7-测试验收与安全)执行 CI 同款检查，4 项 `TEST_PASSED`、0 项失败、0 项跳过。类型检查、Lint、构建、生产依赖审计退出码均为 0。构建生成 `dist/index.html` 与 7 个分包资源，审计报告 0 项漏洞。 |
| 验收边界 | GitHub Actions runner 与其干净安装、ISSUE-1 浏览器 / 真机、Codex Sites 和 Azure 现场状态是 `NOT_VERIFIED`。历史生产与验收结论见下文。 |

后续专项的顺序与验收见[维护手册 §5](maintenance.md#5-任务拆分与依赖)。工作树与聊天在归档前按手册盘点。

---

## 1. V1.0 归档时的阶段与门禁状态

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
