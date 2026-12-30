Page({
  open(e) {
    const target = e.currentTarget.dataset.target || "";
    const url = "https://wbp.overpass.top/" + target;
    wx.navigateTo({
      url: "/pages/webview/webview?u=" + encodeURIComponent(url)
    });
  },
  onShareAppMessage() {
    return {
      title: "银龄无诈 · 数字生活，有人帮",
      path: "/pages/index/index"
    };
  }
});
