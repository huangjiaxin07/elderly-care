"""实时语音识别的会话缓存（进程内）。

前端每录 3 秒发一片，服务端把每片识别结果累加到这个会话里，
返回「到目前为止的完整文本」。这样即使 ASR 接口本身不支持流式，
前端也能做出「边说边出字」的效果，而且不依赖 Google 的语音服务。

只存在内存里：进程重启即丢，够演示用；多 worker 部署时前端会命中不到
同一个会话，所以线上保持 gunicorn -w 1（与现网一致）。
"""

import threading
import time
import uuid

_lock = threading.Lock()
_sessions = {}


def new_id():
    return uuid.uuid4().hex[:12]


def append_text(session_id, text, ttl, max_chars):
    """把这一片的识别结果拼进会话，返回累计文本。"""
    now = time.time()
    with _lock:
        item = _sessions.get(session_id)
        if not item or now - item["updated"] > ttl:
            item = {"text": "", "created": now, "updated": now}
            _sessions[session_id] = item
        if text:
            item["text"] = (item["text"] + text)[-max_chars:]
        item["updated"] = now
        _sweep(now, ttl)
        return item["text"]


def get_text(session_id):
    with _lock:
        item = _sessions.get(session_id)
        return item["text"] if item else ""


def drop(session_id):
    with _lock:
        return _sessions.pop(session_id, None) is not None


def _sweep(now, ttl):
    """顺手清掉过期会话，避免内存只涨不跌。"""
    if len(_sessions) < 200:
        return
    stale = [key for key, item in _sessions.items() if now - item["updated"] > ttl]
    for key in stale:
        _sessions.pop(key, None)


def clear():
    with _lock:
        _sessions.clear()
