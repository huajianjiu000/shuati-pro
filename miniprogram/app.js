App({
  globalData: {
    userInfo: null,
    isVip: false,
    currentQuizId: null,
    quizData: null,
    wrongList: [],
    baseUrl: 'https://api.shuatipro.cn'
  },
  onLaunch() {
    const wrongList = wx.getStorageSync('wrongList') || [];
    this.globalData.wrongList = wrongList;
    const vip = wx.getStorageSync('isVip') || false;
    this.globalData.isVip = vip;
  }
});
