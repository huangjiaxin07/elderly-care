Page({
  data: {
    url: "https://wbp.overpass.top/"
  },
  onLoad(options) {
    let url = "";
    try {
      url = decodeURIComponent(options.u || "");
    } catch (e) {
      url = "";
    }
    if (!/^https:\/\/(wbp|wb)\.overpass\.top(\/|$)/.test(url)) {
      url = "https://wbp.overpass.top/";
    }
    this.setData({ url });
  }
});
