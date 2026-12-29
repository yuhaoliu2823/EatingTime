const { recipes } = require('../../data/recipes');
const { canEditMenu, getTargetDate, setTargetDate, isMenuDate, getMenu, addRecipe } = require('../../utils/menus');

Page({
  data: {
    recipe: null,
    menuDate: '',
    readOnly: false,
    inMenu: false,
    menuCount: 0
  },

  onLoad(options) {
    const menuDate = isMenuDate(options.date) ? options.date : getTargetDate();
    const current = recipes.find(recipe => recipe.id === options.id);
    const saved = options.fromMenu === '1'
      ? getMenu(menuDate).dishes.find(dish => dish.id === options.id)
      : null;
    const recipe = saved ? { ...current, ...saved } : current;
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
    this.setData({ recipe, ingredientGroups, menuDate });
  },

  onShow() {
    this.checkMenuStatus();
  },

  checkMenuStatus() {
    const { recipe, menuDate } = this.data;
    if (!recipe) return;
    const menu = getMenu(menuDate);
    this.setData({
      readOnly: !canEditMenu(menuDate),
      inMenu: menu.dishes.some(dish => dish.id === recipe.id),
      menuCount: menu.dishes.length
    });
  },

  onAddToMenu() {
    const { recipe, menuDate } = this.data;
    const error = addRecipe(menuDate, recipe);
    this.checkMenuStatus();
    wx.showToast({ title: error || '已加入当天菜单', icon: error ? 'none' : 'success' });
  },

  onViewMenu() {
    setTargetDate(this.data.menuDate);
    wx.switchTab({ url: '/pages/menu/menu' });
  }
});
