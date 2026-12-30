const QUESTIONS = require("../../data/quiz.js");
const BEST_KEY = "yinling.quizBest.v1";

function bestText() {
  try {
    const b = wx.getStorageSync(BEST_KEY);
    if (b && typeof b.score === "number") return b.score + " / " + QUESTIONS.length + " 题";
  } catch (e) {}
  return "还没有作答";
}

Page({
  data: {
    idx: 0,
    total: QUESTIONS.length,
    q: QUESTIONS[0],
    chosen: -1,
    answered: false,
    correct: false,
    score: 0,
    finished: false,
    nextLabel: "下一题",
    bestText: "还没有作答"
  },
  onLoad() { this.setData({ bestText: bestText() }); },

  goLearn() { wx.reLaunch({ url: "/pages/learn/learn" }); },
  goHelp() { wx.navigateTo({ url: "/pages/help/help" }); },

  choose(e) {
    if (this.data.answered) return;
    const idx = Number(e.currentTarget.dataset.index);
    const q = this.data.q;
    const correct = idx === q.correct;
    this.setData({
      chosen: idx,
      answered: true,
      correct: correct,
      score: this.data.score + (correct ? 1 : 0),
      nextLabel: this.data.idx + 1 < this.data.total ? "下一题" : "看成绩"
    });
  },

  next() {
    if (!this.data.answered) return;
    const nextIdx = this.data.idx + 1;
    if (nextIdx >= this.data.total) {
      let prev = null;
      try { prev = wx.getStorageSync(BEST_KEY); } catch (e) {}
      if (!prev || this.data.score > prev.score) {
        try { wx.setStorageSync(BEST_KEY, { score: this.data.score, total: this.data.total }); } catch (e) {}
      }
      this.setData({ finished: true, bestText: bestText() });
      return;
    }
    this.setData({
      idx: nextIdx,
      q: QUESTIONS[nextIdx],
      chosen: -1,
      answered: false,
      correct: false,
      nextLabel: nextIdx + 1 < this.data.total ? "下一题" : "看成绩"
    });
  },

  restart() {
    this.setData({ idx: 0, q: QUESTIONS[0], chosen: -1, answered: false, correct: false, score: 0, finished: false, nextLabel: "下一题", bestText: bestText() });
  },

  onShareAppMessage() { return { title: "银龄无诈 · 反诈小测验", path: "/pages/quiz/quiz" }; }
});
