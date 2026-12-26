const { recipes, ingredients, excludedIngredientIds } = require('../../data/recipes');
Page({
  data: {
    searchKeyword: '',
    showIngredientFilter: false,
    ingredientCategories: [],
    quickIngredients: [],
    selectedIngredientIds: [],
    selectedIngredientName: '',
    recommendationHeading: '今日推荐',
    recommendationSubheading: '先看看今晚可以做什么',
    allRecipes: [],
    filteredRecipes: [],
    randomRecipe: null,
    showRandomModal: false,
    categoryFilter: '全部',
    categories: ['全部', '荤菜', '素菜', '汤', '主食']
  },

  onLoad() {
    const saved = wx.getStorageSync('selectedIngredientIds') || [];
    const selectableIngredients = ingredients.filter(item => item.category !== '调料');
    const cats = this.groupIngredients(selectableIngredients);
    const quickIngredientIds = ['i001', 'i002', 'i009', 'i014', 'i015', 'i016', 'i026', 'i029'];
    this.setData({
      allRecipes: recipes,
      ingredientCategories: this.markIngredients(cats, saved),
      quickIngredients: this.markIngredients([{
        items: selectableIngredients.filter(item => quickIngredientIds.includes(item.id))
      }], saved)[0].items,
      selectedIngredientIds: saved,
      selectedIngredientName: this.getIngredientName(saved[0]),
      recommendationHeading: saved.length ? `围绕 ${this.getIngredientName(saved[0])} 推荐` : '今日推荐',
      recommendationSubheading: saved.length ? '这些菜都能用上你选的食材' : '先看看今晚可以做什么'
    });
    this.applyFilters(saved, '');
  },

  groupIngredients(list) {
    const map = {};
    list.forEach(item => {
      if (!map[item.category]) map[item.category] = [];
      map[item.category].push(item);
    });
    return Object.keys(map).map(k => ({ category: k, items: map[k] }));
  },

  getIngredientName(id) {
    const ingredient = ingredients.find(item => item.id === id);
    return ingredient ? ingredient.name : '';
  },

  markIngredients(categories, selectedIds) {
    return categories.map(group => ({
      ...group,
      items: group.items.map(item => ({
        ...item,
        emoji: item.emoji || this.getIngredientEmoji(item.category),
        selected: selectedIds.includes(item.id)
      }))
    }));
  },

  getIngredientEmoji(category) {
    if (category === '蔬菜' || category === '调味蔬菜') return '🥬';
    if (category === '肉类') return '🥩';
    if (category === '水产') return '🐟';
    if (category === '豆制品') return '🧈';
    if (category === '主食') return '🍚';
    if (category === '干货') return '🥫';
    if (category === '菌菇') return '🍄';
    return '🥚';
  },

  onSearchInput(e) {
    const keyword = e.detail.value;
    this.setData({ searchKeyword: keyword });
    this.applyFilters(this.data.selectedIngredientIds, keyword);
  },

  clearSearch() {
    this.setData({ searchKeyword: '' });
    this.applyFilters(this.data.selectedIngredientIds, '');
  },

  toggleIngredientFilter() {
    this.setData({ showIngredientFilter: !this.data.showIngredientFilter });
  },

  onIngredientTap(e) {
    const id = e.currentTarget.dataset.id;
    const selected = this.data.selectedIngredientIds[0] === id ? [] : [id];
    wx.setStorageSync('selectedIngredientIds', selected);
    this.setData({
      selectedIngredientIds: selected,
      selectedIngredientName: this.getIngredientName(selected[0]),
      recommendationHeading: selected.length ? `围绕 ${this.getIngredientName(selected[0])} 推荐` : '今日推荐',
      recommendationSubheading: selected.length ? '这些菜都能用上你选的食材' : '先看看今晚可以做什么',
      ingredientCategories: this.markIngredients(this.data.ingredientCategories, selected),
      quickIngredients: this.data.quickIngredients.map(item => ({ ...item, selected: selected.includes(item.id) }))
    });
    this.applyFilters(selected, this.data.searchKeyword);
  },

  clearIngredients() {
    wx.setStorageSync('selectedIngredientIds', []);
    this.setData({
      selectedIngredientIds: [],
      selectedIngredientName: '',
      recommendationHeading: '今日推荐',
      recommendationSubheading: '先看看今晚可以做什么',
      ingredientCategories: this.markIngredients(this.data.ingredientCategories, []),
      quickIngredients: this.data.quickIngredients.map(item => ({ ...item, selected: false }))
    });
    this.applyFilters([], this.data.searchKeyword);
  },

  onCategoryTap(e) {
    const cat = e.currentTarget.dataset.cat;
    this.setData({ categoryFilter: cat });
    this.applyFilters(this.data.selectedIngredientIds, this.data.searchKeyword);
  },

  applyFilters(selectedIds, keyword) {
    let list = this.data.allRecipes;

    // 排除忌口
    list = list.filter(r => !r.ingredients.some(ing => excludedIngredientIds.includes(ing.id)));

    // 分类筛选
    if (this.data.categoryFilter !== '全部') {
      list = list.filter(r => r.category === this.data.categoryFilter);
    }

    // 搜索
    if (keyword) {
      const kw = keyword.toLowerCase();
      list = list.filter(r =>
        r.name.toLowerCase().includes(kw) ||
        (r.aliases || []).some(a => a.toLowerCase().includes(kw))
      );
    }

    // 食材筛选
    if (selectedIds.length > 0) {
      list = list.filter(r =>
        r.ingredients.some(ing => selectedIds.includes(ing.id))
      );
    }

    // 排序：主料全匹配优先，再按缺少主料数，再按时间
    list = list.map(r => {
      const mainIds = r.ingredients.filter(ing => ing.type === '主料').map(ing => ing.id);
      const mainIngredientNames = r.ingredients
        .filter(ing => ing.type === '主料')
        .map(ing => ing.name)
        .join('、');
      const matched = mainIds.filter(id => selectedIds.includes(id)).length;
      const missing = mainIds.length - matched;
      const allMatch = missing === 0;
      return {
        ...r,
        _matched: matched,
        _missing: missing,
        _allMatch: allMatch,
        _selectedMatchType: mainIds.includes(selectedIds[0]) ? 'main' : 'other',
        _mainIngredientNames: mainIngredientNames,
        _coverEmoji: r.category === '素菜' ? '🥬' : r.category === '汤' ? '🍲' : r.category === '主食' ? '🍚' : '🍳'
      };
    });

    list.sort((a, b) => {
      if (selectedIds.length > 0 && a._selectedMatchType !== b._selectedMatchType) {
        return a._selectedMatchType === 'main' ? -1 : 1;
      }
      if (selectedIds.length > 0 && a._allMatch !== b._allMatch) return b._allMatch - a._allMatch;
      if (selectedIds.length > 0 && a._missing !== b._missing) return a._missing - b._missing;
      if (a.minutes !== b.minutes) return a.minutes - b.minutes;
      return a.id.localeCompare(b.id);
    });

    this.setData({ filteredRecipes: list });
  },

  getMainIngredients(recipe) {
    return recipe.ingredients.filter(i => i.type === '主料');
  },

  onRecipeTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/detail/detail?id=${id}` });
  },

  onRandomTap() {
    const candidates = this.data.filteredRecipes;
    if (candidates.length === 0) {
      wx.showToast({ title: '没有可推荐的菜，请调整筛选条件', icon: 'none' });
      return;
    }
    const recipe = candidates[Math.floor(Math.random() * candidates.length)];
    this.setData({ randomRecipe: recipe, showRandomModal: true });
  },

  closeRandomModal() {
    this.setData({ showRandomModal: false });
  },

  changeRandom() {
    const candidates = this.data.filteredRecipes;
    if (candidates.length <= 1) {
      wx.showToast({ title: '只有这一道菜可选', icon: 'none' });
      return;
    }
    let next;
    do {
      next = candidates[Math.floor(Math.random() * candidates.length)];
    } while (next.id === this.data.randomRecipe.id);
    this.setData({ randomRecipe: next });
  },

  confirmRandom() {
    const recipe = this.data.randomRecipe;
    this.addToMenu(recipe);
    this.setData({ showRandomModal: false });
  },

  addToMenu(recipe) {
    const app = getApp();
    const menu = app.globalData.todayMenu;
    if (menu.dishes.length >= 4) {
      wx.showToast({ title: '菜单最多4道菜', icon: 'none' });
      return;
    }
    if (menu.dishes.some(d => d.id === recipe.id)) {
      wx.showToast({ title: '这道菜已经在菜单里了', icon: 'none' });
      return;
    }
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
    wx.showToast({ title: '已加入今日菜单', icon: 'success' });
  },

  onAddTap(e) {
    const id = e.currentTarget.dataset.id;
    const recipe = this.data.allRecipes.find(r => r.id === id);
    if (recipe) this.addToMenu(recipe);
  }
});
