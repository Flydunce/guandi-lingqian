// 签录本地存储（只存本机，不上传）

var KEY = 'gd_signs_hist_v1';
var MAX = 200;

function load() {
  try {
    var v = wx.getStorageSync(KEY);
    if (!v) return [];
    if (typeof v === 'string') v = JSON.parse(v);
    return Array.isArray(v) ? v : [];
  } catch (e) {
    return [];
  }
}

function save(list) {
  try { wx.setStorageSync(KEY, list.slice(0, MAX)); } catch (e) {}
}

function add(entry) {
  var list = load();
  list.unshift(entry);
  save(list);
}

function clear() {
  try { wx.removeStorageSync(KEY); } catch (e) {}
}

function todayRange() {
  var d = new Date();
  var start = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  var end = start + 24 * 3600 * 1000;
  return { start: start, end: end };
}

module.exports = { KEY: KEY, load: load, save: save, add: add, clear: clear, todayRange: todayRange };
