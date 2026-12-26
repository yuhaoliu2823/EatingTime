Page({
  data: {},
  onRetry() {
    wx.reLaunch({ url: '/pages/index/index' });
  }
});
