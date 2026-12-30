const API = "https://wbp.overpass.top";

function parseSSE(text) {
  const out = [];
  String(text || "").split(/\n\n+/).forEach(function (block) {
    const line = block.split("\n").filter(function (l) { return l.indexOf("data:") === 0; })[0];
    if (!line) return;
    try { out.push(JSON.parse(line.slice(5).trim())); } catch (e) {}
  });
  return out;
}

function pickResult(text) {
  const events = parseSSE(text);
  const hit = events.filter(function (e) { return e.type === "result"; })[0];
  return hit && hit.detail ? hit.detail : null;
}

Page({
  goTab(e) { wx.reLaunch({ url: e.currentTarget.dataset.url }); },
  data: {
    text: "",
    status: "",
    voiceHint: "点一下开始说，说完再点一下",
    recording: false
  },

  onLoad() {
    const that = this;
    const recorder = wx.getRecorderManager();
    this.recorder = recorder;
    recorder.onStart(function () {
      that.setData({ recording: true, voiceHint: "正在听…再点一下停止", status: "请慢慢说，说完点一下按钮。" });
    });
    recorder.onStop(function (res) {
      that.setData({ recording: false, voiceHint: "正在识别…", status: "正在把您说的话变成文字…" });
      that.transcribe(res.tempFilePath);
    });
    recorder.onError(function () {
      that.setData({ recording: false, voiceHint: "点一下开始说，说完再点一下", status: "没有录到声音，请再试一次。" });
    });
  },

  goHome() { wx.reLaunch({ url: "/pages/index/index" }); },
  goHelp() { wx.navigateTo({ url: "/pages/help/help" }); },
  onInput(e) { this.setData({ text: e.detail.value }); },

  showResult(detail) {
    try { wx.setStorageSync("yl.lastResult", detail); } catch (e) {}
    wx.navigateTo({ url: "/pages/result/result" });
  },

  requestAnalyze(text) {
    const that = this;
    that.setData({ status: "正在看，请稍等…" });
    wx.request({
      url: API + "/api/analyze",
      method: "POST",
      header: { "Content-Type": "application/json" },
      data: { text: text },
      dataType: "text",
      timeout: 60000,
      success(res) {
        const detail = pickResult(res.data);
        if (detail) that.showResult(detail);
        else that.setData({ status: "这次没看清，请再试一次。" });
      },
      fail() { that.setData({ status: "网络不太好，请稍后再试。" }); }
    });
  },

  analyze() {
    const text = String(this.data.text || "").trim();
    if (text.length < 6) { this.setData({ status: "请至少输入6个字" }); return; }
    this.requestAnalyze(text);
  },

  chooseImage() {
    const that = this;
    wx.chooseMedia({
      count: 1,
      mediaType: ["image"],
      sizeType: ["compressed"],
      success(res) {
        const path = res.tempFiles && res.tempFiles[0] && res.tempFiles[0].tempFilePath;
        if (path) that.analyzeImage(path);
      }
    });
  },

  analyzeImage(path) {
    const that = this;
    that.setData({ status: "正在看这张图，请稍等…" });
    wx.getFileSystemManager().readFile({
      filePath: path,
      encoding: "base64",
      success(fr) {
        wx.request({
          url: API + "/api/analyze/image",
          method: "POST",
          header: { "Content-Type": "application/json" },
          data: { image: fr.data },
          dataType: "text",
          timeout: 120000,
          success(res) {
            const detail = pickResult(res.data);
            if (detail) that.showResult(detail);
            else that.setData({ status: "图片没有识别成功，可以换一张。" });
          },
          fail() { that.setData({ status: "图片没有识别成功，可以换一张。" }); }
        });
      },
      fail() { that.setData({ status: "图片打不开，请换一张试试。" }); }
    });
  },

  toggleVoice() {
    if (this.data.recording) { this.recorder.stop(); return; }
    this.recorder.start({ duration: 60000, sampleRate: 16000, numberOfChannels: 1, encodeBitRate: 48000, format: "mp3" });
  },

  transcribe(path) {
    const that = this;
    wx.getFileSystemManager().readFile({
      filePath: path,
      encoding: "base64",
      success(fr) {
        wx.request({
          url: API + "/api/asr",
          method: "POST",
          header: { "Content-Type": "application/json" },
          data: { audio: fr.data, format: "mp3" },
          timeout: 60000,
          success(res) {
            const d = res.data;
            if (d && d.status === 0 && d.text) {
              that.setData({ text: d.text, status: "已经变成文字，点「帮我看看」", voiceHint: "点一下开始说，说完再点一下" });
            } else {
              that.setData({ status: "没有听清，请再说一次。", voiceHint: "点一下开始说，说完再点一下" });
            }
          },
          fail() { that.setData({ status: "语音识别失败，请再试一次。", voiceHint: "点一下开始说，说完再点一下" }); }
        });
      },
      fail() { that.setData({ status: "语音识别失败，请再试一次。" }); }
    });
  },

  pasteText() {
    const that = this;
    wx.getClipboardData({
      success(res) {
        if (res.data) that.setData({ text: res.data, status: "已粘贴，点「帮我看看」" });
        else that.setData({ status: "剪贴板是空的，请先复制内容" });
      }
    });
  }
});
