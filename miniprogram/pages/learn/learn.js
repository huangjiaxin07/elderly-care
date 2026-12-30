const lessons = require("../../data/lessons.js");

Page({
  data: { lessons: lessons },
  goHome() { wx.reLaunch({ url: "/pages/index/index" }); },
  goSettings() { wx.navigateTo({ url: "/pages/settings/settings" }); },
  openLesson(e) { wx.navigateTo({ url: "/pages/lesson/lesson?id=" + e.currentTarget.dataset.id }); },
  openQuiz() { wx.navigateTo({ url: "/pages/quiz/quiz" }); },
  openCases() { wx.navigateTo({ url: "/pages/cases/cases" }); },
  goTab(e) { wx.reLaunch({ url: e.currentTarget.dataset.url }); },
  onShareAppMessage() { return { title: "银龄无诈 · 今天学一招", path: "/pages/learn/learn" }; }
});
