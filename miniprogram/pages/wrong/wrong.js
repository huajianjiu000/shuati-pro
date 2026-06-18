const storage = require('../../utils/storage');
Page({
  data: { wrongList: [], currentIndex: 0, currentQuestion: null, selectedAnswer: '', quizId: '' },
  onLoad(options) {
    if (options.quizId) this.setData({ quizId: options.quizId });
    // 从所有题库加载错题
    const allWrong = storage.get(storage.STORAGE_KEYS.WRONG_LIST) || {};
    let list = [];
    if (options.quizId) {
      list = allWrong[options.quizId] || [];
    } else {
      Object.values(allWrong).forEach(arr => { list = list.concat(arr); });
    }
    this.setData({ wrongList: list, currentQuestion: list[0] || null });
  },
  onSelect(e) { this.setData({ selectedAnswer: e.detail }); },
  markMastered() {
    const q = this.data.currentQuestion;
    storage.removeWrong(this.data.quizId || q.quizId, q.id);
    const newList = this.data.wrongList.filter((_, i) => i !== this.data.currentIndex);
    const idx = Math.min(this.data.currentIndex, newList.length - 1);
    this.setData({ wrongList: newList, currentIndex: idx, currentQuestion: newList[idx] || null });
    wx.showToast({ title: '已移出错题集', icon: 'success' });
  },
  nextQuestion() {
    const idx = this.data.currentIndex + 1;
    if (idx >= this.data.wrongList.length) { wx.showToast({ title: '已完成所有错题', icon: 'none' }); return; }
    this.setData({ currentIndex: idx, currentQuestion: this.data.wrongList[idx], selectedAnswer: '' });
  },
  prevQuestion() {
    if (this.data.currentIndex <= 0) return;
    const idx = this.data.currentIndex - 1;
    this.setData({ currentIndex: idx, currentQuestion: this.data.wrongList[idx], selectedAnswer: '' });
  }
});
