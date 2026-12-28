"""「告诉家人」接口：把一条识别结果整理成家人看得懂的话，生成一个分享码。

为什么单独做接口：直接在页面上复制一大段 JSON 不像话，家人也读不懂。
这里由服务端统一成一段中文，并给一个可读的短码，前端复制 / 分享 / 生成
二维码都只要拿到 text 和 url。

    POST /api/share            生成分享（存 SQLite，默认 7 天有效）
    GET  /api/share/<code>     读取分享内容（给未来的 /s/<code> 页面用）
"""

import json
import secrets
import time

from flask import Blueprint, request

import config
import db
import ratelimit
from responses import ApiError, json_body, respond

bp = Blueprint("share", __name__, url_prefix="/api")

LEVEL_LABELS = {
    "high": "高度可疑",
    "medium": "值得留意",
    "low": "轻微异常",
    "none": "暂未见明显风险",
}


def _client_ip():
    forwarded = request.headers.get("X-Forwarded-For", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.remote_addr or "unknown"


def _clip(value, limit):
    if not isinstance(value, str):
        return ""
    return " ".join(value.split())[:limit]


def _clean_reasons(raw):
    if not isinstance(raw, list):
        return []
    items = []
    for item in raw[:6]:
        text = _clip(item, 60)
        if text:
            items.append(text)
    return items


def _build_text(payload):
    """拼成一条可以直接发给家人的消息。"""
    level = payload["level"]
    label = LEVEL_LABELS.get(level, "需要留意")
    calm = level in ("low", "none")
    lines = [("【银龄无诈】我收到一条消息，想请家人帮我看看。" if calm
              else "【银龄无诈】我收到一条可疑消息，想请家人帮我看看。"), ""]
    lines.append("结论：{}（风险 {} 分 / 100）".format(label, payload["score"]))
    if payload["hint"]:
        lines.append("判断：{}".format(payload["hint"]))
    lines.append("麻烦您用「帮爸妈看」上传这条截图或文字，再打电话或发语音把结论讲给我听。")
    if payload["reasons"]:
        lines.append("判断依据：" if calm else "可疑点：")
        for index, reason in enumerate(payload["reasons"][:4], start=1):
            lines.append("{}. {}".format(index, reason))
    if payload["advice"]:
        lines.append("建议：{}".format(payload["advice"]))
    if payload["actions"]:
        lines.append("先做这几件事：")
        for index, action in enumerate(payload["actions"], start=1):
            lines.append("{}. {}".format(index, action))
    if payload["preview"]:
        lines.append("")
        lines.append("原文摘要：{}".format(payload["preview"]))
    lines.append("")
    lines.append("凡是要求转账、点链接、给验证码的，先打电话核实，或拨 96110。")
    return "\n".join(lines)


@bp.post("/share")
def create_share():
    data = json_body()

    level = _clip(data.get("level"), 10).lower()
    if level not in LEVEL_LABELS:
        raise ApiError(1001, "level 只能是 high、medium、low、none")

    try:
        score = int(round(float(data.get("score", 0))))
    except (TypeError, ValueError):
        score = 0
    score = max(0, min(100, score))

    ok, retry = ratelimit.hit(
        "share:" + _client_ip(), config.Config.SHARE_PER_IP_PER_MIN)
    if not ok:
        raise ApiError(1016, "生成太频繁，请 {} 秒后再试".format(retry))

    payload = {
        "level": level,
        "label": LEVEL_LABELS[level],
        "score": score,
        "hint": _clip(data.get("hint"), 120),
        "reasons": _clean_reasons(data.get("reasons")),
        "actions": _clean_reasons(data.get("actions")),
        "advice": _clip(data.get("advice"), 200),
        "mantra": _clip(data.get("mantra"), 60),
        "preview": _clip(data.get("preview"), 120),
        "sender_name": _clip(data.get("sender_name"), 20),
    }
    text = _build_text(payload)

    now = int(time.time())
    expires_at = now + config.Config.SHARE_TTL_SECONDS
    ip = _client_ip()

    code = ""
    for _ in range(6):
        candidate = secrets.token_hex(4)   # 8 位十六进制，好念好记
        exists = db.fetchone("SELECT CODE FROM SHARE WHERE CODE = ?", (candidate,))
        if not exists:
            code = candidate
            break
    if not code:
        raise ApiError(1099, "生成分享码失败，请稍后再试")

    db.execute(
        "INSERT INTO SHARE (CODE, PAYLOAD, TEXT, CREATED_AT, EXPIRE_AT, CREATED_IP) "
        "VALUES (?, ?, ?, ?, ?, ?)",
        (code, json.dumps(payload, ensure_ascii=False), text, now, expires_at, ip),
    )

    return respond(
        0,
        "已生成，可以发给家人了",
        code=code,
        url="{}/s/{}".format(config.Config.SHARE_BASE_URL, code),
        text=text,
        level=level,
        label=payload["label"],
        score=score,
        created_at=now,
        expires_at=expires_at,
        ttl_seconds=config.Config.SHARE_TTL_SECONDS,
    )


@bp.get("/share/<code>")
def get_share(code):
    if not code or len(code) > 40:
        raise ApiError(1001, "分享码格式不正确")

    row = db.fetchone(
        "SELECT CODE, PAYLOAD, TEXT, CREATED_AT, EXPIRE_AT FROM SHARE WHERE CODE = ?",
        (code,),
    )
    if not row:
        raise ApiError(1011, "这个分享不存在，或者已经被清理了")

    if row["EXPIRE_AT"] < int(time.time()):
        db.execute("DELETE FROM SHARE WHERE CODE = ?", (code,))
        raise ApiError(1012, "这个分享已经过期了，请让对方重新生成")

    return respond(
        0,
        "获取成功",
        share={
            "code": row["CODE"],
            "text": row["TEXT"],
            "detail": json.loads(row["PAYLOAD"]),
            "created_at": row["CREATED_AT"],
            "expires_at": row["EXPIRE_AT"],
        },
    )
