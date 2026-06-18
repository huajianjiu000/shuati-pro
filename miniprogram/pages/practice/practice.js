const app = getApp();
const storage = require('../../utils/storage');

Page({
  data: {
    mode: 'random',
    questions: [],
    currentIndex: 0,
    currentQuestion: null,
    selectedAnswer: '',
    showAnswer: false,
    progress: 0,
    quizId: ''
  },
  onLoad(options) {
    if (options.quizId) {
      this.setData({ quizId: options.quizId });
      this.loadQuestions(options.quizId);
    }
  },
  loadQuestions(quizId) {
    const progress = storage.getProgress(quizId);
    // 从本地或API加载题目
    const quizHistory = storage.get(storage.STORAGE_KEYS.QUIZ_HISTORY) || [];
    const quiz = quizHistory.find(q => q.id === quizId);
    if (quiz && quiz.questions) {
      const questions = this.data.mode === 'random' ? this.shuffle([...quiz.questions]) : quiz.questions;
      this.setData({
        questions,
        currentIndex: progress.current || 0,
        currentQuestion: questions[progress.current || 0] || null,
        progress: questions.length > 0 ? ((progress.current || 0) / questions.length) * 100 : 0
      });
    } else {
      wx.showToast({ title: '题库数据加载失败', icon: 'none' });
    }
  },
  switchMode(e) {
    const mode = e.currentTarget.dataset.mode;
    const questions = mode === 'random' ? this.shuffle([...this.data.questions]) :
      (storage.get(storage.STORAGE_KEYS.QUIZ_HISTORY) || []).find(q => q.id === this.data.quizId)?.questions || this.data.questions;
    this.setData({ mode, questions, currentIndex: 0, currentQuestion: questions[0] || null, showAnswer: false, selectedAnswer: '', progress: 0 });
  },
  onSelect(e) { this.setData({ selectedAnswer: e.detail }); },
  checkAnswer() {
    if (!this.data.selectedAnswer) return;
    this.setData({ showAnswer: true });
    const q = this.data.currentQuestion;
    if (q.type === 'judge') {
      const correct = this.data.selectedAnswer === q.answer;
      if (!correct) storage.addWrong(this.data.quizId, q);
    } else {
      const correct = JSON.stringify(this.data.selectedAnswer.sort()) === JSON.stringify(q.answer.sort());
      if (!correct) storage.addWrong(this.data.quizId, q);
    }
  },
  nextQuestion() {
    const next = this.data.currentIndex + 1;
    if (next >= this.data.questions.length) {
      wx.redirectTo({ url: '/pages/result/result?quizId=' + this.data.quizId + '&correct=0&total=' + this.data.questions.length });
      return;
    }
    this.setData({
      currentIndex: next, currentQuestion: this.data.questions[next],
      showAnswer: false, selectedAnswer: '',
      progress: (next / this.data.questions.length) * 100
    });
    storage.saveProgress(this.data.quizId, { current: next, total: this.data.questions.length });
  },
  prevQuestion() {
    if (this.data.currentIndex <= 0) return;
    const prev = this.data.currentIndex - 1;
    this.setData({
      currentIndex: prev, currentQuestion: this.data.questions[prev],
      showAnswer: false, selectedAnswer: '',
      progress: (prev / this.data.questions.length) * 100
    });
  },
  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
});
