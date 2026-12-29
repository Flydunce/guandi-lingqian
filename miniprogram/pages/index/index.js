var logic = require('../../utils/logic.js');

var SIGNS = logic.SIGNS;
// 筛选状态跨页面往返保留
var STATE = { luck: 'all', q: '' };

function filterList() {
  var q = STATE.q.trim().toLowerCase();
  return SIGNS.filter(function (s) {
    if (STATE.luck !== 'all' && s.luck !== STATE.luck) return false;
    if (!q) return true;
    return String(s.id) === q ||
      ('第' + logic.cn(s.id) + '签').indexOf(q) >= 0 ||
      s.name.indexOf(q) >= 0 ||
      s.poem.indexOf(q) >= 0 ||
      s.ganzhi.indexOf(q) >= 0 ||
      s.luck.indexOf(q) >= 0 ||
      s.shengyi.indexOf(q) >= 0 ||
      s.gushi.indexOf(q) >= 0 ||
      s.zhanyan.indexOf(q) >= 0 ||
      s.shiyi.indexOf(q) >= 0;
  });
}

Page({
  data: {
    q: '',
    luck: 'all',
    chips: [],
    list: []
  },

  onLoad: function () {
    var counts = {};
    SIGNS.forEach(function (s) { counts[s.luck] = (counts[s.luck] || 0) + 1; });
    var chips = [{ key: 'all', label: '全部', count: SIGNS.length }];
    logic.LUCK_ORDER.forEach(function (k) {
      if (counts[k]) chips.push({ key: k, label: k, count: counts[k] });
    });
    this.setData({ chips: chips });
    this.render();
  },

  onShow: function () {
    this.render();
  },

  render: function () {
    var list = filterList().map(function (s) {
      return {
        id: s.id,
        no: '第' + logic.cn(s.id) + '签',
        gz: s.ganzhi,
        name: s.name,
        luck: s.luck,
        luckClass: logic.luckClassOf(s.luck)
      };
    });
    this.setData({ list: list, q: STATE.q, luck: STATE.luck });
  },

  onSearch: function (e) {
    STATE.q = e.detail.value || '';
    this.render();
  },

  onFilter: function (e) {
    STATE.luck = e.currentTarget.dataset.key;
    this.render();
  },

  onOpen: function (e) {
    var id = +e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/result/result?id=' + id + '&mode=read' });
  },

  onShareAppMessage: function () {
    return {
      title: '关帝灵签 · 百签谱｜一百签民俗文献',
      path: '/pages/home/home'
    };
  }
});
