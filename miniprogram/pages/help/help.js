Page({
  goTab(e) { wx.reLaunch({ url: e.currentTarget.dataset.url }); },
  goHome() { wx.reLaunch({ url: "/pages/index/index" }); },
  call110() { wx.makePhoneCall({ phoneNumber: "110" }); },
  call96110() { wx.makePhoneCall({ phoneNumber: "96110" }); },
  shareText() {
    wx.setClipboardData({
      data: "我可能遇到诈骗了，请你帮我一起看看。先别转账、别点链接、别给验证码。有事先打 96110 或 110 核实。",
      success() { wx.showToast({ title: "已复制，可以发给家人了", icon: "none" }); }
    });
  }
});
