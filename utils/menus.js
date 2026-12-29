const { formatTime } = require('./util');

let targetDate;

function dateFromToday(offset, today = new Date()) {
  const day = new Date(today.getTime());
  day.setDate(day.getDate() + offset);
  return formatTime(day);
}

function planningDates(today = new Date()) {
  return ['今天', '明天', '后天', '大后天'].map((label, offset) => {
    const date = dateFromToday(offset, today);
    return { label, date, shortDate: date.slice(5).replace('-', '/') };
  });
}

function canEditMenu(date) {
  return planningDates().some(day => day.date === date);
}

function getTargetDate() {
  if (!canEditMenu(targetDate)) targetDate = dateFromToday(0);
  return targetDate;
}

function setTargetDate(date) {
  if (canEditMenu(date)) targetDate = date;
}

function isMenuDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const day = new Date(date + 'T12:00:00');
  return formatTime(day) === date;
}

function getMenu(date) {
  const stored = wx.getStorageSync('menu:' + date);
  if (stored) return stored;

  // Earlier versions saved a single menu, which can still be opened on its original date.
  const legacy = wx.getStorageSync('todayMenu');
  if (legacy && legacy.date === date && Array.isArray(legacy.dishes)) return legacy;

  return { date, dishes: [], status: 'pending' };
}

function saveMenu(menu) {
  wx.setStorageSync('menu:' + menu.date, menu);
}

function addRecipe(date, recipe) {
  if (!canEditMenu(date)) return '该日期已过，请重新选择点菜日期';
  const menu = getMenu(date);
  if (menu.dishes.some(dish => dish.id === recipe.id)) return '这道菜已经在当天菜单里';
  if (menu.dishes.length >= 4) return '每天最多添加4道菜';

  const { id, name, category, minutes, difficulty, ingredients, steps, contentVersion } = recipe;
  menu.dishes.push({ id, name, category, minutes, difficulty, ingredients, steps, contentVersion });
  menu.status = 'pending';
  saveMenu(menu);
  return '';
}

module.exports = {
  dateFromToday,
  planningDates,
  canEditMenu,
  getTargetDate,
  setTargetDate,
  isMenuDate,
  getMenu,
  saveMenu,
  addRecipe
};
