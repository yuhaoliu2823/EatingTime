App({
  globalData: {
    userInfo: null,
    todayMenu: {
      date: '',
      dishes: [],
      status: 'pending'
    }
  },
  onLaunch() {
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    this.globalData.todayMenu.date = dateStr;
    
    const menu = wx.getStorageSync('todayMenu');
    if (menu && menu.date === dateStr) {
      this.globalData.todayMenu = menu;
    }
  }
});
