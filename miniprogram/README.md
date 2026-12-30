# 银龄无诈 · 微信小程序（原生版）

全部是原生 WXML / WXSS / JS 页面，没有用 `<web-view>` 套网页。

## 页面

- `pages/index` 首页：帮我看看消息、马上求助、今天学一招、底部三栏
- `pages/input` 辨别信息：文字粘贴、拍照/截图（叫 /api/analyze/image）、语音（/api/asr）
- `pages/result` 识别结果：高 / 中 / 低三档样式，依据、建议、读给我听、电话与分享
- `pages/help` 求助：110 / 96110 拨号、已转钱三步
- `pages/learn` 学一招：六节课、反诈小测验、真实诈骗案例讲解
- `pages/lesson` 单课：视频、步骤、分机型步骤、千万别做、记住一句话、读给我听
- `pages/quiz` 反诈小测验：8 题、解析、成绩、最好成绩
- `pages/cases` 真实诈骗案例讲解：6 个来源可查的案例 + 原文链接（点击复制）
- `pages/settings` 字号 / 声音

数据在 `data/lessons.js`、`data/quiz.js`、`data/cases.js`，语音在 `utils/speak.js`（调 `/api/tts` 并播放）。

## 后台需要配置的域名

开发管理 → 开发设置：
- request 合法域名：`https://wbp.overpass.top`
- downloadFile 合法域名：`https://wbp.overpass.top`（视频/音频会用到）

## 配置与上传

- 本地 `project.config.json` 的 AppID 从 `.secret` 读入，**已 gitignore**（仓库里只有 AppID 为空的 `project.config.example.json`）
- 上传：`node scripts/miniprogram-upload.mjs`（私钥 `docs/privatewx.key`，也没进仓库）
