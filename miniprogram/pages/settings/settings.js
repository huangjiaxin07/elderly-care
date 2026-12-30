const KEY = "yinling.settings.v1";
const SIZES = { normal: 32, large: 36, xlarge: 42 };

Page({
  data: {
    font: "large",
    autoRead: true,
    previewSize: 36,
    fontOptions: [
      { key: "normal", label: "大", size: 32 },
      { key: "large", label: "更大", size: 36 },
      { key: "xlarge", label: "最大", size: 42 }
    ]
  },
  onLoad() {
    let s = {};
    try { s = wx.getStorageSync(KEY) || {}; } catch (e) {}
    const font = s.font && SIZES[s.font] ? s.font : "large";
    this.setData({ font: font, previewSize: SIZES[font], autoRead: s.autoRead !== false });
  },
  save(patch) {
    let s = {};
    try { s = wx.getStorageSync(KEY) || {}; } catch (e) {}
    Object.assign(s, patch);
    try { wx.setStorageSync(KEY, s); } catch (e) {}
  },
  pickFont(e) {
    const key = e.currentTarget.dataset.key;
    const size = Number(e.currentTarget.dataset.size);
    this.setData({ font: key, previewSize: size });
    this.save({ font: key });
  },
  toggleAuto(e) {
    this.setData({ autoRead: e.detail.value });
    this.save({ autoRead: e.detail.value });
  },
  goHome() { wx.reLaunch({ url: "/pages/index/index" }); },
  done() { wx.reLaunch({ url: "/pages/index/index" }); },
  clearData() {
    ["yl.lastResult", "yinling.quizBest.v1"].forEach(function (k) { try { wx.removeStorageSync(k); } catch (e) {} });
    wx.showToast({ title: "已清空", icon: "none" });
  }
});
