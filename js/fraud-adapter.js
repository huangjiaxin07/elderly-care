/* =========================================================
   AI 识别结果适配（fraud.html 与 family.html 共用）
   统一处理：结论语气、依据图标、原文高亮定位、朗读文本
   ========================================================= */
(function () {
  "use strict";

  const TYPE_LABELS = {
    link: "可疑网址",
    authority: "冒充机关",
    "safe-account": "安全账户",
    transfer: "要求转账",
    credentials: "索要验证码",
    "screen-share": "屏幕共享",
    "remote-app": "陌生软件",
    urgency: "催促施压",
    secrecy: "要求保密",
    "fake-service": "冒充客服",
    refund: "退款理赔",
    lure: "利益诱惑",
    "prize-fee": "先交费",
    family: "冒充亲友",
    investment: "高收益投资",
    health: "夸大疗效",
    privacy: "索要信息",
    "contact-channel": "私下联系",
    threat: "言语威胁",
    "ai-face": "AI 换脸",
    risk: "可疑内容",
  };

  // high/medium 是风险提醒（警示图标）；low/none 的依据是「为什么安全」，配安心对勾
  const FINDING_ICON_BY_LEVEL = {
    high: "alert",
    medium: "alert-circle",
    low: "check",
    none: "check",
  };

  const RISK_PHRASES = [
    ["safe-account", ["安全账户", "资金清查", "资金验证账户"]],
    ["authority", ["市公安局", "公安局", "公检法", "检察院", "法院", "民警", "警察", "警官", "涉嫌洗钱", "洗钱", "通缉", "逮捕令"]],
    ["secrecy", ["不要告诉家人", "别告诉家人", "别告诉别人", "不要告诉别人", "瞒着家人", "要求保密", "这件事要保密", "保密", "不要挂电话", "别挂电话"]],
    ["credentials", ["短信验证码", "验证码", "银行卡密码", "支付密码", "银行卡号", "身份证号", "密码"]],
    ["screen-share", ["屏幕共享", "共享屏幕", "远程控制", "远程协助"]],
    ["remote-app", ["下载app", "下载软件", "安装app", "安装软件"]],
    ["transfer", ["转入", "转账", "汇款", "打款", "先交费", "先支付", "手续费", "保证金", "解冻费", "解冻资金", "缴费到"]],
    ["fake-service", ["快递客服", "客服", "双倍理赔", "快递理赔", "退款理赔", "理赔"]],
    ["threat", ["冻结账户", "账户冻结", "冻结银行卡", "将冻结", "立即扣费", "自动扣款"]],
    ["lure", ["高收益", "保本保息", "稳赚不赔", "内部养老理财", "中奖", "大奖", "翻倍"]],
    ["family", ["我换号了", "新号码", "急需用钱", "别打电话给我"]],
    ["urgency", ["今日内有效", "超时无法", "名额有限", "立即", "马上", "点击链接", "点开链接", "扫描二维码", "填写"]],
  ];
  const URL_PATTERN = /https?:\/\/[^\s，。、；）】"'<>]+|[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s，。、；）】"'<>]*)?/gi;

  function escapeHTML(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function deriveHighlights(text, ai) {
    if (!text || (ai.level !== "high" && ai.level !== "medium")) return [];
    const lower = text.toLowerCase();
    const ranges = [];
    const pushPhrase = (phrase, type) => {
      const clean = String(phrase || "").trim();
      if (clean.length < 2 || clean.length > 120) return;
      const needle = clean.toLowerCase();
      let from = 0;
      while (from < lower.length) {
        const at = lower.indexOf(needle, from);
        if (at < 0) break;
        ranges.push({ start: at, end: at + clean.length, type: type || "risk" });
        from = at + clean.length;
      }
    };

    // 1) 优先使用后端返回的原文摘录（字符串或带 start/end 的对象）
    if (Array.isArray(ai.highlights)) {
      for (const item of ai.highlights.slice(0, 12)) {
        if (typeof item === "string") {
          pushPhrase(item, "risk");
        } else if (item && Number.isFinite(item.start) && Number.isFinite(item.end)) {
          const start = Math.max(0, item.start);
          const end = Math.min(text.length, item.end);
          if (end > start) ranges.push({ start, end, type: item.type || "risk" });
        } else if (item && (item.phrase || item.text)) {
          pushPhrase(item.phrase || item.text, item.type || "risk");
        }
      }
    }

    // 2) 从 AI 依据中的引号内容定位原文短语
    const quotePattern = /[「『“"‘']([^」』”"’']{2,60})[」』”"’']/g;
    for (const reason of (ai.reasons || [])) {
      let match;
      while ((match = quotePattern.exec(String(reason || ""))) !== null) {
        pushPhrase(match[1], "risk");
      }
    }

    // 3) 网址单独标成可疑链接
    let urlMatch;
    while ((urlMatch = URL_PATTERN.exec(text)) !== null) {
      const value = urlMatch[0].replace(/[.。，、；：]+$/, "");
      if (value.length >= 5) {
        ranges.push({ start: urlMatch.index, end: urlMatch.index + value.length, type: "link" });
      }
    }

    // 4) 常见诈骗话术词典兜底：旧版后端不返回 highlights 时也能在原文中标出
    for (const [type, phrases] of RISK_PHRASES) {
      for (const phrase of phrases) pushPhrase(phrase, type);
    }
    if (!ranges.length) return [];

    ranges.sort((a, b) => (a.start - b.start) || (b.end - b.start) - (a.end - a.start));
    const merged = [];
    for (const range of ranges) {
      const last = merged[merged.length - 1];
      if (last && range.start < last.end) {
        if (range.end > last.end) {
          last.end = range.end;
          if (last.type === "risk") last.type = range.type;
        }
      } else {
        merged.push({ ...range });
      }
    }
    return merged
      .sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start)
      .slice(0, 8)
      .sort((a, b) => a.start - b.start);
  }

  function adaptAiResult(ai, text) {
    const levelMap = {
      high: "高度可疑",
      medium: "值得留意",
      low: "轻微异常",
      none: "暂未见明显风险",
    };
    const level = LEVELS.has(ai.level) ? ai.level : "low";
    const calm = level === "low" || level === "none";
    const severity = calm ? "low" : (level === "medium" ? "medium" : "high");
    const icon = FINDING_ICON_BY_LEVEL[level] || "info";
    const findings = (ai.reasons || []).map((reason) => ({
      title: reason,
      icon: icon,
      severity: severity,
      explain: "",
      evidence: [],
    }));
    const actionList = Array.isArray(ai.actions) && ai.actions.length
      ? ai.actions.slice(0, 4).map((item) => String(item).trim()).filter(Boolean)
      : (ai.advice ? [ai.advice] : []);

    return {
      headline: ai.hint || "这条内容需要留意。",
      summary: ai.hint || "这条内容需要留意。",
      level: level,
      label: levelMap[level],
      score: Number(ai.score) || 0,
      findings: findings,
      actions: actionList,
      text: text,
      highlights: deriveHighlights(text, ai),
      mantra: "凡是要求转账的，先挂断再核实。",
      engine: "ai",
    };
  }

  const LEVELS = new Set(["high", "medium", "low", "none"]);

  function buildMarkedHTML(text, highlights) {
    if (!text) return "";
    if (!highlights || !highlights.length) return escapeHTML(text);
    const safeRanges = highlights
      .filter((item) => Number.isFinite(item.start) && Number.isFinite(item.end))
      .map((item) => ({ ...item, start: Math.max(0, item.start), end: Math.min(text.length, item.end) }))
      .filter((item) => item.end > item.start)
      .sort((a, b) => a.start - b.start);
    let html = "";
    let cursor = 0;
    for (const item of safeRanges) {
      if (item.start < cursor) continue;
      html += escapeHTML(text.slice(cursor, item.start));
      const label = item.type === "link" ? "可疑网址" : TYPE_LABELS[item.type] || "可疑内容";
      html += `<mark class="risk-mark${item.type === "link" ? " risk-mark-link" : ""}" title="${label}">${escapeHTML(
        text.slice(item.start, item.end)
      )}</mark>`;
      cursor = item.end;
    }
    html += escapeHTML(text.slice(cursor));
    return html;
  }

  function buildSpeechText(result) {
    const calm = result.level === "low" || result.level === "none";
    const findings = result.findings.length
      ? `${calm ? "这样判断的依据是" : "发现可疑点"}${result.findings
        .slice(0, 3)
        .map((finding) => finding.title)
        .join(";")}。`
      : "没有发现常见的诈骗话术。";
    const actions = (result.actions || []).map((action, index) => `第${index + 1},${action}`).join(" ");
    return `识别结果是${result.label}，风险评分${result.score}分。${result.summary}${findings}${actions} 记住一句话：${result.mantra}`;
  }

  // 电话里可以直接念给爸妈听的转述稿，以及可发微信/短信的简短回复
  function buildRelayScript(result) {
    const calm = result.level === "low" || result.level === "none";
    const opening = calm
      ? "爸妈，您发来的这条我帮您看过了，暂时没发现明显问题，可以先放心。"
      : "爸妈，您发来的这条我帮您看过了，这条不太对劲，先别照着做。";
    const points = (result.findings || []).slice(0, 3).map((finding, index) => {
      const title = String(finding.title || "").replace(/[。．！!；;]+$/, "");
      return calm ? `第${index + 1}，${title}。` : `第${index + 1}，可疑的地方是，${title}。`;
    }).join("");
    const advice = (result.actions || []).slice(0, 3).map((action) => action.replace(/[。！!]+$/, "")).join("；");
    return [
      opening,
      points ? `我这边看到的${calm ? "依据" : "主要问题"}是：${points}` : "",
      advice ? `现在请先这样做：${advice}。` : "",
      "凡是让您转账、点链接、给验证码或保密不告诉家人的，都先停下来打个电话核实。拿不准就打 96110，紧急请打 110。",
    ].filter(Boolean).join("\n");
  }

  function buildRelayReply(result) {
    const calm = result.level === "low" || result.level === "none";
    const lines = [
      calm ? "【帮爸妈看】我帮您看过了，这条暂时没发现明显问题，可以先放心。" : "【帮爸妈看】我帮您看过了，这条高度可疑，先别转账、别点链接、别回电话。",
    ];
    if (result.summary) lines.push(`结论：${result.summary}`);
    const advice = (result.actions || []).slice(0, 3);
    if (advice.length) lines.push(`请先：${advice.map((item) => item.replace(/[。！!]+$/, "")).join("；")}。`);
    lines.push("我马上打电话跟您细说；拿不准也可以打 96110 核实。");
    return lines.join("\n");
  }

  window.FraudAdapter = {
    TYPE_LABELS,
    escapeHTML,
    deriveHighlights,
    adaptAiResult,
    buildMarkedHTML,
    buildSpeechText,
    buildRelayScript,
    buildRelayReply,
  };
})();
