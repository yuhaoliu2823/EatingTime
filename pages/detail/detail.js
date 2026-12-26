const { recipes } = require('../../data/recipes');

Page({
  data: {
    recipe: null,
    inMenu: false,
    menuCount: 0
  },

  onLoad(options) {
    const id = options.id;
    const recipe = recipes.find(r => r.id === id);
    if (!recipe) {
      wx.showToast({ title: '菜谱不存在', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 1500);
      return;
    }
    const ingredientGroups = {
      main: recipe.ingredients.filter(item => item.type === '主料'),
      secondary: recipe.ingredients.filter(item => item.type === '辅料'),
      seasoning: recipe.ingredients.filter(item => item.type === '调料')
    };
    this.setData({ recipe, ingredientGroups });
    this.checkMenuStatus();
  },

  onShow() {
    this.checkMenuStatus();
  },

  checkMenuStatus() {
    if (!this.data.recipe) {
      return;
    }
    const app = getApp();
    const menu = app.globalData.todayMenu;
    const inMenu = menu.dishes.some(d => d.id === this.data.recipe.id);
    this.setData({ inMenu, menuCount: menu.dishes.length });
  },

  onAddToMenu() {
    const app = getApp();
    const menu = app.globalData.todayMenu;
    if (menu.dishes.length >= 4) {
      wx.showToast({ title: '菜单最多4道菜', icon: 'none' });
      return;
    }
    if (menu.dishes.some(d => d.id === this.data.recipe.id)) {
      wx.showToast({ title: '已在菜单中', icon: 'none' });
      return;
    }
    const recipe = this.data.recipe;
    const snapshot = {
      id: recipe.id,
      name: recipe.name,
      category: recipe.category,
      minutes: recipe.minutes,
      ingredients: recipe.ingredients,
      steps: recipe.steps,
      contentVersion: recipe.contentVersion
    };
    menu.dishes.push(snapshot);
    wx.setStorageSync('todayMenu', menu);
    this.setData({ inMenu: true, menuCount: menu.dishes.length });
    wx.showToast({ title: '已加入今日菜单', icon: 'success' });
  },

  onViewMenu() {
    wx.switchTab({ url: '/pages/menu/menu' });
  }
});
