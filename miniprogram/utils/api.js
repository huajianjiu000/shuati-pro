// 后端API通信模块
const BASE_URL = 'https://api.shuatipro.cn';

function request(url, options = {}) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: BASE_URL + url,
      method: options.method || 'GET',
      data: options.data || {},
      header: {
        'Content-Type': 'application/json',
        'Authorization': wx.getStorageSync('token') || ''
      },
      success(res) {
        if (res.statusCode === 200) resolve(res.data);
        else reject(res.data);
      },
      fail: reject
    });
  });
}

module.exports = {
  // 上传文档生成题库
  uploadDoc(filePath, fileName) {
    return new Promise((resolve, reject) => {
      wx.uploadFile({
        url: BASE_URL + '/api/upload',
        filePath,
        name: 'file',
        header: { 'Authorization': wx.getStorageSync('token') || '' },
        success(res) { resolve(JSON.parse(res.data)); },
        fail: reject
      });
    });
  },
  // 获取题库详情
  getQuiz(quizId) { return request('/api/quiz/' + quizId); },
  // 获取题目列表
  getQuestions(quizId) { return request('/api/quiz/' + quizId + '/questions'); },
  // 提交错题
  reportWrong(quizId, questionId) {
    return request('/api/quiz/' + quizId + '/wrong', { method: 'POST', data: { questionId } });
  },
  // 创建支付订单
  createOrder(quizId) { return request('/api/pay/order', { method: 'POST', data: { quizId } }); },
  // 检查VIP状态
  checkVip() { return request('/api/user/vip'); },
  // 微信登录
  login(code) { return request('/api/login', { method: 'POST', data: { code } }); }
};
