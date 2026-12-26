/* =========================================================
   手机安全小课堂：六节按长辈真实困难编写的课程
   ========================================================= */

(function () {
  "use strict";

  const NY = window.YinLing;
  const COMPLETED_KEY = "yinling.safetyLearning.v1";

  const LESSONS = [
    {
      id: "shake-ad",
      icon: "bolt",
      tone: "clay",
      duration: "5 分钟",
      level: "关广告",
      title: "摇一摇就跳广告？把它关掉",
      summary: "不是您手抖，是手机里的开关没关。",
      scene: "打开新闻、天气或视频 App，手轻轻一晃就跳到购物页面，甚至自己打开另一个软件。这不是您按错了，是「摇一摇跳转广告」还开着。",
      steps: [
        "广告弹出来时，先把手机平放在桌上，不要晃，也不要急着点屏幕。",
        "找广告边角上明显的「×」或「跳过」点一下；没有就按手机返回键。",
        "回到刚才的 App，在「设置」里找「隐私」「个性化广告」或「摇一摇跳转」，把开关关掉。",
        "再照下面按手机系统关掉「身体动作 / 运动」权限，以后就不容易一晃就跳。",
      ],
      tabs: [
        {
          label: "安卓手机",
          steps: [
            "打开「设置」→「应用」（或「应用管理」）→ 找到常弹广告的 App。",
            "点「权限」→ 找到「身体传感器」「加速度传感器」或「运动与健身」，选「不允许」。",
            "回到那个 App 的「设置」→「关于 / 隐私」，关闭「个性化广告」「摇一摇跳转」。",
            "不同品牌叫法略有差别；找不到就用「设置」顶部的搜索框，搜「摇一摇」或「传感器」。",
          ],
        },
        {
          label: "苹果手机",
          steps: [
            "打开「设置」→「隐私与安全性」→「运动与健身」。",
            "把常弹广告的 App 后面的开关关掉，手机就不再把摇晃动作告诉它。",
            "再进那个 App 的「设置」→「个性化广告」或「广告设置」，关掉个性化推荐。",
            "找不到时，可以在「设置」顶部搜索「运动与健身」。",
          ],
        },
      ],
      dont: [
        "不要在广告里点「立即领取」「免费获得」「马上安装」。",
        "不要给陌生广告软件「允许」通知、传感器或悬浮窗权限。",
      ],
      tip: "一晃就跳不是您手滑，关掉「摇一摇」和运动权限，手机就安静多了。",
    },
    {
      id: "fake-close",
      icon: "eye-off",
      tone: "red",
      duration: "6 分钟",
      level: "辨广告",
      title: "哪个才是真的关闭键？",
      summary: "先看边角，再按返回，慢一点不吃亏。",
      scene: "满屏广告，× 号有好几个，有的很小、和背景一个颜色，点一下反而打开了下载页面。这些故意让人点错的按钮，就是「真假关闭键」。",
      steps: [
        "先别急着点。把手机拿稳，看清楚哪个按钮在边角、轮廓最清楚。",
        "拿不准就直接用手机自己的「返回键」（安卓），或从屏幕底部上滑回桌面（苹果）。",
        "如果返回不了，打开多任务界面，把正在弹广告的 App 向上划掉。",
        "还关不掉就重启手机：长按电源键 → 关机再开机，弹窗一般就停了。",
        "如果已经误装了陌生软件，长按图标 →「卸载」；不会卸可以照第 3 课做。",
      ],
      compare: {
        good: [
          "通常在屏幕右上角或左上角，离边缘有距离、轮廓清楚。",
          "点了立刻回到刚才看的页面或桌面，不会跳去别的软件。",
          "不会要求先看几秒广告、下载软件或打开什么权限。",
        ],
        bad: [
          "× 号很小、半透明、和广告底色差不多，或藏在文字中间。",
          "写着「领取奖励」「免费试用」，却长得像关闭键。",
          "点下去反而跳到应用商店、开始下载，或弹出「安装」确认。",
          "「跳过」要等倒数结束才亮，或故意放在很难点到的角落。",
        ],
      },
      dont: [
        "不要点广告里的「允许安装」「允许通知」「立即打开」。",
        "不要按广告里留的电话，也不要加所谓的「客服微信」。",
        "不要为了关掉广告去扫屏幕上的二维码。",
      ],
      tip: "拿不准就按返回键或回桌面，不跟着广告里的按钮走。",
    },
    {
      id: "download",
      icon: "download",
      tone: "green",
      duration: "6 分钟",
      level: "装与卸",
      title: "下载软件，认准这几个地方",
      summary: "只从官方商店装，不扫来路不明的码。",
      scene: "短信、网页弹窗或微信群里常说「扫码下载新版」「点链接安装免费版」。装错了，可能带来更多广告，甚至把验证码偷走。",
      steps: [
        "先想想：真的需要这个软件吗？很多「清理大师」「免费 WiFi」「赚钱 App」并不需要装。",
        "认准官方渠道：苹果手机只用「App Store」；安卓手机用自带的「应用商店 / 应用市场」（如华为、小米、OPPO、vivo、应用宝）。",
        "下载前看三样：名字和图标对不对、开发者是谁、评价里有没有「广告多」「乱扣费」。",
        "安装时看权限：计算器要通讯录、手电筒要定位就说不通，选「仅在使用中允许」或「拒绝」。",
        "装错了想卸载：桌面长按图标 →「卸载 / 移除 App」→ 确认删除；苹果手机若只显示「移除 App」，再点「删除 App」。",
      ],
      tabs: [
        {
          label: "怎么装得安心",
          steps: [
            "最稳妥：让家人陪您在手机自带应用商店里搜软件全名，或从医院、银行、政府的官方公众号进入。",
            "安卓手机若弹出「允许安装未知应用」，建议点「取消」，回到自带应用商店下载。",
            "苹果手机只在 App Store 点「获取」；要求输入 Apple ID 密码时，先确认是自己的手机弹窗。",
          ],
        },
        {
          label: "怎么检查已装软件",
          steps: [
            "安卓：「设置」→「应用」→ 按名称或安装时间看一遍，不认识的先点开看是什么。",
            "苹果：「设置」→「通用」→「iPhone 储存空间」，按占地方大小排序看看。",
            "发现「清理」「极速」「WiFi」「赚钱」之类不认识的，先卸载，再观察广告有没有变少。",
          ],
        },
      ],
      dont: [
        "不要装短信链接、网页弹窗、陌生人发来的安装包（.apk 文件）。",
        "不要扫广告、传单、微信群里的「下载二维码」。",
        "不要把手机解锁密码、支付密码告诉帮您装软件的人。",
      ],
      tip: "只从手机自带的应用商店装；不认识的软件，宁可不装。",
    },
    {
      id: "wechat",
      icon: "message",
      tone: "blue",
      duration: "7 分钟",
      level: "速查表",
      title: "微信常用功能，一页查到",
      summary: "找不到的入口，照着这张表点。",
      scene: "微信里功能越加越多，想调大字、关广告、看是谁登录过，常常翻半天找不到。把下面几条存起来，用的时候照着标签找就行。",
      steps: [
        "点下面的标签，按要办的事一项一项找；菜单名称可能随微信版本略有不同，找不到就用微信顶部搜索框搜关键词。",
        "可以把这一页「复制步骤」发给家人，或让家人帮您把常用入口收藏起来。",
      ],
      tabs: [
        {
          label: "看得清、少打扰",
          steps: [
            "字太小：我 → 设置 → 通用 → 字体大小，往右调大一档。",
            "关掉「摇一摇」等入口：我 → 设置 → 通用 → 发现页管理，把不用的入口关掉。",
            "少收个性化广告：我 → 设置 → 个人信息与权限 → 个性化广告管理 → 关闭。",
            "嫌提示音吵：我 → 设置 → 新消息通知，按需要关闭或调整。",
          ],
        },
        {
          label: "账号与钱袋子",
          steps: [
            "看谁登录过：我 → 设置 → 账号与安全 → 登录过的设备，有陌生设备就删除并改密码。",
            "查扣费和免密：我 → 服务 → 钱包 → 支付设置 → 免密支付 / 自动扣费（详见第 6 课）。",
            "查账单：我 → 服务 → 钱包 → 账单，一笔一笔对得上才安心。",
            "清理空间：我 → 设置 → 通用 → 存储空间 → 清理缓存（不会删聊天记录）。",
          ],
        },
        {
          label: "联系家人与投诉",
          steps: [
            "视频通话：打开家人聊天窗口 → 右下角「+」→ 视频通话。",
            "发语音：聊天窗口底部「按住说话」，按住不松，说完松手。",
            "举报可疑消息：长按那条消息 → 投诉；或点右上角「…」→ 投诉。",
            "遇到可疑消息，还可以回到首页用「帮我看看消息」先查一查。",
          ],
        },
      ],
      dont: [
        "不要把微信支付密码、验证码告诉任何人，包括自称「微信客服」的人。",
        "不要在聊天里点陌生人发来的「官方客服链接」「领福利链接」。",
        "微信不会用聊天要求您把钱转到「安全账户」。",
      ],
      tip: "微信的设置都在「我 → 设置」里；涉及钱，先看「我 → 服务 → 钱包」。",
    },
    {
      id: "lag",
      icon: "cpu",
      tone: "gold",
      duration: "6 分钟",
      level: "清与慢",
      title: "手机变慢了，安全清理三步",
      summary: "清缓存、卸软件、删大文件，不靠「清理大师」。",
      scene: "手机越用越慢、发烫，动不动弹出「内存不足，立即清理」。其实多数时候只要清缓存、卸掉不用的软件，不需要再装什么清理工具。",
      steps: [
        "第一步，清缓存：「设置」→「存储」（或「应用」）→ 点常用 App →「清除缓存」。清缓存不会删照片、短信和聊天记录。",
        "微信单独清：微信 我 → 设置 → 通用 → 存储空间 → 清理缓存；先别点「清空聊天记录」。",
        "第二步，卸软件：桌面长按不用的 App 图标 →「卸载 / 移除 App」，尤其是「清理」「加速」「WiFi」类软件。",
        "第三步，删大文件：相册里重复的照片、转存过的视频、下载文件夹里的旧安装包，确认不需要再删。",
        "做完重启一次手机：长按电源键 → 重启。老手机照片装多了也会变慢，清完能缓一缓。",
      ],
      tabs: [
        {
          label: "苹果手机",
          steps: [
            "「设置」→「通用」→「iPhone 储存空间」，会列出占地方最多的 App。",
            "点开某个 App，可选「卸载 App」（保留文稿）或「删除 App」（彻底清掉）。",
          ],
        },
        {
          label: "安卓手机",
          steps: [
            "「设置」→「存储」看剩余空间；剩得太少时容易变卡。",
            "「设置」→「应用」→ 选 App →「存储」→「清除缓存」；别误点「清除数据」，那会退出登录。",
          ],
        },
      ],
      dont: [
        "不要点弹窗里的「一键加速」「内存不足，立即修复」。",
        "不要下载「手机清理大师」「杀毒加速」类软件来清理手机。",
        "不要随便点「恢复出厂设置」，那会清空照片和联系方式；真要重置，先请家人备份。",
      ],
      tip: "清缓存、卸软件、删旧视频就够了；先备份照片，再动手机里的东西。",
    },
    {
      id: "password-free",
      icon: "wallet",
      tone: "plum",
      duration: "7 分钟",
      level: "管钱袋子",
      title: "微信、支付宝的免密支付，怎么关",
      summary: "不想糊里糊涂扣钱，就把免密和自动扣费关掉。",
      scene: "停车、坐公交、开会员时，您可能开过「免密支付」或「自动续费」，以后小额扣款不用输密码就直接扣走。它方便，但忘记关就容易一直扣；关掉后，自己照样可以输密码付款。",
      steps: [
        "把下面微信和支付宝里已开通的免密项目都看一遍：停车、乘车、会员续费、水电代扣，用不上的就关掉。",
        "如果总有小扣款找不到来源，先关掉免密，再去「账单」里按月份查，或请家人一起核对。",
        "发现不明扣款：先关闭对应服务，再联系微信或支付宝官方客服核查；涉及可疑转账，拨打 96110。",
      ],
      tabs: [
        {
          label: "微信怎么关",
          steps: [
            "打开微信 → 我 → 服务 → 钱包 → 支付设置。",
            "点「免密支付 / 自动扣费」，会列出所有已开通的项目。",
            "点开不需要的一项 →「关闭扣费服务」→ 确认。",
            "核对扣款：我 → 服务 → 钱包 → 账单，按月份查看。",
            "想更安心：在「支付设置」里开启「安全锁」，进钱包时要先验证。",
          ],
        },
        {
          label: "支付宝怎么关",
          steps: [
            "打开支付宝 → 我的 → 右上角「设置」→ 支付设置。",
            "点「免密支付 / 自动扣款」，查看所有已签约的项目。",
            "点开不需要的一项 →「关闭服务」→ 确认。",
            "核对扣款：我的 → 账单，逐笔查看，也可以点「自动扣款」逐项核对。",
            "想更稳妥：在「支付设置」里设置支付密码，并开启「手势密码 / 安全锁」。",
          ],
        },
      ],
      dont: [
        "不要把付款码截图发给别人，也不要让陌生人拿手机对着付款码扫。",
        "不要在陌生链接或别人发来的页面里输入支付密码、验证码。",
        "不要因为「关闭扣费」的短信就点链接，去微信或支付宝自己的设置里关。",
      ],
      tip: "免密支付可以全关，关了不影响自己输密码付款；看不懂的签约，请家人陪着一项项关掉。",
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
