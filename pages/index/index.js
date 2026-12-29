const { recipes, ingredients, excludedIngredientIds } = require('../../data/recipes');
const { planningDates, getTargetDate, setTargetDate, addRecipe } = require('../../utils/menus');

const ingredientsById = new Map(ingredients.map(ingredient => [ingredient.id, ingredient]));
const meatSearchGroups = [
  { terms: ['猪肉', '猪'], ids: ['i006', 'i015', 'i017', 'i023', 'i054'] },
  { terms: ['鸡肉', '鸡'], ids: ['i011', 'i026', 'i053'] },
  { terms: ['牛肉', '牛'], ids: ['i051', 'i052'] }
];

function scoreSearchTerm(recipe, term) {
  const names = [recipe.name, ...(recipe.aliases || [])];
  if (names.some(name => name.toLowerCase() === term)) return 5;
  if (names.some(name => name.toLowerCase().includes(term))) return 4;
  if (recipe.category === term) return 3;

  let score = 0;
  for (const ingredient of recipe.ingredients) {
    const entry = ingredientsById.get(ingredient.id);
    const ingredientNames = [ingredient.name, ...(entry ? entry.aliases : [])];
    const matchesName = ingredientNames.some(name => name.toLowerCase().includes(term));
    const matchesCategory = entry && (entry.category === term || (term === '肉' && entry.category === '肉类'));
    const matchesGroup = meatSearchGroups.some(group => group.terms.includes(term) && group.ids.includes(ingredient.id));
    if (matchesName || matchesCategory || matchesGroup) {
      score = Math.max(score, ingredient.type === '主料' ? 2 : 1);
    }
  }
  return score;
}

Page({
  data: {
    searchKeyword: '',
    searchFocused: false,
    menuDate: '',
    planningDays: [],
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

  onShow() {
    this.setData({ menuDate: getTargetDate(), planningDays: planningDates() });
  },

  onPlanningDayTap(e) {
    setTargetDate(e.currentTarget.dataset.date);
    this.onShow();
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

  onSearchFocus() {
    this.setData({ searchFocused: true });
  },

  onSearchBlur() {
    this.setData({ searchFocused: false });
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

    // 食材筛选
    if (selectedIds.length > 0) {
      list = list.filter(r =>
        r.ingredients.some(ing => selectedIds.includes(ing.id))
      );
    }

    const searchTerms = keyword.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const searchScores = new Map();
    if (searchTerms.length) {
      list = list.filter(recipe => {
        const scores = searchTerms.map(term => scoreSearchTerm(recipe, term));
        if (scores.includes(0)) return false;
        searchScores.set(recipe.id, scores.reduce((sum, score) => sum + score, 0));
        return true;
      });
    }

    // 优先按搜索相关度排序，再按食材匹配和耗时排序。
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
      if (searchTerms.length) {
        const difference = searchScores.get(b.id) - searchScores.get(a.id);
        if (difference) return difference;
      }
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
    wx.navigateTo({ url: `/pages/detail/detail?id=${id}&date=${this.data.menuDate}` });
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
    const error = addRecipe(this.data.menuDate, recipe);
    const day = this.data.planningDays.find(item => item.date === this.data.menuDate);
    wx.showToast({ title: error || `已加入${day.label}菜单`, icon: error ? 'none' : 'success' });
  },

  onAddTap(e) {
    const id = e.currentTarget.dataset.id;
    const recipe = this.data.allRecipes.find(r => r.id === id);
    if (recipe) this.addToMenu(recipe);
  }
});
