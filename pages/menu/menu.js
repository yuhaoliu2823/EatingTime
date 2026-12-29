const { dateFromToday, planningDates, canEditMenu, getTargetDate, setTargetDate, isMenuDate, getMenu, saveMenu } = require('../../utils/menus');

Page({
  data: {
    menuDate: '',
    dateStr: '',
    historyEnd: '',
    planningDays: [],
    isHistory: false,
    dishes: [],
    status: 'pending'
  },

  onLoad(options) {
    const date = options.date;
    if (canEditMenu(date)) setTargetDate(date);
    this.targetDate = getTargetDate();
    this.loadMenu(isMenuDate(date) && date < dateFromToday(0) ? date : this.targetDate);
  },

  onShow() {
    const target = getTargetDate();
    const date = this.targetDate === target ? this.data.menuDate : target;
    this.targetDate = target;
    this.loadMenu(date || target);
  },

  loadMenu(date) {
    const menu = getMenu(date);
    const day = new Date(date + 'T12:00:00');
    const weekday = '日一二三四五六'[day.getDay()];
    this.setData({
      menuDate: date,
      dateStr: `${day.getMonth() + 1}月${day.getDate()}日 周${weekday}`,
      historyEnd: dateFromToday(-1),
      planningDays: planningDates(),
      isHistory: date < dateFromToday(0),
      dishes: menu.dishes,
      status: menu.status
    });
  },

  onPlanningDayTap(e) {
    const date = e.currentTarget.dataset.date;
    if (!canEditMenu(date)) {
      this.onShow();
      return;
    }
    setTargetDate(date);
    this.targetDate = date;
    this.loadMenu(date);
  },

  onHistoryDateChange(e) {
    const date = e.detail.value;
    if (isMenuDate(date) && date < dateFromToday(0)) this.loadMenu(date);
  },

  onRemoveDish(e) {
    const id = e.currentTarget.dataset.id;
    this.confirmMenuChange('移除菜品', '确定从当天菜单中移除这道菜吗？', menu => {
      menu.dishes = menu.dishes.filter(dish => dish.id !== id);
      menu.status = 'pending';
    });
  },

  onViewDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/detail/detail?id=${id}&date=${this.data.menuDate}&fromMenu=1` });
  },

  onComplete() {
    this.confirmMenuChange('标记完成', '确认当天菜单已完成？', menu => {
      if (menu.dishes.length > 0) menu.status = 'completed';
    });
  },

  onModify() {
    this.confirmMenuChange('修改菜单', '修改后将恢复为待做状态，是否继续？', menu => {
      menu.status = 'pending';
    });
  },

  confirmMenuChange(title, content, update) {
    const date = this.data.menuDate;
    if (!canEditMenu(date)) return;

    wx.showModal({
      title,
      content,
      success: res => {
        if (!res.confirm) return;
        if (!canEditMenu(date)) {
          this.loadMenu(date);
          wx.showToast({ title: '该日期已过，只能查看', icon: 'none' });
          return;
        }
        const menu = getMenu(date);
        update(menu);
        saveMenu(menu);
        this.loadMenu(date);
      }
    });
  },

  onShareAppMessage() {
    return {
      title: `今晚吃啥 · ${this.data.dateStr}菜单`,
      path: `/pages/menu/menu?date=${this.data.menuDate}`
    };
  },

  onGoPick() {
    const date = this.data.menuDate;
    if (!canEditMenu(date)) return;
    setTargetDate(date);
    wx.switchTab({ url: '/pages/index/index' });
  }
});
