const app = getApp();

Page({
  data: {
    dateStr: '',
    dishes: [],
    status: 'pending',
    showConfirm: false
  },

  onLoad() {
    this.loadMenu();
  },

  onShow() {
    this.loadMenu();
  },

  loadMenu() {
    const today = new Date();
    const dateStr = `${today.getFullYear()}年${today.getMonth() + 1}月${today.getDate()}日`;
    const weekStr = ['日','一','二','三','四','五','六'][today.getDay()];
    const menu = app.globalData.todayMenu;
    this.setData({
      dateStr: `${dateStr} 周${weekStr}`,
      dishes: menu.dishes,
      status: menu.status
    });
  },

  onRemoveDish(e) {
    const index = e.currentTarget.dataset.index;
    wx.showModal({
      title: '移除菜品',
      content: '确定从今日菜单中移除这道菜吗？',
      success: (res) => {
        if (res.confirm) {
          const menu = app.globalData.todayMenu;
          menu.dishes.splice(index, 1);
          if (menu.dishes.length === 0) {
            menu.status = 'pending';
          }
          wx.setStorageSync('todayMenu', menu);
          this.setData({
            dishes: menu.dishes,
            status: menu.status
          });
        }
      }
    });
  },

  onViewDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/detail/detail?id=${id}` });
  },

  onComplete() {
    if (this.data.dishes.length === 0) {
      wx.showToast({ title: '菜单为空，无法标记完成', icon: 'none' });
      return;
    }
    wx.showModal({
      title: '标记完成',
      content: '确认今日菜单已完成？',
      success: (res) => {
        if (res.confirm) {
          const menu = app.globalData.todayMenu;
          menu.status = 'completed';
          wx.setStorageSync('todayMenu', menu);
          this.setData({ status: 'completed' });
          wx.showToast({ title: '已完成', icon: 'success' });
        }
      }
    });
  },

  onModify() {
    wx.showModal({
      title: '修改菜单',
      content: '修改后将恢复为"待做"状态，是否继续？',
      success: (res) => {
        if (res.confirm) {
          const menu = app.globalData.todayMenu;
          menu.status = 'pending';
          wx.setStorageSync('todayMenu', menu);
          this.setData({ status: 'pending' });
        }
      }
    });
  },

  onShareAppMessage() {
    return {
      title: '今晚吃啥 - 看看今天的菜单',
      path: '/pages/menu/menu'
    };
  },

  onGoPick() {
    wx.switchTab({ url: '/pages/index/index' });
  }
});
