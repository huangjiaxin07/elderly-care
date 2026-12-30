const CASES = require("../../data/cases.js");

Page({
  data: { cases: [] },
  onLoad() {
    this.setData({ cases: CASES.map(function (c) { return Object.assign({}, c, { open: false }); }) });
  },
  goLearn() { wx.reLaunch({ url: "/pages/learn/learn" }); },
  goHelp() { wx.navigateTo({ url: "/pages/help/help" }); },
  toggle(e) {
    const i = Number(e.currentTarget.dataset.index);
    const key = "cases[" + i + "].open";
    this.setData({ [key]: !this.data.cases[i].open });
  },
  copySource(e) {
    wx.setClipboardData({
      data: e.currentTarget.dataset.url || "",
      success() { wx.showToast({ title: "原文链接已复制", icon: "none" }); }
    });
  },
  onShareAppMessage() { return { title: "银龄无诈 · 真实诈骗案例讲解", path: "/pages/cases/cases" }; }
});
