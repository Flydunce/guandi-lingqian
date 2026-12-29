var logic = require('../../utils/logic.js');
var card = require('../../utils/card.js');

var CATS_SIMPLE = logic.CATS.map(function (c) {
  return { id: c.id, label: c.label };
});

function dec(v) {
  if (!v) return '';
  try { return decodeURIComponent(v); } catch (e) { return String(v); }
}

function toItems(arr) {
  return (arr || []).map(function (t, i) { return { k: i, t: t }; });
}

Page({
  data: {
    rec: null,
    ticketNo: '',
    poemLines: [],
    luckClass: 'flat',
    cats: CATS_SIMPLE,
    activeCat: '',
    cat: '',
    mode: 'read',
    q: '',
    who: '',
    t: 0,
    verdict: {},
    syItems: [],
    jieyueParas: [],
    zhanyanParas: [],
    shiyiParas: [],
    dongpoLines: [],
    bixianLines: [],
    story: { name: '', lack: false, note: '', paras: [], footNote: '' },
    open: { shengyi: true, jieyue: true, zhanyan: true, story: true, shiyi: false, verse: false }
  },

  onLoad: function (options) {
    options = options || {};
    var rec = logic.byId[+options.id];
    if (!rec) {
      wx.showToast({ title: '没有找到这一签', icon: 'none' });
      return;
    }
    var poem = logic.poemLines(rec);
    var story = logic.buildStory(rec);
    story.paras = toItems(story.paras);
    var mode = options.mode === 'ask' ? 'ask' : 'read';
    var cat = dec(options.cat);
    var q = dec(options.q);
    var who = dec(options.name);
    var t = +options.t || Date.now();

    this.setData({
      rec: rec,
      ticketNo: '第 ' + logic.cn(rec.id) + ' 签',
      poemLines: poem.map(function (line, i) {
        return { k: i, t: line, last: i === poem.length - 1 };
      }),
      luckClass: logic.luckClassOf(rec.luck),
      activeCat: cat,
      cat: cat,
      mode: mode,
      q: q,
      who: who,
      t: t,
      jieyueParas: toItems(logic.paras(rec.jieyue)),
      zhanyanParas: toItems(logic.paras(rec.zhanyan)),
      shiyiParas: toItems(logic.paras(rec.shiyi)),
      dongpoLines: toItems(logic.verseLines(rec.dongpo)),
      bixianLines: toItems(logic.verseLines(rec.bixian)),
      story: story
    });
    this.refreshVerdict();
  },

  refreshVerdict: function () {
    var d = this.data;
    if (!d.rec) return;
    var v = logic.buildVerdict(d.rec, d.activeCat, d.mode, d.cat, d.q);
    var sy = logic.buildSyItems(d.rec, d.activeCat).map(function (x, i) {
      return { k: i, text: x.text, hit: x.hit };
    });
    this.setData({ verdict: v, syItems: sy });
  },

  onPickResCat: function (e) {
    var id = e.currentTarget.dataset.id;
    if (id === this.data.activeCat) return;
    this.setData({ activeCat: id });
    this.refreshVerdict();
  },

  onToggleAcc: function (e) {
    var key = e.currentTarget.dataset.key;
    var open = {};
    Object.keys(this.data.open).forEach(function (k) {
      open[k] = k === key ? !this.data.open[k] : this.data.open[k];
    }, this);
    this.setData({ open: open });
  },

  onAgain: function () {
    var app = getApp();
    if (app && app.globalData) app.globalData.resetHome = true;
    wx.switchTab({ url: '/pages/home/home' });
  },

  onToIndex: function () {
    wx.switchTab({ url: '/pages/index/index' });
  },

  onCopy: function () {
    var rec = this.data.rec;
    if (!rec) return;
    var text = logic.buildCopyText(rec, this.data.activeCat);
    wx.setClipboardData({
      data: text,
      fail: function () {
        wx.showToast({ title: '复制失败，请稍后再试', icon: 'none' });
      }
    });
  },

  onExport: function () {
    var d = this.data;
    if (!d.rec) return;
    var meta = card.metaFrom(d.activeCat, d.cat, d.q, d.who, d.t);
    card.exportSign(this, d.rec, meta);
  },

  onShareAppMessage: function () {
    var rec = this.data.rec;
    if (rec) {
      return {
        title: '关帝灵签 · 第' + logic.cn(rec.id) + '签 · ' + rec.luck + ' · ' + rec.name,
        path: '/pages/result/result?id=' + rec.id + '&mode=read'
      };
    }
    return {
      title: '关帝灵签 · 一百签民俗文献与解签',
      path: '/pages/home/home'
    };
  }
});
