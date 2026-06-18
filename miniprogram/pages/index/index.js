// pages/index/index.js
const app = getApp();
const api = require('../../utils/api');
const storage = require('../../utils/storage');

Page({
  data: {
    quizList: [],
    isVip: false,
    uploading: false
  },
  onShow() {
    this.loadQuizList();
    this.setData({ isVip: app.globalData.isVip });
  },
  loadQuizList() {
    const history = storage.get(storage.STORAGE_KEYS.QUIZ_HISTORY) || [];
    this.setData({ quizList: history });
  },
  handleUpload() {
    if (this.data.uploading) return;
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['txt', 'docx', 'pdf', 'png', 'jpg', 'jpeg'],
      success: (res) => {
        const file = res.tempFiles[0];
        if (file.size > 10 * 1024 * 1024) {
          wx.showToast({ title: '文件不能超过10MB', icon: 'none' });
          return;
        }
        this.doUpload(file.path, file.name);
      }
    });
  },
  doUpload(filePath, fileName) {
    this.setData({ uploading: true });
    wx.showLoading({ title: 'AI正在生成题库...', mask: true });

    api.uploadDoc(filePath, fileName).then(res => {
      wx.hideLoading();
      this.setData({ uploading: false });
      if (res.success) {
        this.saveToHistory(res.data);
        wx.navigateTo({ url: '/pages/preview/preview?quizId=' + res.data.id });
      } else {
        wx.showToast({ title: res.message || '生成失败', icon: 'none' });
      }
    }).catch(err => {
      wx.hideLoading();
      this.setData({ uploading: false });
      wx.showToast({ title: '网络异常，请重试', icon: 'none' });
    });
  },
  saveToHistory(quiz) {
    let history = storage.get(storage.STORAGE_KEYS.QUIZ_HISTORY) || [];
    history = history.filter(item => item.id !== quiz.id);
    history.unshift({
      id: quiz.id,
      name: quiz.name,
      questionCount: quiz.questionCount,
      createTime: quiz.createTime,
      free: quiz.free !== false,
      progress: 0
    });
    if (history.length > 20) history.pop();
    storage.set(storage.STORAGE_KEYS.QUIZ_HISTORY, history);
    this.loadQuizList();
  },
  openQuiz(e) {
    const quizId = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/preview/preview?quizId=' + quizId });
  },
  goVip() {
    wx.navigateTo({ url: '/pages/pay/pay' });
  }
});
