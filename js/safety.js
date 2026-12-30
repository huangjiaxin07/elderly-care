/* =========================================================
   手机安全小课堂：六节按长辈真实困难编写的课程
   ========================================================= */

(function () {
  "use strict";

  const NY = window.YinLing;
  const COMPLETED_KEY = "yinling.safetyLearning.v1";

  const LESSONS = [
    {
      id: "gongjianfa",
      icon: "siren",
      tone: "clay",
      duration: "5 分钟",
      level: "防冒充",
      title: "冒充公检法诈骗",
      summary: "自称公安、检察院、法院，要您转账自证清白，都是骗局。",
      video: {
        src: "/assets/safety/lesson-1.mp4",
        poster: "/assets/safety/lesson-1-poster.png",
        title: "冒充公检法诈骗（讲解视频）",
        caption: "约 30 秒的讲解视频：记住「真公安不会电话办案，也没有安全账户」。看完再照着下面一步一步做。",
      },
      scene: "接到陌生电话，对方自称「公安民警」「检察官」，说您的银行卡涉嫌洗钱，要您把钱转到「安全账户」接受资金清查，还让您保密、别挂电话。",
      steps: [
        "先挂断。公安、检察院、法院不会打电话让您转账，也没有「安全账户」。",
        "不要转账，也不要告诉对方银行卡号、密码和短信验证码，更不要下载对方发来的 App。",
        "不要回拨对方给的号码。想核实，自己拨 96110，或到附近的派出所当面问。",
        "如果已经转了钱，马上打 110 报警，并联系银行止付。",
      ],
      tabs: [
        {
          label: "接到这样的电话",
          steps: [
            "不按对方说的做：不转账、不点链接、不下载 App。",
            "挂断后告诉家人，一起商量。",
            "拿不准就拨 96110 反诈专线问一问。",
          ],
        },
        {
          label: "已经转钱了",
          steps: [
            "马上拨打 110 报警，说清转账时间、金额和对方账号。",
            "立即联系银行客服，申请止付。",
            "把聊天记录、转账凭证保存好，交给警察。",
          ],
        },
      ],
      dont: [
        "不要相信「保密」「不能告诉家人」，这正是骗子要您做的。",
        "不要点对方发来的「通缉令」「办案链接」。",
        "不要给陌生人看手机屏幕，也不要共享屏幕。",
      ],
      tip: "真公安不会电话办案，更没有「安全账户」；一提转账，先挂断打 96110。",
    },
    {
      id: "kefu-tuikuan",
      icon: "message",
      tone: "red",
      duration: "5 分钟",
      level: "防退款",
      title: "冒充客服退款诈骗",
      summary: "「快递丢了，双倍理赔」「商品有问题，要退款」——先别点链接。",
      video: {
        src: "/assets/safety/lesson-2.mp4",
        poster: "/assets/safety/lesson-2-poster.png",
        title: "冒充客服退款诈骗（讲解视频）",
        caption: "约 30 秒的讲解视频：退款理赔不用先转账，也不用给验证码。",
      },
      scene: "有人说自己是快递公司或网店客服，说您的快递丢了、商品有质量问题，要给您「双倍理赔」「退款」，让您点链接、加微信，或者要您的银行卡号和验证码。",
      steps: [
        "先别点链接，也别加对方微信。",
        "打开买东西的官方 App，在订单里找官方客服问清楚。",
        "正规退款会原路退回，不会让您先转账，也不会要银行卡密码和验证码。",
        "拿不准，打 96110，或让孩子帮您看看。",
      ],
      tabs: [
        {
          label: "快递说丢了",
          steps: [
            "打开快递公司的官方小程序，输入运单号查一查。",
            "没有查到这个包裹，就不要理会。",
            "记住：正规理赔不会让您先转钱。",
          ],
        },
        {
          label: "商品要退款",
          steps: [
            "打开购物 App，在订单里点官方客服。",
            "退款会原路退回，不需要提供验证码。",
            "离开官方 App 的，都不要相信。",
          ],
        },
      ],
      dont: [
        "不要点短信里的陌生链接。",
        "不要把银行卡号、密码、短信验证码告诉别人。",
        "不要为了「退款」先给对方转钱。",
      ],
      tip: "退款理赔不用先转账，也不用给验证码；有疑问，去官方 App 里查。",
    },
    {
      id: "yanglao-licai",
      icon: "wallet",
      tone: "green",
      duration: "5 分钟",
      level: "防理财",
      title: "养老理财诈骗",
      summary: "「高收益、保本、稳赚不赔」的养老投资，多半是骗局。",
      video: {
        src: "/assets/safety/lesson-3.mp4",
        poster: "/assets/safety/lesson-3-poster.png",
        title: "养老理财诈骗（讲解视频）",
        caption: "约 30 秒的讲解视频：天上不会掉馅饼，稳赚不赔是陷阱。",
      },
      scene: "有人邀请您去听「养老理财讲座」、领免费鸡蛋，推荐「养老项目」「养老公寓」投资，说一年能赚很多，还保证「稳赚不赔、保本保息」。",
      steps: [
        "先别交钱。「高收益、保本、稳赚不赔」的，多半是骗局。",
        "查一查有没有正规金融机构的牌照，不懂就让孩子帮您看看。",
        "正规理财不会让您把钱转到个人账户。",
        "已经交了钱，马上打 110 报警。",
      ],
      tabs: [
        {
          label: "遇到高收益推荐",
          steps: [
            "不轻信「保本高收益」，收益越高，风险越大。",
            "先和家人商量，不要当场交钱。",
            "拿不准可以打 96110 问问。",
          ],
        },
        {
          label: "已经投资了",
          steps: [
            "马上停止继续投钱。",
            "保存合同、转账记录和聊天记录。",
            "拨打 110 报警，并联系银行止付。",
          ],
        },
      ],
      dont: [
        "不要轻信“免费领鸡蛋”“免费旅游”等小恩小惠。",
        "不要把钱转到个人账户或陌生 App 里。",
        "不要相信“熟人介绍稳赚不赔”。",
      ],
      tip: "天上不会掉馅饼，稳赚不赔是陷阱；投资前先和家人商量。",
    },
    {
      id: "shuren-jieqian",
      icon: "users",
      tone: "blue",
      duration: "5 分钟",
      level: "防冒充",
      title: "熟人冒充借钱诈骗",
      summary: "微信里的「熟人」要借钱，先打电话确认是不是本人。",
      video: {
        src: "/assets/safety/lesson-4.mp4",
        poster: "/assets/safety/lesson-4-poster.png",
        title: "熟人冒充借钱诈骗（讲解视频）",
        caption: "约 30 秒的讲解视频：熟人借钱，也要先打个电话问一句。",
      },
      scene: "微信里突然有个「亲戚」「老同事」说换号了，要您转一笔钱应急。头像和说话的语气都很像熟人，其实是骗子冒充的。",
      steps: [
        "先别转钱，也别急着回复。",
        "用原来存的电话号码打过去，听听是不是本人。",
        "可以视频通话，或问一个只有熟人才知道的事。",
        "确认不了，就告诉家人，一起商量。",
      ],
      tabs: [
        {
          label: "微信上有人借钱",
          steps: [
            "不要只凭头像和名字相信对方。",
            "用原来的号码打电话核实。",
            "对方催得越急，越要多问一句。",
          ],
        },
        {
          label: "已经转钱了",
          steps: [
            "马上拨打 110 报警。",
            "联系银行申请止付。",
            "保存聊天记录和转账凭证。",
          ],
        },
      ],
      dont: [
        "不要只凭微信头像和语音就相信对方。",
        "不要因为「急用钱」「不要告诉别人」就马上转账。",
        "不要点对方发来的收款链接或二维码。",
      ],
      tip: "熟人借钱，也要先用原来的号码打个电话问清楚。",
    },
    {
      id: "yibao-renyuan",
      icon: "id-card",
      tone: "gold",
      duration: "5 分钟",
      level: "防医保",
      title: "冒充医保工作人员诈骗",
      summary: "「医保卡违规套现」「账户异常」要您转钱、点链接——都是骗局。",
      video: {
        src: "/assets/safety/lesson-5.mp4",
        poster: "/assets/safety/lesson-5-poster.png",
        title: "冒充医保工作人员诈骗（讲解视频）",
        caption: "约 30 秒的讲解视频：医保有问题，打的电话自己查，不要点陌生链接。",
      },
      officialGuide: {
        url: "https://fuwu.nhsa.gov.cn/nationalHallSt/#/personLogin",
        domain: "fuwu.nhsa.gov.cn",
        label: "前往国家医保服务平台官方登录页",
        notice: "将离开银龄无诈，进入官方网址 fuwu.nhsa.gov.cn。银龄无诈不会获取或保存您的账号、密码和人脸信息。",
        screenshot: "/assets/guides/nhsa-login.png?v=20261230a",
        screenshotAlt: "国家医保服务平台个人登录页示例截图",
      },
      scene: "接到电话或短信，对方自称医保局工作人员，说您的医保卡被违规使用、涉嫌洗钱，要您把钱转到「安全账户」，或者点击链接办理。",
      steps: [
        "先挂断，不要按对方说的做。",
        "自己拨打医保服务热线 12393，或带上证件到医保大厅问。",
        "不要点对方发来的链接，也不要透露短信验证码。",
        "已经转了钱，马上打 110 报警。",
      ],
      tabs: [
        {
          label: "接到这样的电话",
          steps: [
            "不转账、不点链接、不提供验证码。",
            "挂断后，自己查官方电话再打过去。",
            "拿不准就问家人或拨 96110。",
          ],
        },
        {
          label: "查医保余额",
          steps: [
            "用「国家医保服务平台」官方 App。",
            "或在微信、支付宝里搜索「医保电子凭证」。",
            "认准官方入口，不点陌生人发的链接。",
          ],
        },
      ],
      dont: [
        "不要相信「医保卡被冻结」「不配合就追责」的吓唬。",
        "不要把身份证号、银行卡号、验证码告诉对方。",
        "不要点陌生链接或扫码「认证」。",
      ],
      tip: "医保有问题，自己打 12393 或去医保大厅问，不要点陌生链接。",
    },
    {
      id: "ai-huanlian",
      icon: "video",
      tone: "plum",
      duration: "5 分钟",
      level: "防换脸",
      title: "AI换脸视频诈骗",
      summary: "视频里的脸和声音，也可能是 AI 合成的；转账前要多核实。",
      video: {
        src: "/assets/safety/lesson-6.mp4",
        poster: "/assets/safety/lesson-6-poster.png",
        title: "AI换脸视频诈骗（讲解视频）",
        caption: "约 30 秒的讲解视频：转账前，多问一句、多打一个电话。",
      },
      scene: "视频通话里，对方的脸和声音都像您认识的人，张口就借钱，或者让您帮忙转账。这可能是用 AI 换脸、模仿声音假冒的。",
      steps: [
        "先挂断，别急着转账。",
        "用原来存的号码打回去，确认是不是本人。",
        "问一个只有熟人才知道的事，或让家人一起确认。",
        "已经转钱，马上打 110 报警。",
      ],
      tabs: [
        {
          label: "视频里是熟人",
          steps: [
            "不要只凭脸和声音就相信。",
            "挂断后，用原来的号码打回去。",
            "转账前，先问家人。",
          ],
        },
        {
          label: "已经转钱了",
          steps: [
            "马上拨打 110 报警。",
            "联系银行申请止付。",
            "保存视频、聊天记录和转账凭证。",
          ],
        },
      ],
      dont: [
        "不要相信「看着像熟人、听着像熟人」就一定是本人。",
        "不要在视频里给对方看身份证、银行卡或验证码。",
        "不要因为对方催得急就直接转账。",
      ],
      tip: "视频里的脸和声音也可能是假的；转账前，多问一句、多打一个电话。",
    },
  ];


  const state = {
    currentLesson: null,
    activeTabs: {},
  };

  function $(selector) {
    return document.querySelector(selector);
  }

  function getCompleted() {
    const data = NY.getJSON(COMPLETED_KEY, []);
    if (!Array.isArray(data)) return [];
    return data.filter((id) => LESSONS.some((lesson) => lesson.id === id));
  }

  function isCompleted(id) {
    return getCompleted().includes(id);
  }

  function renderLessons() {
    const grid = $("#safetyLessonGrid");
    if (!grid) return;
    const completed = getCompleted();

    grid.setAttribute("aria-busy", "false");
    grid.innerHTML = LESSONS.map((lesson, index) => {
      const done = completed.includes(lesson.id);
      return `
        <button class="learn-card${done ? " is-complete" : ""}" type="button" data-safety-lesson="${lesson.id}" aria-label="${done ? "复习" : "学习"}课程：${lesson.title}">
          <span class="learn-cover cover-tone-${lesson.tone}">
            <span class="learn-cover-number">${String(index + 1).padStart(2, "0")}</span>
            <span class="learn-cover-icon"><span data-icon="${lesson.icon}"></span></span>
            <span class="learn-cover-label">${lesson.level}</span>
            ${done ? '<span class="learn-complete-badge"><span data-icon="check"></span>已学会</span>' : ""}
          </span>
          <span class="learn-card-body">
            <span class="learn-meta">
              <span><span data-icon="clock"></span>${lesson.duration}</span>
              <span>·</span>
              <span>手机安全课</span>
            </span>
            <h3>${lesson.title}</h3>
            <p>${lesson.summary}</p>
            <span class="learn-card-footer">
              ${done ? "再复习一遍" : "开始学习"}
              <span data-icon="arrow-right"></span>
            </span>
          </span>
        </button>`;
    }).join("");
    NY.icons(grid);
  }

  function updateProgress() {
    const completed = getCompleted();
    const total = LESSONS.length;
    const count = completed.length;
    const percent = Math.round((count / total) * 100);
    const ring = $("#progressRing");
    const countNode = $("#completedCount");
    const headline = $("#progressHeadline");
    const sub = $("#progressSub");
    const continueBtn = $("#continueLearning");

    if (ring) {
      ring.style.setProperty("--progress", String(percent));
      ring.setAttribute("aria-label", `已完成 ${count} 节课，共 ${total} 节`);
    }
    if (countNode) countNode.textContent = String(count);

    if (count === 0) {
      if (headline) headline.textContent = "挑一个最烦人的先学";
      if (sub) sub.textContent = "每课几分钟，学完可以回来复习。";
    } else if (count >= total) {
      if (headline) headline.textContent = "六节安全课都学完了";
      if (sub) sub.textContent = "真了不起，以后遇到弹窗也不慌。";
    } else {
      if (headline) headline.textContent = `已经学会 ${count} 课`;
      if (sub) sub.textContent = `还有 ${total - count} 课，不着急，慢慢学。`;
    }

    if (continueBtn) {
      const next = LESSONS.find((lesson) => !completed.includes(lesson.id)) || LESSONS[0];
      const label = count === 0 ? "开始第一课" : count >= total ? "再复习一遍" : "接着上次学";
      continueBtn.dataset.safetyLesson = next.id;
      continueBtn.innerHTML = `${label}<span data-icon="arrow-right"></span>`;
      NY.icons(continueBtn);
    }
  }

  function tabMarkup(lesson) {
    if (!lesson.tabs || !lesson.tabs.length) return "";
    const active = state.activeTabs[lesson.id] || 0;
    return `
      <div class="safety-block">
        <h3 class="safety-block-title"><span data-icon="list"></span>按手机 / 按应用找入口</h3>
        <div class="safety-tabs" role="group" aria-label="选择查看的方式" data-tab-group="${lesson.id}">
          ${lesson.tabs.map((tab, index) => `
            <button class="safety-tab${index === active ? " is-active" : ""}" type="button" data-tab-index="${index}" aria-pressed="${index === active}">${tab.label}</button>
          `).join("")}
        </div>
        <div class="safety-tab-panel" data-tab-panel="${lesson.id}">
          <ol class="lesson-steps">
            ${lesson.tabs[active].steps.map((step, index) => `
              <li class="lesson-step">
                <span class="lesson-step-number">${index + 1}</span>
                <p>${step}</p>
              </li>`).join("")}
          </ol>
        </div>
      </div>`;
  }

  function openLesson(id) {
    const lesson = LESSONS.find((item) => item.id === id);
    if (!lesson) return;
    state.currentLesson = lesson;
    state.activeTabs[lesson.id] = 0;
    const dialog = $("#safetyDialog");
    const content = $("#safetyDialogContent");
    if (!dialog || !content) return;
    const done = isCompleted(lesson.id);

    content.innerHTML = `
      <div class="safety-dialog-head tone-${lesson.tone}">
        <span class="safety-dialog-icon"><span data-icon="${lesson.icon}"></span></span>
        <span class="safety-dialog-category"><span data-icon="shield-check"></span>手机安全小课堂 · 大字分步</span>
        <h2 id="safetyDialogTitle" tabindex="-1">${lesson.title}</h2>
        <p>${lesson.summary}</p>
        <div class="safety-dialog-meta">
          <span><span data-icon="clock"></span>${lesson.duration}</span>
          <span><span data-icon="list"></span>${lesson.steps.length + (lesson.tabs ? lesson.tabs.reduce((sum, tab) => sum + tab.steps.length, 0) : 0)} 步</span>
          <span><span data-icon="user"></span>${lesson.level}</span>
        </div>
      </div>
      <div class="lesson-dialog-body">
        ${done ? '<div class="lesson-finished-banner"><span data-icon="check-circle"></span>这节课您已经学会啦，可以随时回来复习。</div>' : ""}
        <div class="safety-scene">
          <span data-icon="info"></span>
          <p><strong>常遇到的情况：</strong>${lesson.scene}</p>
        </div>
        ${lesson.video ? `
        <div class="safety-video">
          <h3 class="safety-block-title"><span data-icon="video"></span>先看一段视频</h3>
          <video controls playsinline preload="metadata" poster="${lesson.video.poster}" width="960" height="540" aria-label="${lesson.video.title}">
            <source src="${lesson.video.src}" type="video/mp4" />
            您的浏览器不支持播放视频。
          </video>
          <p class="safety-video-note">${lesson.video.caption}</p>
        </div>` : ""}
        <div class="safety-block">
          <h3 class="safety-block-title"><span data-icon="list"></span>一步一步来</h3>
          <ol class="lesson-steps">
            ${lesson.steps.map((step, index) => `
              <li class="lesson-step">
                <span class="lesson-step-number">${index + 1}</span>
                <p>${step}</p>
              </li>`).join("")}
          </ol>
        </div>
        ${tabMarkup(lesson)}
        ${lesson.compare ? `
          <div class="safety-block">
            <h3 class="safety-block-title"><span data-icon="eye"></span>一眼辨真假</h3>
            <div class="safety-compare">
              <div class="safety-compare-col is-good">
                <h4><span data-icon="check-circle"></span>真关闭键</h4>
                <ul>${lesson.compare.good.map((item) => `<li>${item}</li>`).join("")}</ul>
              </div>
              <div class="safety-compare-col is-bad">
                <h4><span data-icon="alert-circle"></span>假关闭键</h4>
                <ul>${lesson.compare.bad.map((item) => `<li>${item}</li>`).join("")}</ul>
              </div>
            </div>
          </div>` : ""}
        <div class="safety-block">
          <div class="safety-dont">
            <h4><span data-icon="alert"></span>千万别做</h4>
            <ul>${lesson.dont.map((item) => `<li>${item}</li>`).join("")}</ul>
          </div>
        </div>
        <div class="safety-mantra">
          <span data-icon="shield-check"></span>
          <p><strong>记住这一句：</strong>${lesson.tip}</p>
        </div>
        <div class="lesson-dialog-actions">
          <button class="btn btn-secondary" type="button" data-safety-read>
            <span class="btn-icon" data-icon="volume"></span>读给我听
          </button>
          <button class="btn btn-secondary" type="button" data-safety-copy>
            <span class="btn-icon" data-icon="copy"></span>复制步骤
          </button>
          <button class="btn btn-primary${done ? " is-complete" : ""}" type="button" data-safety-complete ${done ? "disabled" : ""}>
            <span class="btn-icon" data-icon="check"></span>${done ? "已经学会" : "我学会了"}
          </button>
        </div>
      </div>`;

    NY.icons(content);

    content.querySelector("[data-safety-read]").addEventListener("click", (event) => {
      NY.speakText(buildSpeech(lesson), event.currentTarget);
    });

    content.querySelector("[data-safety-copy]").addEventListener("click", () => {
      NY.copyText(buildCopy(lesson));
    });

    const completeButton = content.querySelector("[data-safety-complete]");
    if (completeButton) {
      completeButton.addEventListener("click", () => {
        if (isCompleted(lesson.id)) return;
        const completed = getCompleted();
        completed.push(lesson.id);
        NY.writeJSON(COMPLETED_KEY, completed);
        completeButton.disabled = true;
        completeButton.classList.add("is-complete");
        completeButton.innerHTML = '<span class="btn-icon" data-icon="check"></span>已经学会';
        NY.icons(completeButton);

        if (!content.querySelector(".lesson-finished-banner")) {
          const banner = document.createElement("div");
          banner.className = "lesson-finished-banner";
          banner.innerHTML = '<span data-icon="check-circle"></span>这节课您已经学会啦，可以随时回来复习。';
          const body = content.querySelector(".lesson-dialog-body");
          if (body) body.prepend(banner);
          NY.icons(banner);
        }

        renderLessons();
        updateProgress();
        NY.showToast("真棒，又学会一课。慢慢来，不着急。");
        if (NY.getSettings().autoRead) NY.speakText("这节课您已经学会了。");
      });
    }

    NY.openDialog(dialog);
    try {
      window.history.replaceState(null, "", `${window.location.pathname}?lesson=${lesson.id}`);
    } catch (error) {
      /* 忽略 */
    }

    window.setTimeout(() => {
      const heading = content.querySelector("#safetyDialogTitle");
      if (heading) heading.focus({ preventScroll: true });
    }, 80);
  }

  function switchTab(lesson, index) {
    if (!lesson.tabs || !lesson.tabs[index]) return;
    state.activeTabs[lesson.id] = index;
    const content = $("#safetyDialogContent");
    if (!content) return;
    const group = content.querySelector(`[data-tab-group="${lesson.id}"]`);
    const panel = content.querySelector(`[data-tab-panel="${lesson.id}"]`);
    if (group) {
      group.querySelectorAll("[data-tab-index]").forEach((button) => {
        const active = Number(button.dataset.tabIndex) === index;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
    }
    if (panel) {
      panel.innerHTML = `<ol class="lesson-steps">${lesson.tabs[index].steps.map((step, stepIndex) => `
        <li class="lesson-step">
          <span class="lesson-step-number">${stepIndex + 1}</span>
          <p>${step}</p>
        </li>`).join("")}</ol>`;
    }
  }

  function buildSpeech(lesson) {
    const tabText = (lesson.tabs || []).map((tab) => `${tab.label}：${tab.steps.join(" ")}`).join(" ");
    return `${lesson.title}。${lesson.scene} 通用步骤：${lesson.steps.join(" ")} ${tabText} 千万别做：${lesson.dont.join(" ")} 记住这一句：${lesson.tip}`;
  }

  function buildCopy(lesson) {
    const tabText = (lesson.tabs || []).map((tab) => `【${tab.label}】\n${tab.steps.map((step, i) => `${i + 1}. ${step}`).join("\n")}`).join("\n\n");
    const compareText = lesson.compare
      ? `\n\n【真关闭键】\n${lesson.compare.good.map((item) => `- ${item}`).join("\n")}\n\n【假关闭键】\n${lesson.compare.bad.map((item) => `- ${item}`).join("\n")}`
      : "";
    return `【银龄无诈 · 手机安全小课堂】${lesson.title}\n\n${lesson.scene}\n\n【一步一步来】\n${lesson.steps.map((step, i) => `${i + 1}. ${step}`).join("\n")}${tabText ? `\n\n${tabText}` : ""}${compareText}\n\n【千万别做】\n${lesson.dont.map((item) => `- ${item}`).join("\n")}\n\n记住这一句：${lesson.tip}`;
  }

  function init() {
    const grid = $("#safetyLessonGrid");
    const continueBtn = $("#continueLearning");
    const dialog = $("#safetyDialog");
    const content = $("#safetyDialogContent");

    if (grid) {
      grid.addEventListener("click", (event) => {
        const card = event.target.closest("[data-safety-lesson]");
        if (card) openLesson(card.dataset.safetyLesson);
      });
    }

    if (continueBtn) {
      continueBtn.addEventListener("click", (event) => {
        event.preventDefault();
        if (continueBtn.dataset.safetyLesson) openLesson(continueBtn.dataset.safetyLesson);
      });
    }

    if (content) {
      content.addEventListener("click", (event) => {
        const tab = event.target.closest("[data-tab-index]");
        if (tab && state.currentLesson) {
          switchTab(state.currentLesson, Number(tab.dataset.tabIndex));
        }
      });
    }

    if (dialog) {
      dialog.addEventListener("close", () => {
        state.currentLesson = null;
        try {
          window.history.replaceState(null, "", window.location.pathname);
        } catch (error) {
          /* 忽略 */
        }
      });
    }

    renderLessons();
    updateProgress();

    const params = new URLSearchParams(window.location.search);
    const requested = params.get("lesson");
    if (requested && LESSONS.some((lesson) => lesson.id === requested)) {
      window.setTimeout(() => openLesson(requested), 200);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
