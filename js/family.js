/* =========================================================
   帮爸妈看 · 在外子女上传识别与电话转述
   复用 /api/analyze、/api/analyze/image 与 FraudAdapter
   ========================================================= */
(function () {
  "use strict";
  const NY = window.YinLing;
  const Adapter = window.FraudAdapter;
  const RISK_ICONS = { high: "alert", medium: "alert-circle", low: "check-circle", none: "check-circle" };
  const SAMPLES = {
    authority: "我是市公安局民警，您的银行卡涉嫌洗钱，请立即将存款转入安全账户接受资金清查，否则将冻结账户。这件事要保密，不要告诉家人，也别挂电话。",
    property: "【物业缴费通知】各位业主，本月物业费请通过小区官方公众号缴纳，工作人员不会索要银行卡密码或短信验证码，如有疑问请拨打物业前台电话核实。",
    safe: "张老师您好，明天上午九点社区活动中心有一场健康讲座，讲怎么科学控制血压。您有空就来，不用带东西，也不收费。",
  };
  let currentResult = null;
  let busy = false;

  function $(selector) { return document.querySelector(selector); }

  function setBusy(value) {
    busy = value;
    const button = $("#familyAnalyzeBtn");
    if (button) {
      button.disabled = value;
      button.classList.toggle("is-loading", value);
      button.setAttribute("aria-busy", String(value));
      const strong = button.querySelector("strong");
      const small = button.querySelector("small");
      if (strong) strong.textContent = value ? "正在识别…" : "开始识别这段内容";
      if (small) small.textContent = value ? "请稍等几秒钟" : "大约需要几秒钟";
    }
  }

  function setError(message) {
    const error = $("#familyInputError");
    if (!error) return;
    error.textContent = message || "";
    error.hidden = !message;
  }

  function setStatus(message) {
    const status = $("#familyStatus");
    if (status) status.textContent = message;
  }

  function readSse(res, streamDom) {
    return new Promise((resolve, reject) => {
      if (!res.body || typeof res.body.getReader !== "function") {
        reject(new Error("浏览器不支持流式读取"));
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 15000);
      let buffer = "";
      let aiRaw = null;
      let dotTimer = null;

      if (streamDom) {
        dotTimer = window.setInterval(() => { streamDom.textContent += "·"; }, 300);
      }
      const finish = (fn, value) => {
        window.clearTimeout(timer);
        if (dotTimer) window.clearInterval(dotTimer);
        if (streamDom) streamDom.textContent = "";
        fn(value);
      };
      controller.signal.addEventListener("abort", () => {
        try { reader.cancel(); } catch (error) { /* 已断开 */ }
        finish(reject, new Error("识别超时"));
      });

      (async () => {
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (dotTimer) {
              window.clearInterval(dotTimer);
              dotTimer = null;
              if (streamDom) streamDom.textContent = "";
            }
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
          finish(resolve, aiRaw);
        } catch (error) {
          finish(reject, error);
        }
      })();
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

  function fallbackLocal(text) {
    if (!window.FraudEngine) return null;
    try {
      const local = window.FraudEngine.analyze(text);
      if (local && local.valid) {
        local.engine = "local";
        local.source = "local";
        return local;
      }
    } catch (error) { /* 本地规则不可用 */ }
    return null;
  }

  async function analyzeText() {
    const input = $("#familyTextInput");
    const text = (input && input.value.trim()) || "";
    if (text.length < 6) {
      setError("再多粘贴一点吧，至少需要 6 个字才能判断。");
      if (input) input.focus();
      NY.showToast("内容太短了，请再多粘贴一点。", "warm");
      return;
    }
    setError("");
    setBusy(true);
    setStatus("正在识别爸妈发来的内容，请稍候…");
    const streamDom = $("#familyStream");
    if (streamDom) streamDom.textContent = "";
    try {
      if (navigator.onLine === false) throw new Error("当前没有网络");
      const res = await fetch("/api/analyze", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error("后端接口异常 " + res.status);
      const aiRaw = await readSse(res, streamDom);
      if (!aiRaw) throw new Error("AI 没有返回可用结果");
      const result = Adapter.adaptAiResult(aiRaw, text);
      showResult(result, `识别完成，结果是${result.label}，风险评分 ${result.score} 分。`);
    } catch (error) {
      console.error(error);
      const local = fallbackLocal(text);
      if (local) {
        showResult(local, `AI 暂不可用，已用本地规则判断，结果${local.label}。`);
        NY.showToast("AI 暂不可用，已用本地规则判断", "warm");
      } else {
        setStatus("识别没有成功，请再试一次，或改用上传截图。");
        NY.showToast("识别时出了一点小问题，请再试一次。", "error");
      }
    } finally {
      setBusy(false);
      if (streamDom) streamDom.textContent = "";
    }
  }

  async function analyzeImageFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type || "")) {
      NY.showToast("请选择一张图片，截图或照片都可以。", "warm");
      return;
    }
    setError("");
    setBusy(true);
    setStatus("正在看这张截图，请稍候…");
    const streamDom = $("#familyStream");
    if (streamDom) streamDom.textContent = "";
    try {
      const image = await fileToCompressedBase64(file);
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 15000);
      let res;
      try {
        res = await fetch("/api/analyze/image", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image }),
          signal: controller.signal,
        });
      } finally {
        window.clearTimeout(timer);
      }
      if (!res.ok) throw new Error("后端接口异常 " + res.status);
      const aiRaw = await readSse(res, streamDom);
      if (!aiRaw) throw new Error("AI 没有返回可用结果");
      const ocrText = String(aiRaw.text || "").trim();
      const label = file.name ? "【图片】" + file.name : "【图片】";
      const result = Adapter.adaptAiResult(aiRaw, ocrText || label);
      result.fromImage = true;
      result.imageName = label;
      showResult(result, `图片识别完成，结果是${result.label}，风险评分 ${result.score} 分。`);
    } catch (error) {
      console.error(error);
      setStatus("图片识别没有成功。可以换一张清楚一点的截图，或把文字粘贴进来。");
      NY.showToast("图片没有识别出来，可以换成文字粘贴再试一次。", "error");
    } finally {
      setBusy(false);
      if (streamDom) streamDom.textContent = "";
    }
  }

  function showResult(result, statusText) {
    currentResult = result;
    const card = $("#familyResultCard");
    if (!card) return;
    const calm = result.level === "low" || result.level === "none";
    const isLocal = result.engine === "local";
    const escape = Adapter.escapeHTML;
    const severityText = { high: "高度可疑", medium: "值得留意", low: "安心依据" };
    const verdictText = calm
      ? "暂时没发现明显问题，可以先让爸妈放心。"
      : "这条消息不太对劲，先让爸妈停手别操作。";
    const findingsHtml = result.findings.length
      ? result.findings.map((finding) => {
          const severity = calm ? "low" : (finding.severity || "high");
          const icon = calm ? "check-circle" : (finding.icon || "alert");
          return `
          <article class="finding-card finding-${severity}">
            <span class="finding-card-icon"><span data-icon="${icon}"></span></span>
            <div class="finding-card-content">
              <div class="finding-title-row"><h4>${escape(finding.title)}</h4></div>
            </div>
          </article>`;
        }).join("")
      : `<div class="safe-finding-panel"><span class="safe-finding-icon"><span data-icon="shield-check"></span></span>
           <div><h4>没有发现常见的诈骗话术</h4><p>仍请确认对方身份，不要因为「看起来正常」就转账。</p></div>
         </div>`;
    const actionsHtml = (result.actions || []).map((action, index) =>
      `<li><span class="action-number">${index + 1}</span><p>${escape(action)}</p></li>`).join("");
    const relayScript = Adapter.buildRelayScript(result);
    const relayReply = Adapter.buildRelayReply(result);
    const marked = Adapter.buildMarkedHTML(result.text, result.highlights);
    const hasHighlights = result.highlights && result.highlights.length > 0;
    const reviewTitle = result.fromImage ? "图片里读到的文字" : (hasHighlights ? "原文里对应的可疑语句" : "再看一眼原文");
    const reviewHint = result.fromImage ? (result.text ? "请核对有没有读错" : "没有读到文字")
      : (hasHighlights ? "共标记 " + result.highlights.length + " 处" : "已显示原文");
    const reviewLegend = hasHighlights
      ? `<div class="marked-legend"><span class="legend-mark"></span>带底色的文字是依据中定位到的可疑内容</div>`
      : `<div class="marked-legend safe"><span data-icon="${calm ? "check-circle" : "info"}"></span>${
          calm ? "未发现需要特别标记的语句，这条暂时没有要标出的可疑内容"
            : (result.findings.length ? "当前版本未能在原文中定位到对应语句，请对照上面的依据自行核对" : "未发现需要特别标记的语句")
        }</div>`;

    card.innerHTML = `
      <div class="result-summary risk-${result.level}" style="--score:${result.score}">
        <div class="result-gauge" role="img" aria-label="风险评分 ${result.score} 分，满分 100 分，${result.label}">
          <div class="gauge-inner"><strong>${result.score}</strong><span>风险分</span></div>
        </div>
        <div class="result-intro">
          <div class="result-label-row">
            <span class="risk-badge risk-${result.level}">
              <span data-icon="${RISK_ICONS[result.level] || "info"}"></span>${result.label}
            </span>
            <span class="result-complete${isLocal ? " is-local" : ""}">
              <span data-icon="${isLocal ? "info" : "check-circle"}"></span>${isLocal ? "本地规则判断" : "AI 分析完成"}
            </span>
          </div>
          <h2 class="result-heading" id="familyResultHeading" tabindex="-1">${escape(result.headline)}</h2>
          <div class="family-result-actions">
            <button class="btn btn-secondary btn-sm" type="button" data-family-read>
              <span class="btn-icon" data-icon="volume"></span>读给我听
            </button>
            <button class="btn btn-ghost btn-sm" type="button" data-family-reset>
              <span class="btn-icon" data-icon="refresh"></span>再帮看一条
            </button>
          </div>
        </div>
      </div>

      <div class="verdict-panel verdict-${result.level}">
        <p class="verdict-main"><span class="verdict-mark" aria-hidden="true">${calm ? "✓" : "!"}</span><span>${verdictText}</span></p>
        <p class="verdict-sub">${calm ? "只要涉及转账、要密码，仍请和爸妈确认对方身份。" : "把下面的转述稿念给爸妈，或直接打 96110 一起核实。"}</p>
      </div>

      <section class="relay-card" aria-labelledby="relayTitle">
        <div class="relay-card-head">
          <h3 id="relayTitle"><span data-icon="phone-call"></span>电话转述稿</h3>
          <span class="risk-badge risk-${result.level}">${result.label} · ${result.score} 分</span>
        </div>
        <p class="relay-card-note">打电话时照着念就行，也可以点「朗读」先听一遍，再转成语音发给爸妈。</p>
        <div class="relay-script" id="relayScript">${escape(relayScript)}</div>
        <div class="relay-actions">
          <button class="btn btn-primary btn-sm" type="button" data-relay-copy>
            <span class="btn-icon" data-icon="copy"></span>复制转述稿
          </button>
          <button class="btn btn-secondary btn-sm" type="button" data-relay-speak>
            <span class="btn-icon" data-icon="volume"></span>朗读转述稿
          </button>
          <button class="btn btn-secondary btn-sm" type="button" data-relay-send>
            <span class="btn-icon" data-icon="send"></span>发短信给爸妈
          </button>
        </div>
      </section>

      <div class="relay-reply">
        <div class="relay-reply-head">
          <span><span data-icon="message"></span>发给爸妈的简短回复</span>
          <button class="btn btn-ghost btn-sm" type="button" data-reply-copy>
            <span class="btn-icon" data-icon="copy"></span>复制
          </button>
        </div>
        <p class="relay-reply-text" id="relayReply">${escape(relayReply)}</p>
      </div>

      <div class="result-mantra">
        <span class="result-mantra-icon"><span data-icon="shield-check"></span></span>
        <p><span>记住一句话</span><strong>${escape(result.mantra)}</strong></p>
      </div>

      <div class="result-columns">
        <aside class="actions-column">
          <div class="actions-panel">
            <div class="actions-head">
              <span class="result-step">02</span>
              <div><h3>现在请这样做</h3><p>先做眼前这几步，再和爸妈通话。</p></div>
            </div>
            <ol class="action-steps">${actionsHtml}</ol>
            <div class="hotline-card">
              <div class="hotline-copy">
                <span class="hotline-icon"><span data-icon="phone-call"></span></span>
                <div><strong>96110 反诈专线</strong><span>免费接听，可帮您一起判断</span></div>
              </div>
              <a class="hotline-call" href="tel:96110" aria-label="拨打 96110 反诈专线">拨打</a>
            </div>
            <p class="actions-note"><span data-icon="info"></span>如果爸妈已经转账，请立即拨打 110 报警，并联系银行止付。</p>
          </div>
        </aside>
        <div class="findings-column">
          <div class="findings-panel">
            <div class="findings-head">
              <span class="result-step">01</span>
              <div>
                <h3>${calm ? "为什么这样判断" : (isLocal ? "本地规则发现的可疑点" : "AI 发现的可疑点")}</h3>
                <p>${calm ? "下面是判断的依据，不是可疑点。" : `一共发现 ${result.findings.length} 处，按重要程度排列。`}</p>
              </div>
            </div>
            <div class="findings-list">${findingsHtml}</div>
          </div>
          <details class="source-review"${result.level === "high" ? " open" : ""}>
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

    const section = $("#familyResultSection");
    if (section) {
      section.hidden = false;
      window.setTimeout(() => {
        const heading = $("#familyResultHeading");
        if (heading) heading.focus({ preventScroll: true });
        section.scrollIntoView({
          behavior: NY.getSettings().reduceMotion ? "auto" : "smooth",
          block: "start",
        });
      }, 60);
    }
    setStatus(statusText || "识别完成。请把转述稿念给爸妈听。");
  }

  function bindEvents() {
    const imageBtn = $("#familyImageBtn");
    const imageInput = $("#familyImageInput");
    if (imageBtn && imageInput) {
      imageBtn.addEventListener("click", () => imageInput.click());
      imageInput.addEventListener("change", () => {
        const file = imageInput.files && imageInput.files[0];
        if (file) analyzeImageFile(file);
        imageInput.value = "";
      });
    }
    const input = $("#familyTextInput");
    if (input) {
      input.addEventListener("input", () => {
        const count = $("#familyCharCount");
        if (count) count.textContent = `${input.value.length} / 4000 字`;
      });
    }
    const analyzeBtn = $("#familyAnalyzeBtn");
    if (analyzeBtn) analyzeBtn.addEventListener("click", analyzeText);
    const clearBtn = $("#familyClearBtn");
    if (clearBtn) clearBtn.addEventListener("click", () => {
      if (input) {
        input.value = "";
        const count = $("#familyCharCount");
        if (count) count.textContent = "0 / 4000 字";
        input.focus();
      }
      setError("");
      const section = $("#familyResultSection");
      if (section) section.hidden = true;
      setStatus("输入内容已清空，可以上传新截图或粘贴新内容。");
    });
    const pasteBtn = $("#familyPasteBtn");
    if (pasteBtn) pasteBtn.addEventListener("click", async () => {
      if (!navigator.clipboard || typeof navigator.clipboard.readText !== "function") {
        NY.showToast("这个浏览器不能直接读取剪贴板，请长按输入框选择「粘贴」。", "warm");
        return;
      }
      try {
        const value = (await navigator.clipboard.readText()).trim();
        if (!value) {
          NY.showToast("剪贴板里没有文字，请先复制爸妈发来的内容。", "warm");
          return;
        }
        if (input) {
          input.value = input.value.trim() ? `${input.value.trim()}\n${value}` : value;
          const count = $("#familyCharCount");
          if (count) count.textContent = `${input.value.length} / 4000 字`;
        }
        setError("");
        setStatus("已经粘贴好了，点「开始识别这段内容」就行。");
      } catch (error) {
        NY.showToast("浏览器没有允许读取剪贴板，请长按输入框选择「粘贴」。", "warm");
      }
    });

    const card = $("#familyResultCard");
    if (card) card.addEventListener("click", async (event) => {
      if (!currentResult) return;
      if (event.target.closest("[data-family-read]")) {
        NY.speakText(Adapter.buildSpeechText(currentResult), event.target.closest("[data-family-read]"));
        return;
      }
      if (event.target.closest("[data-family-reset]")) {
        const section = $("#familyResultSection");
        if (section) section.hidden = true;
        if (input) input.focus();
        window.scrollTo({ top: 0, behavior: NY.getSettings().reduceMotion ? "auto" : "smooth" });
        return;
      }
      if (event.target.closest("[data-relay-copy]")) {
        await NY.copyText(Adapter.buildRelayScript(currentResult));
        return;
      }
      if (event.target.closest("[data-relay-speak]")) {
        NY.speakText(Adapter.buildRelayScript(currentResult), event.target.closest("[data-relay-speak]"));
        return;
      }
      if (event.target.closest("[data-relay-send]")) {
        NY.tellFamily({
          text: Adapter.buildRelayReply(currentResult),
          title: "银龄无诈 · 发给爸妈的回复",
        });
        return;
      }
      if (event.target.closest("[data-reply-copy]")) {
        await NY.copyText(Adapter.buildRelayReply(currentResult));
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (!NY || !Adapter) return;
    bindEvents();
    const demo = new URLSearchParams(window.location.search).get("demo");
    const input = $("#familyTextInput");
    if (demo && SAMPLES[demo] && input) {
      input.value = SAMPLES[demo];
      const count = $("#familyCharCount");
      if (count) count.textContent = `${input.value.length} / 4000 字`;
      window.setTimeout(analyzeText, 300);
    }
  });
})();
