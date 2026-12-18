# Studio B1 本地服务与草稿库

从 Between Frames 的 Git 工作树根目录，在 WSL 使用项目的 Node 24 和已有依赖启动服务。

```bash
export PATH="/home/csy/.nvm/versions/node/v24.22.2/bin:$PATH"
npm run studio
```

浏览器打开终端显示的 `http://127.0.0.1:4317`。启动页会显示工作树、分支、私有存储位置与公开候选目标。端口占用时可用 `STUDIO_PORT=4321 npm run studio` 启动。按 Ctrl+C 关闭服务。

草稿默认位于 `${XDG_DATA_HOME:-$HOME/.local/share}/between-frames-studio/workspaces/<workspace-id>/`。每个工作树使用独立目录。草稿保存后产生新修订号，并保留一份先前有效修订。重新启动时会读取上次保存的草稿。公开候选目标仅展示路径，草稿接口的写入范围限于私有目录。

## HTTP 接口

| 请求 | 必需请求头及正文 | 结果 |
| --- | --- | --- |
| `GET /api/session` | `X-Studio-Request: 1` | `200` 及本次运行的会话凭证。凭证随服务重启更新。 |
| `GET /api/draft` | `X-Studio-Request: 1` 和 `X-Studio-Session` | `200` 及 `schemaVersion`、`revision`、`profile`。 |
| `PUT /api/draft` | 上述自定义请求头、`Content-Type: application/json`、精确的本机 `Origin` 以及 `{ expectedRevision, profile }` | `200` 及新草稿。过期修订返回 `409` 及当前修订号。 |

收到 `409` 后，先读取最新草稿，再比较并提交编辑。收到存储错误后，先读取现有草稿和修订号，再决定是否重试。

## 本地验收

在同一工作树和 Node 环境运行 `npm run studio:test`，预期退出码 `0`。B1 用合成 Git 工作树和随机环回端口测试，覆盖保存与重启、版本冲突、请求来源、符号链接、工作树隔离、端口冲突、写入失败和异常退出。

HTTP `503` 表示新修订已可读，但目录同步未能确认其持久性。响应包含新修订号，上一份有效修订仍可读取为备份。
