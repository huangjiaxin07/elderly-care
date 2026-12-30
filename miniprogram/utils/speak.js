let ctx = null;
let seq = 0;

function stop() {
  if (ctx) { try { ctx.stop(); ctx.destroy(); } catch (e) {} ctx = null; }
}

function speak(text) {
  text = String(text || "").trim().slice(0, 500);
  if (!text) return;
  stop();
  seq++;
  const mySeq = seq;
  wx.request({
    url: "https://wbp.overpass.top/api/tts",
    method: "POST",
    header: { "Content-Type": "application/json" },
    data: { text: text },
    responseType: "arraybuffer",
    timeout: 60000,
    success(res) {
      if (mySeq !== seq) return;
      if (res.statusCode !== 200 || !res.data) { wx.showToast({ title: "语音合成失败", icon: "none" }); return; }
      const fsm = wx.getFileSystemManager();
      const path = wx.env.USER_DATA_PATH + "/tts_" + Date.now() + ".mp3";
      fsm.writeFile({
        filePath: path,
        data: res.data,
        success() {
          if (mySeq !== seq) return;
          ctx = wx.createInnerAudioContext();
          ctx.src = path;
          ctx.onError(function () { wx.showToast({ title: "播放失败", icon: "none" }); });
          ctx.play();
        },
        fail() { wx.showToast({ title: "播放失败", icon: "none" }); }
      });
    },
    fail() { wx.showToast({ title: "语音合成失败", icon: "none" }); }
  });
}

module.exports = { speak: speak, stop: stop };
