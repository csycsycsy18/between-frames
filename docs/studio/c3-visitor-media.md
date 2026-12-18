# Studio C3 访客画框验收

在 Studio 工作树的 WSL 终端，使用项目锁定的 Node 24 和依赖生成合成候选。

```bash
PATH="/home/csy/.nvm/versions/node/v24.22.2/bin:$PATH" node tools/studio/tests/fixtures/c3-media-candidate.ts
```

命令成功时退出 `0`，并打印 `C3 verified synthetic output:` 与临时 `dist` 路径。候选使用 C1 的原图处理、C2 的素材关联和现有公开快照校验。成功后，临时目录保留 `dist` 和供核对的 `candidate.json`，合成原图与临时源文件会清理。

## 手工查看

在 WSL 用命令打印的 `dist` 路径启动环回服务，再打开 `http://127.0.0.1:4319`。

```bash
python3 -m http.server 4319 --bind 127.0.0.1 --directory "<命令打印的 dist 路径>"
```

- 首页应显示 Sage Arch。检查画框图片的替代文字，预期为 `Sage portrait cropped around an arch`。用 Enter 翻面，查看档案后按 Esc 返回。
- 用 Expand 打开查看器，应加载大图。点击下一件切到 Copper Panel，其替代文字来自素材默认值。用左方向键回到 Sage Arch，Esc 关闭后焦点回到展开按钮。
- 在 AI Art 检查 Miniature Study，小图的 `srcSet` 只有一个宽度候选。通过站内导航打开 Photography，Blue Photograph 应加载已脱敏的 WebP。
- 查看结束后按 Ctrl+C 关闭本地静态服务。

这批用合成数据验证派生图和访客交互。正式的候选导出、发布前检查和应用流程属于 Studio-D。
