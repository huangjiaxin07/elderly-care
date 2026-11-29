"""AI 反诈分析接口（SSE 流式）。

三个入口，共用同一套事件协议：

    POST /api/analyze         文本（原有接口，保持兼容）
    POST /api/analyze/image   图片（新增：专用入口，只收 image）
    POST /api/analyze/voice   语音（新增：先识别再分析，多一个 transcript 事件）

事件类型：start / transcript / context / hint / result / fallback / done
详见 server/FRONTEND-API-NEW.md。
"""

import json

from flask import Blueprint, Response, g, request, stream_with_context

import ai
import analyzer
import config
import media_util
import ratelimit
from responses import ApiError, json_body

bp = Blueprint("analyze", __name__, url_prefix="/api")

# 图片 base64 上限：2MB 原图约 2.7MB base64，留一点余量
MAX_IMAGE_CHARS = int(2.7 * 1024 * 1024)


def _sse(event):
    return "data: " + json.dumps(event, ensure_ascii=False) + "\n\n"


def _client_ip():
    forwarded = request.headers.get("X-Forwarded-For", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.remote_addr or "unknown"


def _check_enabled():
    if not config.Config.AI_ENABLED:
        raise ApiError(1017, "AI 分析服务未配置，请使用本地规则判断")


def _check_limit():
    ok, retry = ratelimit.hit(
        "analyze:" + _client_ip(), config.Config.ANALYZE_PER_IP_PER_MIN)
    if not ok:
        raise ApiError(1016, "请求太频繁，请 {} 秒后再试".format(retry))


def _validate_text(text):
    if not isinstance(text, str):
        raise ApiError(1001, "text 需要是字符串")
    text = text.strip()
    if len(text) < 6:
        raise ApiError(1001, "请至少输入 6 个字，这样判断会更准确")
    if len(text) > config.Config.ANALYZE_MAX_TEXT:
        raise ApiError(1001, "内容过长，请控制在 {} 字以内".format(
            config.Config.ANALYZE_MAX_TEXT))
    return text


def _stream(events):
    """把事件迭代器包成 SSE 响应；任何异常都收敛成 fallback，不掉连接。"""

    @stream_with_context
    def generate():
        try:
            for event in events:
                yield _sse(event)
        except GeneratorExit:
            # 前端断开，正常结束
            raise
        except Exception as error:  # 兜底，保证连接不会挂死
            yield _sse({"type": "fallback", "reason": "internal",
                        "detail": str(error)[:200]})
            yield _sse({"type": "done", "elapsed_ms": 0})

    response = Response(generate(), mimetype="text/event-stream")
    response.headers["Cache-Control"] = "no-cache"
    response.headers["X-Accel-Buffering"] = "no"   # 关键：告诉 nginx 别缓存
    response.headers["Connection"] = "keep-alive"
    return response


@bp.post("/analyze")
def analyze():
    """文本分析（也兼容直接传 image，老前端不受影响）。"""
    _check_enabled()

    data = json_body()
    text = data.get("text")
    image = data.get("image")

    if text is not None and image is not None:
        raise ApiError(1001, "text 与 image 只能提供一个")
    if text is None and image is None:
        raise ApiError(1001, "请提供 text 或 image")

    if text is not None:
        text = _validate_text(text)
        _check_limit()
        events = analyzer.analyze_text(text, g.trace_id)
    else:
        image = media_util.decode_image(image, MAX_IMAGE_CHARS)
        _check_limit()
        events = analyzer.analyze_image(image, g.trace_id)

    return _stream(events)


@bp.post("/analyze/image")
def analyze_image():
    """图片识别：短信 / 聊天截图 → 结论。SSE 与文本分析同一套事件。"""
    _check_enabled()

    data = json_body()
    image = media_util.decode_image(data.get("image"), MAX_IMAGE_CHARS)
    _check_limit()

    return _stream(analyzer.analyze_image(image, g.trace_id))


@bp.post("/analyze/voice")
def analyze_voice():
    """语音识别 + 反诈分析：先出一帧 transcript，再按文本分析的流程走。"""
    _check_enabled()

    data = json_body()
    audio_format = media_util.normalize_audio_format(data.get("format"))
    payload = media_util.decode_audio(data.get("audio"), config.Config.ASR_MAX_BYTES)
    _check_limit()

    trace = g.trace_id

    def events():
        timer = ai.Timer()
        yield {"type": "start", "trace_id": trace,
               "model": config.Config.AI_ASR_MODEL, "input": "voice",
               "elapsed_ms": timer.ms()}
        try:
            result = ai.asr(payload, audio_format=audio_format)
        except ai.AudioFormatError as error:
            yield {"type": "fallback", "reason": "audio_format",
                   "detail": str(error)[:200], "elapsed_ms": timer.ms()}
            yield {"type": "done", "elapsed_ms": timer.ms()}
            return
        except ai.AiError as error:
            yield {"type": "fallback", "reason": "asr_error",
                   "detail": str(error)[:200], "elapsed_ms": timer.ms()}
            yield {"type": "done", "elapsed_ms": timer.ms()}
            return

        text = (result.get("text") or "").strip()
        if len(text) < 6:
            yield {"type": "fallback", "reason": "asr_empty",
                   "detail": "没有听清，请靠近手机再说一遍",
                   "elapsed_ms": timer.ms()}
            yield {"type": "done", "elapsed_ms": timer.ms()}
            return

        text = text[:config.Config.ANALYZE_MAX_TEXT]
        yield {"type": "transcript", "text": text,
               "language": result.get("language"),
               "duration": result.get("duration"),
               "asr_elapsed_ms": timer.ms()}

        for event in analyzer.analyze_text(text, trace):
            if event.get("type") == "start":
                continue  # 已经发过 start，不再重复
            yield event

    return _stream(events())
