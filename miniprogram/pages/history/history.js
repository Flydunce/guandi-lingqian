var logic = require('../../utils/logic.js');
var store = require('../../utils/store.js');
var card = require('../../utils/card.js');

Page({
  data: {
    items: [],
    hasItems: false
  },

  onShow: function () {
    this.render();
  },

  render: function () {
    var list = store.load();
    var items = [];
    list.forEach(function (e, i) {
      var rec = logic.byId[e.id];
      if (!rec) return;
      var cat = logic.catOf(e.cat);
      items.push({
        i: i,
        id: e.id,
        no: '第' + logic.cn(e.id) + '签',
        extra: '　' + rec.luck + '　' + rec.name,
        luck: rec.luck,
        luckClass: logic.luckClassOf(rec.luck),
        meta: logic.fmtTime(e.t) + '　问：' + (cat ? cat.label : '—') +
          (e.q ? '「' + e.q + '」' : '') + (e.name ? '　' + e.name : '')
      });
    });
    this.setData({ items: items, hasItems: items.length > 0 });
  },

  onOpen: function (e) {
    var entry = store.load()[+e.currentTarget.dataset.i];
    if (!entry) return;
    var rec = logic.byId[entry.id];
    if (!rec) return;
    wx.navigateTo({
      url: '/pages/result/result?id=' + entry.id +
        '&mode=read&cat=' + encodeURIComponent(entry.cat || '') +
        '&q=' + encodeURIComponent(entry.q || '') +
        '&name=' + encodeURIComponent(entry.name || '') +
        '&t=' + (entry.t || Date.now())
    });
  },

  onExport: function (e) {
    var entry = store.load()[+e.currentTarget.dataset.i];
    if (!entry) return;
    var rec = logic.byId[entry.id];
    if (!rec) return;
    var c = logic.catOf(entry.cat);
    var meta = {
      catId: (c && c.id !== 'qita') ? c.id : '',
      catLabel: (c && c.id !== 'qita') ? c.label : '',
      question: entry.q || '',
      who: entry.name || '',
      t: entry.t
    };
    card.exportSign(this, rec, meta);
  },

  onClear: function () {
    var n = this.data.items.length;
    if (!n) {
      wx.showToast({ title: '签录已是空的', icon: 'none' });
      return;
    }
    var that = this;
    wx.showModal({
      title: '清空签录',
      content: '确定清空本机全部 ' + n + ' 条签录？清空后不可恢复（已导出的签图不受影响）。',
      confirmText: '清空',
      confirmColor: '#a8392a',
      success: function (res) {
        if (!res.confirm) return;
        store.clear();
        that.render();
        wx.showToast({ title: '签录已清空', icon: 'none' });
      }
    });
  },

  onShareAppMessage: function () {
    return {
      title: '关帝灵签 · 一百签民俗文献与解签',
      path: '/pages/home/home'
    };
  }
});
