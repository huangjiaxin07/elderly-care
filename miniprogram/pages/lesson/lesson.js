const lessons = require("../../data/lessons.js");
const speak = require("../../utils/speak.js");

Page({
  data: { lesson: {}, no: 1 },
  onLoad(options) {
    let index = lessons.findIndex(function (l) { return l.id === options.id; });
    if (index < 0) index = 0;
    this.setData({ lesson: lessons[index], no: index + 1 });
    wx.setNavigationBarTitle({ title: lessons[index].title });
  },
  goLearn() { wx.reLaunch({ url: "/pages/learn/learn" }); },
  goHelp() { wx.navigateTo({ url: "/pages/help/help" }); },
  readAloud() {
    const l = this.data.lesson || {};
    const parts = [l.title, l.summary, l.scene].concat(l.steps || []).concat([l.tip]);
    speak.speak(parts.join("。"));
  }
});
