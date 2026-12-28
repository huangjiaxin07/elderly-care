# 前端对接说明 · 新增接口（图像 / 语音 / 实时语音 / 告诉家人）

> 适用版本：2026-11-27
> 旧接口 `/api/analyze`、`/api/tts` **保持不变**，老代码不用改。
> 本文只讲新增的 4 组接口，以及前端怎么接。

## 0. 一句话结论

| 能力 | 接口 | 形态 |
| --- | --- | --- |
| 截图识别诈骗 | `POST /api/analyze/image` | SSE 流式 |
| 语音识别 + 反诈分析 | `POST /api/analyze/voice` | SSE 流式（多一帧 transcript） |
| 实时语音识别（替代浏览器 Web Speech） | `POST /api/asr` + `DELETE /api/asr/session/<id>` | 普通 JSON，分片累加 |
| 告诉家人 | `POST /api/share` + `GET /api/share/<code>` | 普通 JSON |

## 1. 通用约定（所有接口一致）

**响应外壳**（非流式接口）：

```json
{ "status": 0, "msg": "识别成功", "trace_id": "…", "...业务字段": "" }
```

- `status` 是业务码，0 表示成功；**前端只判断 status，不要看 HTTP 码**；
- 失败时 `msg` 是可以直接展示给用户的中文；
- `trace_id` 用于排查问题，报错时带上它。

**错误码**：

| status | HTTP | 含义 |
| --- | --- | --- |
| 0 | 200 | 成功 |
| 1001 | 400 | 参数不合法（含 base64 格式错、音频过大） |
| 1011 | 404 | 分享不存在 |
| 1012 | 404 | 分享已过期 |
| 1016 | 429 | 限流，`msg` 里有等待秒数 |
| 1017 | 503 | 服务端没配 Key |
| 1099 | 500 | 上游（SiliconFlow）失败 |

**限流**（按 IP，每分钟）：分析类 6 次、语音分片 40 次、分享 10 次。

**SSE 事件**（两个 analyze 接口）：

| type | 说明 |
| --- | --- |
| `start` | 开始，带 `trace_id` / `model` / `input` |
| `transcript` | **仅语音接口**：识别出的文字 |
| `context` | RAG 检索完成，带命中的骗术 id |
| `hint` | 增量一句话结论，逐字追加显示 |
| `result` | 完整结构，`detail` 渲染卡片（含 `actions` 行动清单） |
| `fallback` | 降级（`reason`: `ai_error` / `bad_json` / `asr_error` / `asr_empty` / `audio_format`） |
| `done` | 结束 |

---

## 2. 截图识别：`POST /api/analyze/image`

### 请求

```json
{ "image": "<base64，可带 data:image/jpeg;base64, 前缀>" }
```

限制：base64 长度 ≤ 2.7MB（约 2MB 原图）。建议前端先用 canvas 压到长边 1440px、JPEG 质量 0.8，再转 base64。

### 响应（SSE）

和文本分析完全一样，只是没有流式 hint 增量（视觉模型一次返回整段）：

```
data: {"type":"start","model":"Qwen/Qwen3-VL-8B-Instruct","input":"image"}
data: {"type":"context","rag":[]}
data: {"type":"hint","text":"这条内容很像冒充客服的理赔诈骗。"}
data: {"type":"result","source":"vision","detail":{"hint":"…","level":"high","score":95,"reasons":["…"],"advice":"…","actions":["不要点开链接","不要回复这条消息","不要填写银行卡信息","打 96110 核实"]}}
data: {"type":"done","elapsed_ms":6200}
```

### 前端要点

- 用 `FileReader` 或 `canvas.toDataURL("image/jpeg", 0.8)` 拿 base64，**注意去掉前缀也可以**，后端两种都收；
- 失败一律看 `fallback`，此时回退本地规则引擎或提示用户改粘贴文字；
- 图片只在本次请求里使用，不落盘、不保存。

---

## 3. 语音识别 + 反诈分析：`POST /api/analyze/voice`

### 请求

```json
{ "audio": "<base64>", "format": "webm" }
```

`format` 支持 `webm` / `ogg` / `wav` / `mp3` / `m4a` / `mp4` / `aac` / `amr`；单段解码后 ≤ 8MB。
其中 **m4a / mp4 / aac / amr 会在服务端自动转成 mp3** 再识别（手机录音常见格式，直接送模型会失败）。
音频损坏或格式不支持时返回 `1001`，`msg` 是「音频打不开，可能已经损坏，请重新录一段或换个文件」。

### 响应（SSE）

多一帧 `transcript`，其余与文本分析相同：

```
data: {"type":"start","model":"FunAudioLLM/SenseVoiceSmall","input":"voice"}
data: {"type":"transcript","text":"您的快递丢失，点击链接办理双倍理赔…","language":"Chinese","duration":5.8}
data: {"type":"context","rag":["refund","fake-service"]}
data: {"type":"hint","text":"这条"}
data: {"type":"result","source":"llm","detail":{...}}
data: {"type":"done","elapsed_ms":12800}
```

### 前端要点

- 一次说完再发（适合「按一下说话」的场景）；要边说边出字请用第 4 节的实时接口；
- 收到 `transcript` 先把文字填进输入框，用户能立刻看到「听懂了」；
- `fallback.reason` 为 `asr_error` 表示识别失败、`asr_empty` 表示没听清，两种都要提示「再说一遍」。

---

## 4. 实时语音识别：`POST /api/asr`

> 这个接口就是为了解决「浏览器 Web Speech 在华为 / iPhone 上不能用」的问题。
> 前端只负责录音和切片，识别在服务端做。

### 4.1 一轮对话的完整流程

```
1) 开始录音（MediaRecorder，timeslice = 3000ms）
2) 每 3 秒拿到一个 Blob → 转 base64 → POST /api/asr（带上一次返回的 session_id）
3) 服务端返回该会话的累计文本 text，直接渲染到输入框
4) 用户点停止：先发最后一片，再 POST /api/asr { final: true, session_id }
5) 拿到 final 的 text，接口自动清理会话
```

### 4.2 请求 / 响应

```json
// 请求
{ "audio": "<base64>", "format": "webm", "session_id": "可选，第一次不传" }
```

```json
// 成功
{
  "status": 0,
  "msg": "识别成功",
  "trace_id": "…",
  "text": "到目前为止的完整文本",
  "chunk_text": "这一片识别出的文字",
  "final": false,
  "session_id": "a1b2c3d4e5f6",
  "language": "Chinese",
  "duration": 3.2
}
```

```json
// 收尾
{ "audio": "", "final": true, "session_id": "a1b2c3d4e5f6" }
→ { "status": 0, "text": "完整文本", "final": true, "session_id": "a1b2c3d4e5f6" }
```

```json
// 主动结束（可选，等价于 final）
DELETE /api/asr/session/a1b2c3d4e5f6
→ { "status": 0, "msg": "会话已结束", "closed": true }
```

### 4.3 前端参考实现（原生 JS）

```js
let sessionId = null;
let recorder = null;
let chunks = [];

async function startRealtime() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  recorder = new MediaRecorder(stream, { mimeType: "audio/webm;codecs=opus" });

  recorder.ondataavailable = async (event) => {
    if (!event.data || event.data.size === 0) return;
    const buf = await event.data.arrayBuffer();
    const audio = btoa(String.fromCharCode(...new Uint8Array(buf)));
    const res = await fetch("/api/asr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ audio, format: "webm", session_id: sessionId }),
    }).then((r) => r.json());
    if (res.status === 0) {
      sessionId = res.session_id;
      input.value = res.text;          // 累计文本
    } else {
      toast(res.msg);
    }
  };

  recorder.start(3000);                // 每 3 秒触发一次 ondataavailable
}

async function stopRealtime() {
  recorder.stop();
  const res = await fetch("/api/asr", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ final: true, session_id: sessionId }),
  }).then((r) => r.json());
  input.value = res.text || input.value;
  sessionId = null;
}
```

### 4.4 注意

- 分片时长建议 **2–3 秒**：太短费额度、太长出字慢；
- 每片都会单独调一次 ASR（约 0.5–1.5 秒），所以文字会比说话晚 2–4 秒，属于「准实时」；
- 会话 5 分钟不用自动失效；同一次说话务必带同一个 `session_id`；
- 只有 `gunicorn -w 1` 时才能保证同一会话落在同一进程（现网就是这个配置）；
- 浏览器必须是 **HTTPS + 麦克风授权**，这部分和以前一样。

---

## 5. 告诉家人：`POST /api/share`

### 5.1 请求

```json
{
  "level": "high",
  "score": 95,
  "hint": "这条内容很像冒充快递客服的理赔诈骗。",
  "reasons": ["自称快递客服，以快递丢失为由主动理赔", "要求点击陌生链接填写银行卡信息"],
  "actions": ["不要点开链接", "不要回复这条消息", "不要填写银行卡信息", "打 96110 核实"],
  "advice": "立即停止操作，通过官方 App 核实。",
  "mantra": "凡是要求转账的，先挂断再核实。",
  "preview": "【快递客服】您的快递丢失…",
  "sender_name": "李阿姨"
}
```

只有 `level` 必填（`high`/`medium`/`low`/`none`），其余可空；`preview` 建议传原文前 80 字。

### 5.2 响应

```json
{
  "status": 0,
  "msg": "已生成，可以发给家人了",
  "code": "2a2caec0",
  "url": "https://czb.overpass.top/s/2a2caec0",
  "text": "【银龄无诈】我收到一条可疑消息，想请你帮我看看。\n\n结论：高度可疑（风险 95 分 / 100）…",
  "level": "high",
  "label": "高度可疑",
  "score": 95,
  "created_at": 1795xxxxxx,
  "expires_at": 1795xxxxxx,
  "ttl_seconds": 604800
}
```

`text` 是由服务端拼好的一段家人看得懂的中文，前端**直接复制或分享这一段**即可，不要再自己拼。

### 5.3 读取分享

```
GET /api/share/<code>
```

```json
{ "status": 0, "msg": "获取成功", "share": { "code": "2a2caec0", "text": "…", "detail": {...}, "created_at": 0, "expires_at": 0 } }
```

- 不存在 → `1011`；过期 → `1012`（服务端同时会删掉这条）；
- **`/s/<code>` 页面目前前端还没做**，这个 URL 先占位；页面上线后，用这个 GET 接口取内容渲染即可。

### 5.4 文案样例

```
【银龄无诈】我收到一条可疑消息，想请你帮我看看。

结论：高度可疑（风险 95 分 / 100）
判断：这条内容很像冒充快递客服的理赔诈骗。
可疑点：
1. 自称快递客服，以快递丢失为由主动理赔
2. 要求点击陌生链接填写银行卡信息
建议：立即停止操作，通过官方 App 核实。
先做这几件事：
1. 不要点开链接
2. 不要回复这条消息
3. 不要填写银行卡信息
4. 打 96110 核实
记住：凡是要求转账的，先挂断再核实。

原文摘要：【快递客服】您的快递丢失，点击链接办理双倍理赔

凡是要求转账、点链接、给验证码的，先打电话核实，或拨 96110。
—— 用银龄无诈识别，结果仅供参考，不替代警方判断。
```

---

## 6. 兼容性 & 注意事项

1. **旧接口不受影响**：`/api/analyze` 仍然同时收 `text` 和 `image`，老代码不用动；新代码建议图片走 `/api/analyze/image`，语义更清楚。
2. **RAG 对语音文本同样生效**：语音识别出的文字会走和文本一样的检索 + 判断流程。
3. **不要在前端保存 base64 音频**：内存里转完就丢，避免大对象堆积。
4. **错误处理**：所有接口失败都会给 `msg`，直接显示给用户即可；SSE 中断线时前端按现有逻辑回退本地规则引擎。
5. **隐私**：音频与图片只用于本次识别，不落盘、不入库；只有「告诉家人」会把结论存进 SQLite（7 天，到期自动删）。
6. **限流**：语音分片 40 次/分钟，连续说 5 分钟大概会用掉 100 次，如果演示时间较长，注意别触发 1016。

## 7. 行动清单（actions）

`result.detail.actions` 是新增字段：2–4 条**可以直接照着做**的短句，每条 ≤16 字、不带句号。

```json
"actions": ["不要点开链接", "不要回复这条消息", "不要填写银行卡信息", "打 96110 核实"]
```

规则：

- 高风险 / 中风险一定有一条是「打 96110 核实」（模型漏了服务端会补上）；
- 低风险通常 1–2 条，比如「涉及转账先核实」；
- 模型没给时会用兜底清单，保证不为空；
- 语音播报的结论句也同步改成了「不要回短信，不要回拨，也先别点链接」+ 打 96110，`assets/voice/high|medium|low.mp3` 已重新生成，文件名没变，前端不用改。

**前端建议**：每条 action 渲染成**一个大字按钮**，而不是列表小字。

```
[ 不要点开链接        ]   ← 高度 ≥52px、整行宽、间距 12px
[ 不要回复这条消息    ]
[ 不要填写银行卡信息  ]
[ 打 96110 核实       ]   ← 最后一颗建议用主色
```

点击行为推荐：

| action 包含 | 点击后 |
| --- | --- |
| `96110` / `110` | 直接 `tel:96110` / `tel:110` 拨号 |
| 其他 | 复制这句话，或只做朗读 / 轻反馈 |

## 8. 原文标注（highlights）

`result.detail.highlights` 是新增字段：2–4 条**从待判断内容里逐字摘出**的可疑短语；仅在 `level` 为 `high` / `medium` 时返回，`low` / `none` 一律为 `[]`。

```json
"highlights": ["市公安局民警", "转入安全账户", "这件事要保密", "不要告诉家人"]
```

- 服务端 `analyzer.normalize()` 会校验每个短语必须逐字出现在原文里，否则丢弃，避免模型概括导致标错；
- 旧版后端不返回该字段时，前端 `FraudAdapter.deriveHighlights()` 会从 `reasons` 的引号内容和常见话术词典兜底定位，并在确实无法定位时使用中性提示，不再断言「未发现需要特别标记的语句」而与高风险结论冲突；
- `low` / `none` 档的 `reasons` 是「为什么安全」的安心依据，前端统一渲染绿色对勾，不使用警示三角。

不想做逐条判断也行：**按钮只做视觉强调 + 点击朗读**，不会出错。

## 8. 自测记录（2026-11-27）

| 用例 | 结果 |
| --- | --- |
| 生成分享 + 读取 + 不存在 + 非法 level | 通过 |
| 语音分片识别 / 累加 / 收尾 / 非法 base64 | 通过 |
| 语音分析 SSE（transcript → result） | 通过 |
| 图片分析 SSE（真实 Qwen3-VL 调用，结果五字段齐全） | 通过 |
| 空图片参数校验 | 通过 |

合计 18 条断言全部通过。
