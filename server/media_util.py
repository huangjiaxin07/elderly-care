"""请求体里 base64 媒体（音频 / 图片）的通用解码与校验。

放在单独模块里，是因为「语音识别」「语音反诈分析」「图片反诈分析」三个接口
都要做同一套事情：去掉 data URI 前缀、补 padding、限制大小、给出统一错误。
"""

import base64
import binascii

from responses import ApiError

ALLOWED_AUDIO_FORMATS = {"webm", "ogg", "wav", "mp3", "m4a", "mp4"}


def decode_base64(raw, field_name):
    """把 base64 文本解成字节；格式不对直接抛 1001。"""
    if not isinstance(raw, str) or not raw:
        raise ApiError(1001, "{} 需要是 base64 字符串".format(field_name))
    if raw.startswith("data:"):
        raw = raw.split(",", 1)[-1]
    raw = "".join(raw.split())
    padding = (-len(raw)) % 4
    if padding:
        raw += "=" * padding
    try:
        data = base64.b64decode(raw, validate=True)
    except (binascii.Error, ValueError):
        raise ApiError(1001, "{} 不是合法的 base64".format(field_name))
    if not data:
        raise ApiError(1001, "{} 内容为空".format(field_name))
    return data


def decode_audio(raw, max_bytes):
    """音频：额外限制解码后的大小，并给出可读的报错。"""
    data = decode_base64(raw, "audio")
    if len(data) > max_bytes:
        raise ApiError(1001, "这段音频太大了，请控制在 {} MB 以内".format(
            max_bytes // (1024 * 1024)))
    return data


def normalize_audio_format(value):
    fmt = str(value or "webm").lower().lstrip(".")
    if fmt not in ALLOWED_AUDIO_FORMATS:
        raise ApiError(1001, "format 只支持 " + "、".join(sorted(ALLOWED_AUDIO_FORMATS)))
    return fmt


def decode_image(raw, max_chars):
    """图片：保持 base64 原样往下传，只做长度与字符校验。"""
    if not isinstance(raw, str) or not raw:
        raise ApiError(1001, "image 需要是 base64 字符串")
    if raw.startswith("data:"):
        body = raw.split(",", 1)[-1]
    else:
        body = raw
    if len(body) > max_chars:
        raise ApiError(1001, "图片过大，请压缩到 2MB 以内")
    try:
        data = base64.b64decode("".join(body.split()), validate=True)
    except (binascii.Error, ValueError):
        raise ApiError(1001, "image 不是合法的 base64")
    if not data:
        raise ApiError(1001, "image 内容为空")
    return body
