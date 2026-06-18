Page({
  data: { correct: 0, total: 0, rate: 0, quizId: '', from: '' },
  onLoad(options) {
    const correct = parseInt(options.correct) || 0, total = parseInt(options.total) || 1;
    const rate = Math.round((correct / total) * 100);
    this.setData({ correct, total, rate, quizId: options.quizId || '', from: options.from || '' });
  },
  retry() {
    wx.redirectTo({ url: '/pages/practice/practice?quizId=' + this.data.quizId });
  },
  reviewWrong() {
    wx.navigateTo({ url: '/pages/wrong/wrong?quizId=' + this.data.quizId });
  },
  goHome() { wx.switchTab({ url: '/pages/index/index' }); }
});
