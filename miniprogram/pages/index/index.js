Page({
  open(e) {
    const target = e.currentTarget.dataset.target || "";
    const map = {
      "#input": "/pages/input/input",
      "#help": "/pages/help/help",
      "#learn": "/pages/learn/learn",
      "#settings": "/pages/settings/settings"
    };
    wx.navigateTo({ url: map[target] || "/pages/input/input" });
  },
  onShareAppMessage() {
    return {
      title: "银龄无诈 · 数字生活，有人帮",
      path: "/pages/index/index"
    };
  }
});
