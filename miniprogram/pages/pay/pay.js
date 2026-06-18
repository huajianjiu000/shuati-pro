const app = getApp();
const api = require('../../utils/api');
const storage = require('../../utils/storage');
Page({
  data: { selectedPlan: 'quarter', price: '39.9', prices: { month: '19.9', quarter: '39.9', year: '99.9' } },
  selectPlan(e) {
    const plan = e.currentTarget.dataset.plan;
    this.setData({ selectedPlan: plan, price: this.data.prices[plan] });
  },
  doPay() {
    wx.showLoading({ title: '拉起支付...' });
    api.createOrder('vip_' + this.data.selectedPlan).then(res => {
      wx.hideLoading();
      wx.requestPayment({
        timeStamp: res.timeStamp,
        nonceStr: res.nonceStr,
        package: res.package,
        signType: 'MD5',
        paySign: res.paySign,
        success: () => {
          app.globalData.isVip = true;
          storage.set(storage.STORAGE_KEYS.IS_VIP, true);
          wx.showToast({ title: '开通成功!', icon: 'success' });
          setTimeout(() => wx.navigateBack(), 1500);
        },
        fail: () => { wx.showToast({ title: '支付取消', icon: 'none' }); }
      });
    }).catch(() => {
      wx.hideLoading();
      wx.showToast({ title: '创建订单失败', icon: 'none' });
    });
  }
});
