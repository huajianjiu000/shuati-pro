const app = getApp();
const api = require('../../utils/api');
const storage = require('../../utils/storage');
Page({
  data: { quizId: '', quiz: {}, progress: 0, wrongCount: 0, isVip: false },
  onLoad(options) {
    this.setData({ quizId: options.quizId, isVip: app.globalData.isVip });
    this.loadQuiz(options.quizId);
  },
  loadQuiz(quizId) {
    const history = storage.get(storage.STORAGE_KEYS.QUIZ_HISTORY) || [];
    const quiz = history.find(q => q.id === quizId) || {};
    const progress = storage.getProgress(quizId);
    const wrongList = storage.getWrongList(quizId);
    this.setData({
      quiz,
      progress: quiz.questionCount > 0 ? Math.round((progress.current || 0) / quiz.questionCount * 100) : 0,
      wrongCount: wrongList.length
    });
  },
  startPractice(e) {
    const mode = e.currentTarget.dataset.mode;
    wx.navigateTo({ url: '/pages/practice/practice?quizId=' + this.data.quizId + '&mode=' + mode });
  },
  goWrong() { wx.navigateTo({ url: '/pages/wrong/wrong?quizId=' + this.data.quizId }); },
  goExam() { wx.navigateTo({ url: '/pages/exam/exam?quizId=' + this.data.quizId }); },
  goPay() { wx.navigateTo({ url: '/pages/pay/pay' }); },
  copyLink() {
    wx.setClipboardData({ data: this.data.quiz.shareUrl, success: () => { wx.showToast({ title: '链接已复制' }); } });
  }
});
