/* =========================================================
   AI 反诈识别页
   ========================================================= */
(function () {
  "use strict";
  const NY = window.YinLing;
  const HISTORY_KEY = "yinling.fraudHistory.v1";
  const SAMPLES = {
    package:
      "【快递客服】您好，您的快递在运输中丢失，我们将为您办理双倍理赔。请点击 http://kf-claim.top/verify 填写银行卡号和短信验证码，客服会尽快处理。今日内有效，超时无法理赔。",
    authority:
      "我是市公安局民警，您的银行卡涉嫌洗钱，请立即将存款转入安全账户接受资金清查，否则将冻结账户。这件事要保密，不要告诉家人，也别挂电话。",
    prize:
      "恭喜您成为幸运用户，获得 20000 元大奖！领奖前请先支付 800 元手续费，名额有限，点击链接填写身份证号领取。",
    investment:
      "叔叔您好，我是养老项目顾问。现在有一个内部养老理财项目，年化收益 18%，保本保息，稳赚不赔。只要下载我们的 App，跟着老师带单操作，三个月就能翻倍。名额有限，先到先得，想参加就加我微信。",
    family:
      "妈，我换号了，这是我新号码。我手机掉了，现在急需用钱，你马上转 5000 到朋友账户，别打电话给我，晚点解释。",
    safe:
      "张老师您好，明天上午九点社区活动中心有一场健康讲座，讲怎么科学控制血压。您有空就来，不用带东西，也不收费。",
  };
  const RISK_ICONS = {
    high: "alert",
    medium: "alert-circle",
    low: "info",
    none: "shield-check",
  };
  const TYPE_LABELS = {
    link: "可疑网址",
    authority: "冒充机关",
    "safe-account": "安全账户",
    transfer: "要求转账",
    credentials: "索要验证码",
    "screen-share": "屏幕共享",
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
    "remote-app": "陌生软件",
    "contact-channel": "私下联系",
    threat: "言语威胁",
    "ai-face": "AI 换脸",
  };
  let currentResult = null;
  let analyzing = false;
  let speechRecognition = null;
  let isListening = false;
  let voiceBaseText = "";
  let clearHistoryArmed = false;
  let clearHistoryTimer = null;

  function adaptAiResult(ai, text) {
    const levelMap = {
      high: "高度可疑",
      medium: "值得留意",
      low: "轻微异常",
      none: "暂未见明显风险"
    };
    // AI返回 reasons[] → 前端 findings[]
    const severity = ai.level === "none" ? "low" : ai.level;
    const findings = (ai.reasons || []).map(reason => ({
      title: reason,
      icon: "alert",
      severity: severity,
      explain: "",
      evidence: []
    }));

    // AI 新版会返回 actions[]（2–4 条可照做的短句），旧的只返回 advice，两者都兼容
    const actionList = Array.isArray(ai.actions) && ai.actions.length
      ? ai.actions.slice(0, 4).map((item) => String(item).trim()).filter(Boolean)
      : (ai.advice ? [ai.advice] : []);

    return {
      headline: ai.hint,
      summary: ai.hint,
      level: ai.level,
      label: levelMap[ai.level] ?? "未知风险",
      score: ai.score,
      findings: findings,
      actions: actionList,
      text: text,
      highlights: [],
      mantra: "凡是要求转账的，先挂断再核实。",
      engine: "ai",
    };
  }

  // 固定结论用预合成的语音，音色统一、点击后零等待；
  // 只有三档，不念分数（分数是给眼睛看的，「95 分」容易被听成「95%」）。
  const VOICE_BY_LEVEL = {
    high: "/assets/voice/high.mp3",
    medium: "/assets/voice/medium.mp3",
    low: "/assets/voice/low.mp3",
    none: "/assets/voice/low.mp3",
  };
  const VOICE_TEXT_BY_LEVEL = {
    high: "这条消息高度可疑。先别转账，也别点链接，可以打九六一零问问。",
    medium: "这条消息值得留意。先跟家人核实，别急着回复。",
    low: "暂时没发现明显问题。但涉及转账，还是要核实。",
    none: "暂时没发现明显问题。但涉及转账，还是要核实。",
  };

  function speakResultSummary(result) {
    if (!result || !NY.getSettings().autoRead) return;
    const src = VOICE_BY_LEVEL[result.level] || VOICE_BY_LEVEL.low;
    const text = VOICE_TEXT_BY_LEVEL[result.level] || VOICE_TEXT_BY_LEVEL.low;
    window.setTimeout(() => NY.playVoice(src, null, text), 250);
  }
  // ====================================================================

  function $(selector) {
    return document.querySelector(selector);
  }
  function updateCharCount() {
    const input = $("#messageInput");
    const count = $("#charCount");
    if (!input || !count) return;
    count.textContent = `${input.value.length} / 4000 字`;
  }
  function setInputError(message) {
    const error = $("#inputError");
    if (!error) return;
    if (message) {
      error.textContent = message;
      error.hidden = false;
    } else {
      error.hidden = true;
      error.textContent = "";
    }
  }
  function setAnalyzing(value) {
    analyzing = value;
    const button = $("#analyzeBtn");
    if (!button) return;
    button.disabled = value;
    button.classList.toggle("is-loading", value);
    button.setAttribute("aria-busy", String(value));
    const strong = button.querySelector("strong");
    const small = button.querySelector("small");
    if (strong) strong.textContent = value ? "正在识别…" : "开始 AI 识别";
    if (small) small.textContent = value ? "请稍等几秒钟" : "大约需要几秒钟";
  }

  // =====================【异步 + 真实流式请求 + 打点动画】=====================
  async function analyzeNow() {
    const input = $("#messageInput");
    if (!input) return;
    const text = input.value.trim();
    if (text.length < 6) {
      setInputError("再多写一点吧，至少需要 6 个字才能判断。");
      input.focus();
      NY.showToast("内容太短了，请再多粘贴一点。", "warm");
      return;
    }
    setInputError("");
    setAnalyzing(true);
    // 同步栈里出声：既是「我在看了」的回应，也用来解锁 iOS 之后要播的结论。
    if (NY.getSettings().autoRead) {
      NY.playVoice("/assets/voice/recognizing.mp3", null, "正在识别");
    } else {
      NY.unlockVoice();
    }
    const status = $("#analysisStatus");
    const streamDom = $("#streamResult");
    if (status) status.textContent = "正在请求AI分析，请稍候…";
    if (streamDom) streamDom.textContent = "";

    let dotTimer = null;
    const controller = new AbortController();
    // 联网正常 3 秒左右出结果；等 10 秒还没回来就降级本地规则，不再干等 25 秒
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);
    try {
      // 等待动画
      dotTimer = setInterval(() => {
        if (streamDom) streamDom.innerText += "·";
      }, 300);

      // 没网就别等超时了：直接抛错走本地规则
      if (navigator.onLine === false) throw new Error("当前没有网络，改用本地规则");

      const res = await fetch("/api/analyze", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error("后端接口异常 " + res.status);

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      let aiRaw = null;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (dotTimer) {
          clearInterval(dotTimer);
          dotTimer = null;
          if (streamDom) streamDom.textContent = "";
        }
        buffer += decoder.decode(value, { stream: true });
        // SSE：每帧是 "data: <json>" + 空行，逐帧解析，不能整体 JSON.parse
        // 兼容 \n\n 与 \r\n\r\n 两种换行
        let match;
        while ((match = buffer.match(/\r?\n\r?\n/)) !== null) {
          const frame = buffer.slice(0, match.index).trim();
          buffer = buffer.slice(match.index + match[0].length);
          if (!frame.startsWith("data:")) continue;
          let evt;
          try {
            evt = JSON.parse(frame.slice(5).trim());
          } catch (error) {
            continue;
          }
          if (evt.type === "hint") {
            if (streamDom) streamDom.textContent += evt.text;
          } else if (evt.type === "result") {
            aiRaw = evt.detail;
          } else if (evt.type === "fallback") {
            aiRaw = null;
          }
        }
      }
      if (!aiRaw) throw new Error("AI 没有返回可用结果");
      const result = adaptAiResult(aiRaw, text);

      currentResult = result;
      renderResult(result);
      saveHistory(result);
      renderHistory();

      if (status) {
        status.textContent = `识别完成，结果是${result.label}，风险评分 ${result.score} 分。`;
      }
      if (streamDom) streamDom.textContent = "";

      const section = $("#resultSection");
      if (section) {
        section.hidden = false;
        window.setTimeout(() => {
          const heading = $("#resultHeading");
          if (heading) heading.focus({ preventScroll: true });
          section.scrollIntoView({
            behavior: NY.getSettings().reduceMotion ? "auto" : "smooth",
            block: "start",
          });
        }, 60);
      }
      // 自动播报只念一句结论（预合成 mp3）；想听完整依据，点结果卡上的「读给我听」。
      speakResultSummary(result);
    } catch (err) {
      console.error(err);
      // AI 不可用时回退本地规则引擎：断网、后端异常、超时都还能出结果
      let local = null;
      try {
        local = window.FraudEngine && window.FraudEngine.analyze(text);
      } catch (fallbackError) {
        local = null;
      }
      if (local && local.valid) {
        local.engine = "local";          // 明确标注：这次不是 AI 判断
        local.source = "local";
        currentResult = local;
        renderResult(local);
        saveHistory(local);
        renderHistory();
        if (status) {
          status.textContent = `AI 暂不可用，已用本地规则判断，结果${local.label}，风险评分 ${local.score} 分。`;
        }
        const localSection = $("#resultSection");
        if (localSection) localSection.hidden = false;
        NY.showToast("AI 暂不可用，已用本地规则判断", "warm");
        speakResultSummary(local);
      } else {
        NY.showToast("识别时出了一点小问题，请再试一次。", "error");
      }
    } finally {
      // 无论成功失败，清除定时器，恢复按钮
      if (dotTimer) clearInterval(dotTimer);
      window.clearTimeout(timeoutId);
      if (streamDom) streamDom.textContent = "";
      setAnalyzing(false);
    }
  }
  // =============================================================================

  function renderResult(result) {
    const card = $("#resultCard");
    if (!card) return;
    const findingCount = result.findings.length;
    const isLocal = result.engine === "local";
    const calm = result.level === "low" || result.level === "none";
    const engineLabel = isLocal ? "本地规则判断" : "AI 分析完成";
    const engineIcon = isLocal ? "info" : "check-circle";
    // 本地规则只按关键词打分、不懂否定句：措辞不能像 AI 那样下绝对结论
    const verdictMap = isLocal
      ? {
          high: { mark: "!", text: "本地规则发现了几个可疑的说法，先别操作。", sub: "规则只认关键词，不一定准——让家人或 96110 帮您看看。" },
          medium: { mark: "!", text: "本地规则觉得有点不对劲，先别急着操作。", sub: "规则只认关键词，不一定准——让家人或 96110 帮您看看。" },
          low: { mark: "✓", text: "这条有一点可疑，但还不一定是骗局。", sub: "先别转账、别点链接，跟家人核实一下。" },
          none: { mark: "✓", text: "暂时没发现明显问题。", sub: "只要涉及转账、要密码，就先停下来核实。" },
        }
      : {
          high: { mark: "!", text: "这条是骗人的！", sub: "别点里面的链接，也别回电话。" },
          medium: { mark: "!", text: "这条要当心，先别操作。", sub: "别点里面的链接，也别回电话。" },
          low: { mark: "✓", text: "这条有一点可疑，但还不一定是骗局。", sub: "先别转账、别点链接，跟家人核实一下。" },
          none: { mark: "✓", text: "暂时没发现明显问题。", sub: "只要涉及转账、要密码，就先停下来核实。" },
        };
    const verdict = verdictMap[result.level] || verdictMap.low;
    const callClass = calm ? " verdict-call-soft" : "";
    const callLabel = calm ? "拿不准，打 96110 问问" : "现在就打 96110 核实";
    const severityText = {
      high: "高度可疑",
      medium: "值得留意",
      low: "轻微异常",
    };
    const findingsHtml = result.findings.length
      ? result.findings
        .map((finding) => {
          const evidence = finding.evidence && finding.evidence.length
            ? `<div class="finding-evidence"><span>原文涉及</span>${finding.evidence
              .map((item) => `<mark>${NY.escapeHTML(item)}</mark>`)
              .join("")}</div>`
            : "";
          const linksHtml =
            finding.links && finding.links.length
              ? `<div class="finding-links">${finding.links
                .map(
                  (link) =>
                    `<span class="finding-link"><span data-icon="link"></span><span>${NY.escapeHTML(
                      link.host
                    )}</span><small>${NY.escapeHTML(link.issues[0] || "")}</small></span>`
                )
                .join("")}</div>`
              : "";
          return `
              <article class="finding-card finding-${finding.severity}">
                <span class="finding-card-icon"><span data-icon="${finding.icon || "alert"}"></span></span>
                <div class="finding-card-content">
                  <div class="finding-title-row">
                    <h4>${NY.escapeHTML(finding.title)}</h4>
                    ${calm ? "" : `<span class="finding-severity ${finding.severity}">${severityText[finding.severity] || "值得留意"}</span>`}
                  </div>
                  <p>${NY.escapeHTML(finding.explain)}</p>
                  ${evidence}
                  ${linksHtml}
                </div>
              </article>`;
        })
        .join("")
      : `
        <div class="safe-finding-panel">
          <span class="safe-finding-icon"><span data-icon="shield-check"></span></span>
          <div>
            <h4>没有发现常见的诈骗话术</h4>
            <p>这是一条好消息，但并不代表可以完全放心。请继续确认对方身份，不要因为“看起来正常”就转账。</p>
          </div>
          <ul class="safe-checklist">
            <li><span data-icon="check"></span>没有出现冒充公检法、客服或亲友的话术</li>
            <li><span data-icon="check"></span>没有要求转账、汇款或先交费用</li>
            <li><span data-icon="check"></span>没有索要验证码、密码或屏幕共享</li>
          </ul>
        </div>`;
    const actionsHtml = result.actions
      .map(
        (action, index) =>
          `<li><span class="action-number">${index + 1}</span><p>${NY.escapeHTML(action)}</p></li>`
      )
      .join("");
    const marked = buildMarkedHTML(result.text, result.highlights);
    const hasHighlights = result.highlights && result.highlights.length > 0;
    const openAttribute = result.level === "high" ? " open" : "";
    const fromImage = Boolean(result.fromImage);
    const reviewTitle = fromImage ? "图片里的文字" : (hasHighlights ? "原文里这些话要当心" : "再看一眼原文");
    const reviewHint = fromImage ? (result.text ? "AI 读出的文字" : "没有读到文字")
      : (hasHighlights ? "共标记 " + result.highlights.length + " 处" : "暂无标记");
    const reviewLegend = hasHighlights
      ? `<div class="marked-legend"><span class="legend-mark"></span>${isLocal ? "带底色的文字是本地规则匹配到的" : "带底色的文字是 AI 找到的可疑内容"}</div>`
      : (fromImage
        ? `<div class="marked-legend safe"><span data-icon="check-circle"></span>以上是 AI 从图片里读出来的文字，请核对有没有读错</div>`
        : `<div class="marked-legend safe"><span data-icon="check-circle"></span>未发现需要特别标记的语句</div>`);
    card.innerHTML = `
      <div class="result-summary risk-${result.level}" style="--score:${result.score}">
        <div class="result-gauge" role="img" aria-label="风险评分 ${result.score} 分，满分 100 分，${result.label}">
          <div class="gauge-inner">
            <strong>${result.score}</strong>
            <span>风险分</span>
          </div>
        </div>
        <div class="result-intro">
          <div class="result-label-row">
            <span class="risk-badge risk-${result.level}">
              <span data-icon="${RISK_ICONS[result.level]}"></span>${result.label}
            </span>
            <span class="result-complete${isLocal ? " is-local" : ""}"><span data-icon="${engineIcon}"></span>${engineLabel}</span>
          </div>
          ${isLocal ? `<p class="local-engine-note"><span data-icon="info"></span>这次是本地规则判断，没有调用 AI。结果可能不如 AI 细致，请当作参考。</p>` : ""}
          <h2 class="result-heading" id="resultHeading" tabindex="-1">${NY.escapeHTML(result.headline)}</h2>
          <div class="result-actions">
            <button class="btn btn-primary btn-sm" type="button" data-result-read>
              <span class="btn-icon" data-icon="volume"></span>读给我听
            </button>
            <button class="btn btn-secondary btn-sm" type="button" data-result-share>
              <span class="btn-icon" data-icon="share"></span>告诉家人
            </button>
            <button class="btn btn-ghost btn-sm" type="button" data-result-again>
              <span class="btn-icon" data-icon="refresh"></span>重新识别
            </button>
          </div>
        </div>
      </div>
      <div class="verdict-panel verdict-${result.level}">
        <p class="verdict-main"><span class="verdict-mark" aria-hidden="true">${verdict.mark}</span><span>${verdict.text}</span></p>
        <p class="verdict-sub">${verdict.sub}</p>
        <div class="verdict-actions">
          <a class="verdict-btn verdict-call${callClass}" href="tel:96110"><span data-icon="phone-call"></span>${callLabel}</a>
          <button class="verdict-btn verdict-share" type="button" data-result-share><span data-icon="share"></span>告诉家人</button>
        </div>
      </div>
      <div class="result-mantra">
        <span class="result-mantra-icon"><span data-icon="shield-check"></span></span>
        <p><span>记住一句话</span><strong>${NY.escapeHTML(result.mantra)}</strong></p>
      </div>
      <div class="result-columns">
        <aside class="actions-column">
          <div class="actions-panel">
            <div class="actions-head">
              <span class="result-step">02</span>
              <div><h3>现在请这样做</h3><p>先做眼前这几步，别急着回复对方。</p></div>
            </div>
            <ol class="action-steps">${actionsHtml}</ol>
            <div class="hotline-card">
              <div class="hotline-copy">
                <span class="hotline-icon"><span data-icon="phone-call"></span></span>
                <div><strong>96110 反诈专线</strong><span>免费接听，可帮您一起判断</span></div>
              </div>
              <a class="hotline-call" href="tel:96110" aria-label="拨打 96110 反诈专线">拨打</a>
            </div>
            <p class="actions-note"><span data-icon="info"></span>如果已经转账，请立即拨打 110 报警，并联系银行止付。</p>
          </div>
        </aside>
        <div class="findings-column">
          <div class="findings-panel">
            <div class="findings-head">
              <span class="result-step">01</span>
              <div>
                <h3>${findingCount ? (calm ? "为什么这样判断" : (isLocal ? "本地规则发现的可疑点" : "AI 发现的可疑点")) : (isLocal ? "本地规则检查了什么" : "AI 检查了什么")}</h3>
                <p>${findingCount ? (calm ? "下面是判断的依据，不是可疑点。" : `一共发现 ${findingCount} 处，按重要程度排列。`) : "没有匹配到常见骗术特征，请仍保持谨慎。"}</p>
              </div>
            </div>
            <div class="findings-list">${findingsHtml}</div>
          </div>
          <details class="source-review"${openAttribute}>
            <summary>
              <span class="source-review-title"><span data-icon="message"></span>${reviewTitle}</span>
              <span class="source-review-hint">${reviewHint}<span data-icon="chevron-down"></span></span>
            </summary>
            <div class="source-review-body">
              <p class="marked-text">${marked}</p>
              ${reviewLegend}
            </div>
          </details>
        </div>
      </div>`;
    NY.icons(card);
  }
  function buildMarkedHTML(text, highlights) {
    if (!text) return "";
    if (!highlights || !highlights.length) {
      return NY.escapeHTML(text);
    }
    const safeRanges = highlights
      .filter((item) => Number.isFinite(item.start) && Number.isFinite(item.end))
      .map((item) => ({ ...item, start: Math.max(0, item.start), end: Math.min(text.length, item.end) }))
      .filter((item) => item.end > item.start)
      .sort((a, b) => a.start - b.start);
    let html = "";
    let cursor = 0;
    for (const item of safeRanges) {
      if (item.start < cursor) continue;
      html += NY.escapeHTML(text.slice(cursor, item.start));
      const label = item.type === "link" ? "可疑网址" : TYPE_LABELS[item.type] || "可疑内容";
      html += `<mark class="risk-mark${item.type === "link" ? " risk-mark-link" : ""}" title="${label}">${NY.escapeHTML(
        text.slice(item.start, item.end)
      )}</mark>`;
      cursor = item.end;
    }
    html += NY.escapeHTML(text.slice(cursor));
    return html;
  }
  function buildSpeechText(result) {
    const findings = result.findings.length
      ? `发现${result.findings.length}个可疑点：${result.findings
        .slice(0, 3)
        .map((finding) => finding.title)
        .join(";")}。`
      : "没有发现常见的诈骗话术。";
    const actions = result.actions.map((action, index) => `第${index + 1},${action}`).join(" ");
    return `识别结果是${result.label}，风险评分${result.score}分。${result.summary}${findings}${actions} 记住一句话：${result.mantra}`;
  }
  // 与服务端 POST /api/share 的入参保持一致；断网时由本地文案兜底
  function buildSharePayload(result) {
    const actions = (result.actions || []).slice(0, 4).map((item) => String(item).trim()).filter(Boolean);
    return {
      level: result.level,
      score: Number(result.score) || 0,
      hint: result.summary || result.headline || "",
      reasons: (result.findings || []).map((finding) => finding.title).filter(Boolean).slice(0, 6),
      actions,
      advice: actions.length ? "" : (result.summary || ""),
      mantra: result.mantra || "",
      preview: String(result.text || "").replace(/\s+/g, " ").trim().slice(0, 120),
      sender_name: String(NY.getSettings().name || "").slice(0, 20),
    };
  }

  function buildShareText(result) {
    const lines = ["【银龄无诈】我收到一条可疑消息，想请你帮我看看。", ""];
    lines.push(`结论：${result.label || "需要留意"}（风险 ${Number(result.score) || 0} 分 / 100）`);
    if (result.summary) lines.push(`判断：${result.summary}`);
    const reasons = (result.findings || []).map((finding) => finding.title).filter(Boolean).slice(0, 6);
    if (reasons.length) {
      lines.push("可疑点：");
      reasons.forEach((reason, index) => lines.push(`${index + 1}. ${reason}`));
    }
    if (result.actions && result.actions.length) {
      lines.push("先做这几件事：");
      result.actions.forEach((action, index) => lines.push(`${index + 1}. ${action}`));
    }
    if (result.mantra) lines.push(`记住：${result.mantra}`);
    const preview = String(result.text || "").replace(/\s+/g, " ").trim().slice(0, 120);
    if (preview) {
      lines.push("");
      lines.push(`原文摘要：${preview}`);
    }
    lines.push("");
    lines.push("凡是要求转账、点链接、给验证码的，先打电话核实，或拨 96110。");
    lines.push("—— 用银龄无诈识别，结果仅供参考，不替代警方判断。");
    return lines.join("\n");
  }
  function renderHistory() {
    const section = $("#historySection");
    const list = $("#historyList");
    if (!section || !list) return;
    const history = NY.getJSON(HISTORY_KEY, []);
    const valid = Array.isArray(history) ? history.filter((item) => item && item.result) : [];
    if (!valid.length) {
      section.hidden = true;
      list.innerHTML = "";
      return;
    }
    section.hidden = false;
    list.innerHTML = valid
      .slice(0, 6)
      .map(
        (item, index) => `
        <button class="history-item" type="button" data-history-index="${index}">
          <span class="history-risk risk-${item.result.level}">${NY.escapeHTML(item.result.label)}</span>
          <span class="history-main">
            <strong>${NY.escapeHTML(item.preview || "识别记录")}</strong>
            <span>${NY.escapeHTML(item.timeLabel || NY.formatTime(item.time))}</span>
          </span>
          <span class="history-score"><strong>${Number(item.result.score) || 0}</strong><small>风险分</small></span>
          <span class="history-open">再看看<span data-icon="chevron-right"></span></span>
        </button>`
      )
      .join("");
    NY.icons(list);
  }
  function saveHistory(result) {
    const history = NY.getJSON(HISTORY_KEY, []);
    const list = Array.isArray(history) ? history : [];
    const preview = result.text.replace(/\s+/g, " ").trim().slice(0, 80);
    const entry = {
      time: new Date().toISOString(),
      timeLabel: NY.formatTime(new Date()),
      preview: preview + (result.text.trim().length > 80 ? "…" : ""),
      result,
    };
    const deduped = list.filter((item) => item && item.result && item.result.text !== result.text);
    deduped.unshift(entry);
    NY.writeJSON(HISTORY_KEY, deduped.slice(0, 6));
  }
  function loadHistoryItem(index) {
    const history = NY.getJSON(HISTORY_KEY, []);
    if (!Array.isArray(history) || !history[index] || !history[index].result) return;
    const result = history[index].result;
    const input = $("#messageInput");
    if (input) input.value = result.text;
    updateCharCount();
    setInputError("");
    currentResult = result;
    renderResult(result);
    const section = $("#resultSection");
    if (section) {
      section.hidden = false;
      window.setTimeout(() => {
        const heading = $("#resultHeading");
        if (heading) heading.focus({ preventScroll: true });
        section.scrollIntoView({
          behavior: NY.getSettings().reduceMotion ? "auto" : "smooth",
          block: "start",
        });
      }, 60);
    }
  }
  function clearInput() {
    const input = $("#messageInput");
    if (!input) return;
    input.value = "";
    updateCharCount();
    setInputError("");
    const section = $("#resultSection");
    if (section) section.hidden = true;
    const status = $("#analysisStatus");
    if (status) status.textContent = "输入内容已清空。";
    input.focus();
  }
  function fillSample(key) {
    const input = $("#messageInput");
    if (!input || !SAMPLES[key]) return;
    input.value = SAMPLES[key];
    updateCharCount();
    setInputError("");
    const section = $("#resultSection");
    if (section) section.hidden = true;
    const status = $("#analysisStatus");
    if (status) status.textContent = "示例内容已填入，可以开始识别。";
    NY.showToast("示例已经填好了，点“开始 AI 识别”试试。", "warm");
    const button = $("#analyzeBtn");
    if (button) {
      window.setTimeout(() => {
        button.scrollIntoView({
          behavior: NY.getSettings().reduceMotion ? "auto" : "smooth",
          block: "center",
        });
      }, 120);
    }
  }
  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const value = String(reader.result || "");
        resolve(value.slice(value.indexOf(",") + 1));
      };
      reader.onerror = () => reject(new Error("读取录音失败"));
      reader.readAsDataURL(blob);
    });
  }

  // 语音输入：走服务端 /api/asr。
  // 注意：MediaRecorder 每 3 秒切出来的 webm 分片只有第一片带文件头，
  // 单独把后面的分片发给识别接口会 500（老师实测：长语音只转出了开头）。
  // 所以每次都发送「从头到现在的完整录音」，用返回的完整文本覆盖输入框，
  // 不再用 session_id 逐片累加。
  function initVoiceInput() {
    const button = $("#voiceInputBtn");
    const label = $("#voiceBtnLabel");
    const status = $("#voiceStatus");
    if (!button || !label) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      button.classList.add("is-unavailable");
      label.textContent = "语音输入（请用系统浏览器打开）";
      return;
    }

    let recorder = null;
    let stream = null;
    let blobs = [];
    let mimeType = "";
    let busy = false;
    let dirty = false;
    let stopping = false;
    let baseText = "";

    function setListening(on) {
      isListening = on;
      button.classList.toggle("is-listening", on);
      button.setAttribute("aria-pressed", String(on));
      label.textContent = on ? "正在听…点我停止" : "语音输入";
    }

    function pickMime() {
      const list = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
      for (const type of list) {
        if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(type)) return type;
      }
      return "";
    }

    function formatOf(mime) {
      if (mime.indexOf("mp4") >= 0) return "m4a";
      if (mime.indexOf("ogg") >= 0) return "ogg";
      return "webm";
    }

    function applyText(text) {
      const input = $("#messageInput");
      if (!input || !text) return;
      input.value = (baseText ? baseText + "\n" : "") + text;
      updateCharCount();
    }

    async function transcribeFull() {
      const all = new Blob(blobs, { type: mimeType || "audio/webm" });
      const res = await fetch("/api/asr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audio: await blobToBase64(all), format: formatOf(mimeType) }),
      });
      const data = await res.json().catch(() => null);
      if (!data || data.status !== 0) throw new Error((data && data.msg) || "语音识别失败，请再说一遍");
      if (data.text) applyText(data.text);
      return data;
    }

    async function flush() {
      if (busy) {
        dirty = true;
        return;
      }
      busy = true;
      try {
        do {
          dirty = false;
          if (blobs.length) {
            try {
              await transcribeFull();
              if (status) status.textContent = "正在听…说完再点一下按钮。";
            } catch (error) {
              if (status) status.textContent = error.message || "有一段没听清，请大声一点再说。";
            }
          }
        } while (dirty);
        if (stopping) {
          setListening(false);
          stopping = false;
          if (status) status.textContent = "已经停止。可以核对一下文字，再点「开始 AI 识别」。";
        }
      } finally {
        busy = false;
        if (dirty) flush();
      }
    }

    button.addEventListener("click", async () => {
      if (isListening) {
        stopping = true;
        label.textContent = "正在停止…";
        try {
          if (recorder && recorder.state !== "inactive") recorder.stop();
        } catch (error) {
          /* 已停止 */
        }
        return;
      }
      if (stopping) return;
      blobs = [];
      dirty = false;
      baseText = ($("#messageInput") && $("#messageInput").value.trim()) || "";
      let mime = "";
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mime = pickMime();
        recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        mimeType = recorder.mimeType || mime || "audio/webm";
      } catch (error) {
        if (stream) stream.getTracks().forEach((track) => track.stop());
        stream = null;
        const message = "没有拿到麦克风权限，请在浏览器里允许后再试。";
        if (status) status.textContent = message;
        NY.showToast(message, "error");
        return;
      }
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size) {
          blobs.push(event.data);
          flush();
        }
      };
      recorder.onstop = () => {
        if (stream) stream.getTracks().forEach((track) => track.stop());
        stream = null;
        flush();
      };
      try {
        recorder.start(3000);
      } catch (error) {
        if (status) status.textContent = "语音输入暂时无法启动，请稍后再试。";
        if (stream) stream.getTracks().forEach((track) => track.stop());
        stream = null;
        return;
      }
      setListening(true);
      button.setAttribute("aria-pressed", "true");
      if (status) status.textContent = "请慢慢说，说完再点一下按钮。";
    });
  }

  function bindResultActions() {
    const card = $("#resultCard");
    if (!card) return;
    card.addEventListener("click", (event) => {
      const readButton = event.target.closest("[data-result-read]");
      if (readButton) {
        if (currentResult) NY.speakText(buildSpeechText(currentResult), readButton);
        return;
      }
      const shareButton = event.target.closest("[data-result-share]");
      if (shareButton) {
        if (currentResult) {
          NY.tellFamily({
            payload: buildSharePayload(currentResult),
            text: buildShareText(currentResult),
            title: "银龄无诈 · 反诈识别结果",
          });
        }
        return;
      }
      const againButton = event.target.closest("[data-result-again]");
      if (againButton) {
        const input = $("#messageInput");
        const section = $("#resultSection");
        if (section) section.hidden = true;
        if (input) {
          input.focus();
          input.scrollIntoView({
            behavior: NY.getSettings().reduceMotion ? "auto" : "smooth",
            block: "center",
          });
        }
      }
    });
  }
  function fileToCompressedBase64(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const max = 1440;
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        const scale = Math.min(1, max / Math.max(w, h));
        w = Math.max(1, Math.round(w * scale));
        h = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        resolve(dataUrl.slice(dataUrl.indexOf(",") + 1));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("图片打不开"));
      };
      img.src = url;
    });
  }

  // 图片识别：压缩后调 /api/analyze/image（SSE，事件和文本一致）
  async function analyzeImageFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type || "")) {
      NY.showToast("请选择一张图片，截图或照片都可以。", "warm");
      return;
    }
    setInputError("");
    setAnalyzing(true);
    const status = $("#analysisStatus");
    const streamDom = $("#streamResult");
    if (status) status.textContent = "正在看这张图片，请稍候…";
    if (streamDom) streamDom.textContent = "";
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);
    try {
      const image = await fileToCompressedBase64(file);
      const res = await fetch("/api/analyze/image", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error("后端接口异常 " + res.status);
      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      let aiRaw = null;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let match;
        while ((match = buffer.match(/\r?\n\r?\n/)) !== null) {
          const frame = buffer.slice(0, match.index).trim();
          buffer = buffer.slice(match.index + match[0].length);
          if (!frame.startsWith("data:")) continue;
          let evt;
          try { evt = JSON.parse(frame.slice(5).trim()); } catch (error) { continue; }
          if (evt.type === "hint" && streamDom) streamDom.textContent += evt.text;
          else if (evt.type === "result") aiRaw = evt.detail;
          else if (evt.type === "fallback") aiRaw = null;
        }
      }
      if (!aiRaw) throw new Error("AI 没有返回可用结果");
      const label = file.name ? "【图片】" + file.name : "【图片】";
      const ocrText = String(aiRaw.text || "").trim();
      const result = adaptAiResult(aiRaw, ocrText || label);
      result.fromImage = true;
      result.imageName = label;
      currentResult = result;
      renderResult(result);
      saveHistory(result);
      renderHistory();
      if (status) status.textContent = `图片识别完成，结果是${result.label}，风险评分 ${result.score} 分。`;
      if (streamDom) streamDom.textContent = "";
      const section = $("#resultSection");
      if (section) {
        section.hidden = false;
        window.setTimeout(() => {
          const heading = $("#resultHeading");
          if (heading) heading.focus({ preventScroll: true });
          section.scrollIntoView({ behavior: NY.getSettings().reduceMotion ? "auto" : "smooth", block: "start" });
        }, 60);
      }
      speakResultSummary(result);
    } catch (err) {
      console.error(err);
      if (status) status.textContent = "图片识别没有成功。";
      NY.showToast("图片没有识别出来，可以换成文字粘贴再试一次。", "error");
    } finally {
      window.clearTimeout(timeoutId);
      if (streamDom) streamDom.textContent = "";
      setAnalyzing(false);
    }
  }

  function init() {
    const input = $("#messageInput");
    const analyzeBtn = $("#analyzeBtn");
    const clearBtn = $("#clearInputBtn");
    const readBtn = $("#readInputBtn");
    const pasteBtn = $("#pasteInputBtn");
    const chips = $("#exampleChips");
    const historyList = $("#historyList");
    const clearHistory = $("#clearHistoryBtn");
    const status = $("#analysisStatus");
    const imageInput = $("#imageInput");
    const imageBtn = $("#imageInputBtn");
    if (imageBtn && imageInput) {
      imageBtn.addEventListener("click", () => imageInput.click());
      imageInput.addEventListener("change", () => {
        const file = imageInput.files && imageInput.files[0];
        if (file) analyzeImageFile(file);
        imageInput.value = "";
      });
    }

    // 预加载播报音频：点下去就能出声，不等网络。
    ["recognizing", "high", "medium", "low"].forEach((name) => {
      NY.preloadVoice(`/assets/voice/${name}.mp3`);
    });

    input.addEventListener("input", updateCharCount);
    input.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        analyzeNow();
      }
    });
    analyzeBtn.addEventListener("click", analyzeNow);
    clearBtn.addEventListener("click", clearInput);
    readBtn.addEventListener("click", () => {
      const text = input.value.trim();
      if (!text) {
        NY.showToast("还没有可以朗读的内容。", "warm");
        return;
      }
      NY.speakText(text, readBtn);
    });
    pasteBtn.addEventListener("click", async () => {
      if (!navigator.clipboard || typeof navigator.clipboard.readText !== "function") {
        NY.showToast("这个浏览器不能直接读取剪贴板。请长按输入框，选择“粘贴”。", "warm");
        return;
      }
      try {
        const clipboardText = (await navigator.clipboard.readText()).trim();
        if (!clipboardText) {
          NY.showToast("剪贴板里没有文字，请先复制要识别的内容。", "warm");
          return;
        }
        input.value = input.value.trim()
          ? `${input.value.trim()}\n${clipboardText}`
          : clipboardText;
        updateCharCount();
        setInputError("");
        const status = $("#analysisStatus");
        if (status) status.textContent = "已经从剪贴板粘贴内容，可以开始识别。";
        NY.showToast("已经粘贴好了，点“开始 AI 识别”试试。", "warm");
      } catch (error) {
        NY.showToast("浏览器没有允许读取剪贴板。请长按输入框，选择“粘贴”。", "warm");
      }
    });
    chips.addEventListener("click", (event) => {
      const button = event.target.closest("[data-sample]");
      if (button) fillSample(button.dataset.sample);
    });
    historyList.addEventListener("click", (event) => {
      const item = event.target.closest("[data-history-index]");
      if (item) loadHistoryItem(Number(item.dataset.historyIndex));
    });
    const originalClearLabel = clearHistory.innerHTML;
    clearHistory.addEventListener("click", () => {
      if (!clearHistoryArmed) {
        clearHistoryArmed = true;
        clearHistory.innerHTML = `<span data-icon="alert-circle"></span>再点一次确认清空`;
        NY.icons(clearHistory);
        NY.showToast("再点一次，就会清空所有识别记录。", "warm");
        clearHistoryTimer = window.setTimeout(() => {
          clearHistoryArmed = false;
          clearHistory.innerHTML = originalClearLabel;
          NY.icons(clearHistory);
        }, 5000);
        return;
      }
      window.clearTimeout(clearHistoryTimer);
      clearHistoryArmed = false;
      clearHistory.innerHTML = originalClearLabel;
      NY.icons(clearHistory);
      NY.writeJSON(HISTORY_KEY, []);
      renderHistory();
      NY.showToast("识别记录已清空");
    });
    bindResultActions();
    initVoiceInput();
    renderHistory();
    updateCharCount();
    const demoKey = new URLSearchParams(window.location.search).get("demo");
    if (demoKey && SAMPLES[demoKey]) {
      input.value = SAMPLES[demoKey];
      updateCharCount();
      window.setTimeout(analyzeNow, 320);
    }
    // 首页三条输入路径带 ?mode=voice|image|text 进来：滚到对应入口并提示
    const mode = new URLSearchParams(window.location.search).get("mode");
    const modeTarget = mode === "voice" ? $("#voiceInputBtn") : mode === "image" ? imageBtn : mode === "text" ? input : null;
    if (modeTarget) {
      modeTarget.classList.add("is-hinted");
      window.setTimeout(() => {
        modeTarget.scrollIntoView({ behavior: NY.getSettings().reduceMotion ? "auto" : "smooth", block: "center" });
        if (mode === "text") modeTarget.focus({ preventScroll: true });
      }, 200);
    }
  }
  document.addEventListener("DOMContentLoaded", init);
})();