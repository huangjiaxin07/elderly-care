# 银龄无诈 · 微信小程序

## 结构

- `pages/index/index`：小程序首页。复刻新版手机首页：帮我看看消息、马上求助、今天学一招，底部是「辨别信息 / 求助 / 学一招」三栏。
- `pages/webview/webview`：用 `<web-view>` 打开 `https://wbp.overpass.top/` 对应的手机版页面（`#input`、`#help`、`#learn`、`#settings`）。
- `project.config.example.json`：项目配置模板（AppID 留空）。本地复制为 `project.config.json` 后填入 AppID；`project.config.json` 已加入 `.gitignore`，不进仓库。

## 需要在微信公众平台后台确认

**开发管理 → 开发设置 → 业务域名** 里添加：`https://wbp.overpass.top`（并把平台给的校验文件放到该站点根目录 `/`）。
如果不配置业务域名，`<web-view>` 在真机上会打不开（开发者工具里勾选“不校验合法域名”可以调试）。

## 上传

```bash
node scripts/miniprogram-upload.mjs
```

- 读取 `.secret` 中的 `WX_APP_ID`，私钥用 `docs/privatewx.key`（两者都已加入 `.gitignore`，不会进仓库）
- 上传后到「微信公众平台 → 版本管理」设为体验版或提交审核
- 当前已上传版本：`1.0.0`
