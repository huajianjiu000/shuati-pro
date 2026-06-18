const storage = require('../../utils/storage');
Page({
  data: {
    quizId: '', examStarted: false, examQuestions: [], answers: {},
    countOptions: [10, 20, 30, 50, 100], countIndex: 1,
    timeOptions: [15, 30, 45, 60, 90], timeIndex: 1,
    timeLeft: 0, timer: null
  },
  onLoad(options) { if (options.quizId) this.setData({ quizId: options.quizId }); },
  onCountChange(e) { this.setData({ countIndex: parseInt(e.detail.value) }); },
  onTimeChange(e) { this.setData({ timeIndex: parseInt(e.detail.value) }); },
  formatTime(seconds) {
    const m = Math.floor(seconds / 60), s = seconds % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  },
  startExam() {
    const quizHistory = storage.get(storage.STORAGE_KEYS.QUIZ_HISTORY) || [];
    const quiz = quizHistory.find(q => q.id === this.data.quizId);
    if (!quiz || !quiz.questions) { wx.showToast({ title: '题库未加载', icon: 'none' }); return; }
    const count = this.data.countOptions[this.data.countIndex];
    const shuffled = [...quiz.questions].sort(() => Math.random() - 0.5);
    const examQuestions = shuffled.slice(0, Math.min(count, shuffled.length));
    const totalSeconds = this.data.timeOptions[this.data.timeIndex] * 60;
    this.setData({ examStarted: true, examQuestions, timeLeft: this.formatTime(totalSeconds) });
    const timer = setInterval(() => {
      const parts = this.data.timeLeft.split(':');
      let s = parseInt(parts[0]) * 60 + parseInt(parts[1]) - 1;
      if (s <= 0) { clearInterval(this.data.timer); this.submitExam(); return; }
      this.setData({ timeLeft: this.formatTime(s) });
    }, 1000);
    this.setData({ timer });
  },
  onAnswer(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({ ['answers.' + id]: e.detail });
  },
  submitExam() {
    if (this.data.timer) clearInterval(this.data.timer);
    let correct = 0;
    this.data.examQuestions.forEach(q => {
      const userAns = this.data.answers[q.id];
      if (!userAns) return;
      let isCorrect = false;
      if (q.type === 'judge') isCorrect = userAns === q.answer;
      else isCorrect = JSON.stringify((userAns || []).sort()) === JSON.stringify((q.answer || []).sort());
      if (isCorrect) correct++; else storage.addWrong(this.data.quizId, q);
    });
    wx.redirectTo({
      url: '/pages/result/result?quizId=' + this.data.quizId + '&correct=' + correct + '&total=' + this.data.examQuestions.length + '&from=exam'
    });
  }
});
