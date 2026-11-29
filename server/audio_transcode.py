"""音频转码：把手机录音常见的 m4a/mp4 转成 mp3。

为什么需要：Qwen3-ASR 对 m4a 直接返回 500，而 iPhone / 安卓相册录音都是 m4a。
服务器上有 ffmpeg，转一道再送识别，成本和延迟都很低（20–40 ms）。

约定：只用标准库 subprocess 调 ffmpeg，不引第三方依赖；
任何失败都抛 TranscodeError，由调用方转成业务错误。
"""

import logging
import os
import subprocess
import tempfile

log = logging.getLogger("transcode")

FFMPEG = os.getenv("FFMPEG_BIN", "ffmpeg")
MAX_AUDIO_BYTES = 20 * 1024 * 1024
DEFAULT_TIMEOUT = 25

# 需要转码的格式（浏览器录的 webm/ogg 不需要）
TRANSCODE_FORMATS = {"m4a", "mp4", "aac", "amr"}


class TranscodeError(Exception):
    """转码失败，调用方要把它变成用户能看懂的错误。"""


def needed(fmt):
    return (fmt or "").lower().lstrip(".") in TRANSCODE_FORMATS


def to_mp3(data, ext="m4a", timeout=DEFAULT_TIMEOUT):
    """把音频转成 16kHz 单声道 mp3，返回字节。"""
    if not data:
        raise TranscodeError("音频内容为空")
    if len(data) > MAX_AUDIO_BYTES:
        raise TranscodeError("音频过大，请控制在 20MB 以内")

    ext = (ext or "m4a").lower().lstrip(".")
    with tempfile.TemporaryDirectory(prefix="asr-") as workdir:
        source = os.path.join(workdir, "in." + ext)
        target = os.path.join(workdir, "out.mp3")
        with open(source, "wb") as handle:
            handle.write(data)

        command = [
            FFMPEG, "-hide_banner", "-loglevel", "error", "-y",
            "-i", source, "-vn", "-ar", "16000", "-ac", "1", "-b:a", "64k", target,
        ]
        try:
            subprocess.run(command, check=True, timeout=timeout,
                           stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        except FileNotFoundError:
            raise TranscodeError("服务器未安装 ffmpeg，暂时无法处理这种格式")
        except subprocess.TimeoutExpired:
            raise TranscodeError("音频转码超时，请换一段短一点的")
        except subprocess.CalledProcessError as error:
            # ffmpeg 的原始报错留给日志，返回给用户的是能看懂的话
            detail = (error.stderr or b"")[:200].decode("utf-8", "replace").strip()
            log.warning("ffmpeg 转码失败: %s", detail)
            raise TranscodeError("音频打不开，可能已经损坏，请重新录一段或换个文件") from error

        if not os.path.exists(target):
            raise TranscodeError("音频转码失败：没有生成文件")
        with open(target, "rb") as handle:
            converted = handle.read()

    if not converted:
        raise TranscodeError("转码之后音频是空的")
    return converted
