"""实时语音识别接口：把浏览器录到的音频片转成文字。

为什么要有这个接口：浏览器自带的 Web Speech（webkitSpeechRecognition）
在国内基本不可用——Chrome 的识别要连 Google，华为 / iPhone 上要么没结果、
要么连 onend 都不触发。所以改由服务端做识别，前端只需要录音和切片。

协议：
    POST /api/asr                      一次一片，返回「累计文本」
    DELETE /api/asr/session/<id>       结束会话
前端每 2-3 秒发一片，就能做出「边说边出字」的效果。
"""

from flask import Blueprint, request

import ai
import asr_session
import config
import media_util
import ratelimit
from responses import ApiError, json_body, respond

bp = Blueprint("asr", __name__, url_prefix="/api")


def _client_ip():
    forwarded = request.headers.get("X-Forwarded-For", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.remote_addr or "unknown"


@bp.post("/asr")
def transcribe():
    """识别一段音频；带 session_id 时返回该会话的累计文本。"""
    if not config.Config.AI_ENABLED:
        raise ApiError(1017, "语音识别服务未配置")

    data = json_body()
    audio = data.get("audio")
    audio_format = media_util.normalize_audio_format(data.get("format"))
    session_id = data.get("session_id")
    is_final = bool(data.get("final"))

    if session_id is not None and (not isinstance(session_id, str) or len(session_id) > 40):
        raise ApiError(1001, "session_id 格式不正确")

    ok, retry = ratelimit.hit("asr:" + _client_ip(), config.Config.ASR_PER_IP_PER_MIN)
    if not ok:
        raise ApiError(1016, "识别太频繁，请 {} 秒后再试".format(retry))

    # 收尾：不再识别，直接把整段文本交回去
    if is_final:
        text = asr_session.get_text(session_id) if session_id else ""
        if session_id:
            asr_session.drop(session_id)
        return respond(0, "识别结束", text=text, chunk_text="", final=True,
                       session_id=session_id)

    payload = media_util.decode_audio(audio, config.Config.ASR_MAX_BYTES)
    if not session_id:
        session_id = asr_session.new_id()

    try:
        result = ai.asr(payload, audio_format=audio_format)
    except ai.AudioFormatError as error:
        raise ApiError(1001, str(error))
    except ai.AiError as error:
        raise ApiError(1099, "语音识别失败，请再说一次", detail=str(error)[:200])

    chunk_text = result.get("text") or ""
    total = asr_session.append_text(
        session_id,
        chunk_text,
        config.Config.ASR_SESSION_TTL,
        config.Config.ASR_SESSION_MAX_CHARS,
    )

    return respond(
        0,
        "识别成功" if chunk_text else "这一段没有听清，请靠近一点再说",
        text=total,
        chunk_text=chunk_text,
        final=False,
        session_id=session_id,
        language=result.get("language"),
        duration=result.get("duration"),
    )


@bp.delete("/asr/session/<session_id>")
def close_session(session_id):
    """主动结束一个识别会话（前端点「停止」时调用）。"""
    existed = asr_session.drop(session_id)
    return respond(0, "会话已结束" if existed else "会话不存在", closed=existed)
