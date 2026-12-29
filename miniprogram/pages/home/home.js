var logic = require('../../utils/logic.js');
var rand = require('../../utils/random.js');
var store = require('../../utils/store.js');

var CATS_SIMPLE = logic.CATS.map(function (c) {
  return { id: c.id, label: c.label };
});

function cupInit() { return { kind: 'cup-yang', tag: '' }; }

function buildSticks() {
  var n = 13;
  var list = [];
  for (var i = 0; i < n; i++) {
    var left = 10 + i * (280 / (n - 1)) + (Math.random() * 6 - 3);
    var h = 256 + Math.random() * 100;
    var r = Math.random() * 8 - 4;
    var cls = i % 3 === 0 ? 'stick-3n' : (i % 3 === 1 ? 'stick-3n1' : '');
    list.push({
      id: i,
      left: left.toFixed(1),
      h: h.toFixed(0),
      r: r.toFixed(1),
      cls: cls
    });
  }
  return list;
}

var DRAW_SUB = '心中默念所问，然后摇动签筒。';

Page({
  data: {
    step: 0,
    cats: CATS_SIMPLE,
    cat: '',
    q: '',
    name: '',
    shakeCats: false,
    todayText: '',

    // 问允
    cupA: cupInit(),
    cupB: cupInit(),
    askTossing: false,
    askStatus: { big: '', sub: '静心默想所问之事，然后掷杯。' },
    askBtnText: '掷杯',
    showToDraw: false,

    // 摇签
    sticks: [],
    tubeShaking: false,
    tubePopped: false,
    jumperText: '',
    drawStatus: { big: '', sub: DRAW_SUB },
    shakeText: '摇签',
    showConfirmBtn: false,
    showRead: false,
    showConfirmCups: false,
    ccA: cupInit(),
    ccB: cupInit(),
    confirmTossing: false
  },

  onLoad: function () {
    this._busy = false;
    this._pendingId = 0;
    this._navigating = false;
    this.setData({ sticks: buildSticks() });
  },

  onShow: function () {
    this._navigating = false;
    this._busy = false;
    var app = getApp();
    if (app && app.globalData && app.globalData.resetHome) {
      app.globalData.resetHome = false;
      this.resetAll();
    }
    this.refreshToday();
  },

  onShareAppMessage: function () {
    return {
      title: '关帝灵签 · 一百签民俗文献与解签',
      path: '/pages/home/home'
    };
  },

  /* ---------- 起心 ---------- */

  resetAll: function () {
    this._pendingId = 0;
    this.setData({
      step: 0,
      cat: '',
      q: '',
      name: '',
      shakeCats: false,
      cupA: cupInit(),
      cupB: cupInit(),
      askTossing: false,
      askStatus: { big: '', sub: '静心默想所问之事，然后掷杯。' },
      askBtnText: '掷杯',
      showToDraw: false,
      tubeShaking: false,
      tubePopped: false,
      jumperText: '',
      drawStatus: { big: '', sub: DRAW_SUB },
      shakeText: '摇签',
      showConfirmBtn: false,
      showRead: false,
      showConfirmCups: false,
      ccA: cupInit(),
      ccB: cupInit(),
      confirmTossing: false
    });
  },

  refreshToday: function () {
    var list = store.load();
    var r = store.todayRange();
    var today = list.filter(function (e) { return e.t >= r.start && e.t < r.end; });
    if (today.length) {
      var e = today[0];
      var rec = logic.byId[e.id];
      this.setData({
        todayText: '第' + logic.cn(e.id) + '签' + (rec ? ' · ' + rec.luck + ' · ' + rec.name : '')
      });
    } else if (this.data.todayText) {
      this.setData({ todayText: '' });
    }
  },

  onPickCat: function (e) {
    this.setData({ cat: e.currentTarget.dataset.id });
  },

  onQInput: function (e) {
    this.setData({ q: e.detail.value });
  },

  onNameInput: function (e) {
    this.setData({ name: e.detail.value });
  },

  onStart: function () {
    if (!this.data.cat) {
      var that = this;
      this.setData({ shakeCats: true });
      wx.showToast({ title: '先点选你要问的那一类事', icon: 'none' });
      setTimeout(function () { that.setData({ shakeCats: false }); }, 460);
      return;
    }
    this._busy = false;
    this.setData({
      step: 1,
      askTossing: false,
      cupA: cupInit(),
      cupB: cupInit(),
      askStatus: { big: '', sub: '静心默想所问之事，然后掷杯。' },
      askBtnText: '掷杯',
      showToDraw: false
    });
    wx.pageScrollTo({ scrollTop: 0, duration: 0 });
  },

  /* ---------- 问允：掷杯 ---------- */

  onTossAsk: function () {
    var that = this;
    if (this._busy) return;
    this._busy = true;
    this.setData({
      askTossing: true,
      showToDraw: false,
      cupA: cupInit(),
      cupB: cupInit(),
      askStatus: { big: '', sub: '杯落……' }
    });
    setTimeout(function () {
      rand.tossTwo(function (a, b) {
        var next = {
          askTossing: false,
          cupA: { kind: a ? 'cup-yang' : 'cup-yin', tag: a ? '阳' : '阴' },
          cupB: { kind: b ? 'cup-yang' : 'cup-yin', tag: b ? '阳' : '阴' }
        };
        if (a !== b) {
          next.askStatus = { big: '圣杯', sub: '一阴一阳，得圣杯。可往签筒，摇取一签。' };
          next.showToDraw = true;
          next.askBtnText = '再掷一次';
        } else if (a === 1 && b === 1) {
          next.askStatus = { big: '笑杯', sub: '两阳。旧说「笑杯」：或所问未明，或心尚未静；定一定神，可再掷。' };
          next.showToDraw = false;
        } else {
          next.askStatus = { big: '阴杯', sub: '两阴。旧说「阴杯」：此杯未成，不妨缓一缓；可再掷。' };
          next.showToDraw = false;
        }
        that._busy = false;
        that.setData(next);
      });
    }, 860);
  },

  onToDraw: function () {
    this._busy = false;
    this._pendingId = 0;
    this.setData({
      step: 2,
      tubeShaking: false,
      tubePopped: false,
      jumperText: '',
      drawStatus: { big: '', sub: DRAW_SUB },
      shakeText: '摇签',
      showConfirmBtn: false,
      showRead: false,
      showConfirmCups: false,
      ccA: cupInit(),
      ccB: cupInit(),
      confirmTossing: false
    });
    wx.pageScrollTo({ scrollTop: 0, duration: 0 });
  },

  /* ---------- 摇签 ---------- */

  onShake: function () {
    var that = this;
    if (this._busy) return;
    this._busy = true;
    this.setData({
      tubePopped: false,
      tubeShaking: true,
      showConfirmBtn: false,
      showRead: false,
      showConfirmCups: false,
      confirmTossing: false,
      ccA: cupInit(),
      ccB: cupInit(),
      drawStatus: { big: '', sub: '签筒摇动中……' }
    });
    setTimeout(function () {
      that.setData({ tubeShaking: false });
      rand.randInt(100, function (r) {
        var id = r + 1;
        var rec = logic.byId[id];
        that._pendingId = id;
        that._busy = false;
        that.setData({
          tubePopped: true,
          jumperText: '第' + id + '签 ' + rec.ganzhi,
          drawStatus: {
            big: '跳出：第 ' + logic.cn(id) + ' 签（' + rec.ganzhi + '）',
            sub: '依例再掷一杯，得圣杯即取此签。'
          },
          showConfirmBtn: true,
          showConfirmCups: true,
          ccA: cupInit(),
          ccB: cupInit()
        });
      });
    }, 1900);
  },

  onConfirm: function () {
    var that = this;
    if (this._busy || !this._pendingId) return;
    this._busy = true;
    this.setData({
      confirmTossing: true,
      ccA: cupInit(),
      ccB: cupInit(),
      drawStatus: { big: '', sub: '杯落……' }
    });
    setTimeout(function () {
      rand.tossTwo(function (a, b) {
        var next = {
          confirmTossing: false,
          ccA: { kind: a ? 'cup-yang' : 'cup-yin', tag: a ? '阳' : '阴' },
          ccB: { kind: b ? 'cup-yang' : 'cup-yin', tag: b ? '阳' : '阴' }
        };
        that._busy = false;
        if (a !== b) {
          next.drawStatus = { big: '圣杯 · 确认', sub: '成杯，此签即为你所取。可看签诗了。' };
          next.showConfirmBtn = false;
          next.showRead = true;
        } else {
          next.drawStatus = {
            big: (a === 1 ? '笑杯' : '阴杯') + ' · 未定',
            sub: '未得圣杯，依俗例放回签筒，重新摇过。'
          };
          next.showConfirmCups = false;
          next.showConfirmBtn = false;
          next.tubePopped = false;
          next.jumperText = '';
          next.shakeText = '重新摇签';
          that._pendingId = 0;
        }
        that.setData(next);
      });
    }, 860);
  },

  /* ---------- 取签诗 ---------- */

  onRead: function () {
    if (this._navigating) return;
    var that = this;
    var id = this._pendingId;
    var rec = logic.byId[id];
    if (!rec) return;
    this._navigating = true;
    var t = Date.now();
    var cat = this.data.cat || '';
    var q = this.data.q || '';
    var name = this.data.name || '';
    store.add({ t: t, id: id, cat: cat, q: q, name: name });
    var url = '/pages/result/result?id=' + id +
      '&mode=ask&cat=' + encodeURIComponent(cat) +
      '&q=' + encodeURIComponent(q) +
      '&name=' + encodeURIComponent(name) +
      '&t=' + t;
    wx.navigateTo({
      url: url,
      fail: function () {
        that._navigating = false;
        wx.showToast({ title: '打开签票失败，请重试', icon: 'none' });
      }
    });
  }
});
