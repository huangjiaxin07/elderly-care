const speak = require("../../utils/speak.js");

Page({
  data: {
    detail: {},
    badge: "",
    badgeClass: "",
    headline: "",
    isHigh: false,
    isMid: false,
    showWhy: false
  },

  onLoad() {
    const detail = wx.getStorageSync("yl.lastResult");
    if (!detail) { wx.reLaunch({ url: "/pages/index/index" }); return; }
    const lv = detail.level || "none";
    let badge = "暂时没看出明显诈骗";
    let badgeClass = "badge-green";
    let headline = "这条看起来正常。";
    if (lv === "high") { badge = "很可能是诈骗"; badgeClass = "badge-red"; headline = "先别转账、别点链接、别给验证码。"; }
    else if (lv === "medium") { badge = "这条有点拿不准"; badgeClass = "badge-gold"; headline = "先别转账、别点链接、别给验证码。"; }
    this.setData({ detail, badge, badgeClass, headline, isHigh: lv === "high", isMid: lv === "medium" });
  },

  goHome() { wx.reLaunch({ url: "/pages/index/index" }); },
  goHelp() { wx.navigateTo({ url: "/pages/help/help" }); },
  call96110() { wx.makePhoneCall({ phoneNumber: "96110" }); },
  toggleWhy() { this.setData({ showWhy: !this.data.showWhy }); },

  copySummary() {
    const d = this.data.detail || {};
    const lines = ["【银龄无诈】我收到一条可疑消息，想请家人帮我看看。"];
    if (d.hint) lines.push("判断：" + d.hint);
    if (d.reasons && d.reasons.length) lines.push("依据：" + d.reasons.join("；"));
    if (d.advice) lines.push("建议：" + d.advice);
    lines.push("以上是银龄无诈的识别结果，仅供参考，遇事请拨 96110 核实。");
    wx.setClipboardData({ data: lines.join("\n"), success() { wx.showToast({ title: "已复制，可以发给家人了", icon: "none" }); } });
  },

  readAloud() {
    const d = this.data.detail || {};
    const parts = [this.data.headline, d.hint || ""].concat(d.reasons || []).concat(d.advice ? [d.advice] : []);
    speak.speak(parts.join("。"));
  },

  onShareAppMessage() {
    return { title: "银龄无诈 · 这条消息请您帮忙看看", path: "/pages/index/index" };
  }
});
