// 关帝灵签 · 业务逻辑层（分类匹配、总断、签票整理、复制文本）
// 纯函数模块，不依赖页面上下文，便于各页面共用。

var SIGNS = require('../data/signs.js');

var byId = {};
SIGNS.forEach(function (s) { byId[s.id] = s; });

var CN = '零一二三四五六七八九';
function cn(n) {
  if (n === 100) return '一百';
  if (n < 10) return CN[n];
  if (n < 20) return '十' + (n % 10 ? CN[n % 10] : '');
  return CN[Math.floor(n / 10)] + '十' + (n % 10 ? CN[n % 10] : '');
}

var CATS = [
  { id: 'gongming', label: '功名学业',
    kws: ['功名', '名', '科', '士', '文', '考试'],
    ref: '功名|科名|科甲|考试|读书|学业|文运|学校|中举|及第|登科' },
  { id: 'shiye', label: '事业升迁',
    kws: ['官', '仕', '宦', '职', '迁', '谋望', '谋为', '营求', '经营', '求谋', '事业', '作事', '遇贵', '事皆', '事无', '事有', '事须', '事多', '事缓', '事难', '事不', '事胜', '事称', '事渐', '事进', '事审', '事方', '事易', '事到', '百事'],
    ref: '事业|官职|仕宦|升迁|迁|谋望|营谋|求谋|作事|前程|官职|官|仕|经营' },
  { id: 'licai', label: '求财',
    kws: ['财', '富', '贸', '生意', '名利', '名与利', '利名', '利虽有', '利不难', '利迟得', '仍得利', '守终利', '方吉利', '皆吉利', '家必利'],
    ref: '财|利|生意|经营|贸易|资本|买卖' },
  { id: 'yinyuan', label: '姻缘',
    kws: ['婚', '姻', '妻', '夫', '媒'],
    ref: '婚|姻|妻|夫|媒|娶|嫁|配偶' },
  { id: 'jiankang', label: '健康',
    kws: ['病', '疾', '医', '药', '禳'],
    ref: '病|疾|医|药|禳|症|病患' },
  { id: 'yunchan', label: '孕产',
    kws: ['孕', '产', '子嗣', '子息', '贵子', '嗣'],
    ref: '孕|产|胎|子嗣|子息|得子' },
  { id: 'shensu', label: '诉讼',
    kws: ['讼', '词'],
    ref: '讼|词讼|官事|公庭|争讼|是非' },
  { id: 'xunren', label: '等人寻人',
    kws: ['行人', '音信', '信音', '远信', '问信', '信(?!谗)', '归', '回', '远行', '行未', '行有', '行阻', '行须', '行必', '行渐', '行无', '探行', '未归'],
    ref: '行人|音信|信音|家书|远信|信息|来信|归期|未归' },
  { id: 'chuxing', label: '出行',
    kws: ['出行', '出入', '出不宜', '出外', '行路', '行程', '行藏', '远行', '往来', '宜行', '起程', '登程'],
    ref: '出行|出入|出外|远行|行程|行路|起程|登程|往来|行李|行止' },
  { id: 'shiwu', label: '失物',
    kws: ['失物', '寻'],
    ref: '失物|遗失|寻|觅|失去|不见' },
  { id: 'jiazhai', label: '家宅田产',
    kws: ['家', '宅', '田', '桑麻', '蚕', '子孙', '门户', '祖', '坟', '阴地'],
    ref: '家宅|家庭|家道|田产|田宅|桑麻|蚕|坟|阴地|宅|产业|门户|祖' },
  { id: 'qita', label: '其他 / 综合', kws: [], ref: '' }
];
CATS.forEach(function (c) {
  c._kws = c.kws.map(function (k) { return new RegExp(k); });
  c._ref = c.ref ? new RegExp(c.ref) : null;
});

var UNIVERSAL = /^(百事|诸事|凡事|万事|百凡|一切|凡百|凡作|凡谋|凡所谋|凡出入)/;

var LUCK_CLASS = {
  '大吉': 'great', '上上': 'top', '上吉': 'top', '中吉': 'mid', '中平': 'flat',
  '中下': 'low', '下下': 'bad', '下吉': 'low', '下平': 'low'
};

var LUCK_ORDER = ['大吉', '上上', '上吉', '中吉', '中平', '中下', '下下'];

var TONE = {
  great: '大吉。时来运转，势如骑虎——得势更须惜福自持，方守得住。',
  top: '吉签。福厚之象，努力有收；顺境里把脚跟站稳，读一读签中的戒语。',
  mid: '中吉。事可成，成在修为与守分；顺理而行，不急于一时。',
  flat: '中平。不偏不倚，吉凶在你如何处；守旧待时，照「解曰」行事。',
  low: '气力偏弱，宜静守修省，缓图改图。',
  bad: '下下。不是定数，是警醒：先止住妄动，修省、问人、问己；转机在守与改。'
};

function luckClassOf(luck) { return LUCK_CLASS[luck] || 'flat'; }

function catOf(id) {
  var found = null;
  CATS.forEach(function (c) { if (c.id === id) found = c; });
  return found;
}

function splitSy(rec) {
  return String(rec.shengyi || '').split(/[、，,。；;]\s*/)
    .map(function (s) { return s.trim(); })
    .filter(Boolean);
}

function isHit(p, cat) {
  if (UNIVERSAL.test(p)) return true;
  return !!(cat && cat._kws && cat._kws.some(function (r) { return r.test(p); }));
}

function findRef(rec, cat) {
  if (!cat || !cat._ref) return null;
  var srcs = [['解曰', rec.jieyue], ['释义', rec.shiyi], ['占验', rec.zhanyan]];
  for (var i = 0; i < srcs.length; i++) {
    var sents = String(srcs[i][1] || '').split(/[。\n]/);
    for (var j = 0; j < sents.length; j++) {
      var s = sents[j].trim();
      if (s && cat._ref.test(s)) return { from: srcs[i][0], text: s };
    }
  }
  return null;
}

/* ---------- 签票整理 ---------- */

function poemLines(rec) {
  return String(rec.poem || '').split('，').map(function (l) {
    return l.replace(/[。．.；;，,]$/, '');
  }).filter(Boolean);
}

function paras(text) {
  return String(text || '').split('\n').map(function (t) { return t.trim(); })
    .filter(Boolean);
}

function verseLines(text) {
  return paras(text);
}

// 总断：吉格定调 + 所问 + 圣意相应/未直指 + 读法
function buildVerdict(rec, activeCat, mode, cat, q) {
  var catObj = catOf(activeCat);
  var lc = luckClassOf(rec.luck);
  var v = {
    luck: rec.luck, luckClass: lc, tone: TONE[lc],
    askText: '', phraseLead: '', phraseBody: '',
    legend: '读断语：「遂、成、吉、圆、好、至、回、胜、利、和」为顺；「迟、阻、未、难、平、耗、慎、宜守」为缓或须留意。一字之吉凶，不必过喜过忧，合全签读。'
  };
  if (mode === 'ask') {
    var showQ = q && (activeCat === cat);
    v.askText = (catObj ? catObj.label : '—') + (showQ ? '　「' + q + '」' : '');
  }
  var phrases = splitSy(rec);
  var hits = phrases.filter(function (p) { return isHit(p, catObj); });
  if (catObj && catObj.id !== 'qita') {
    if (hits.length) {
      v.phraseLead = '圣意相应：';
      v.phraseBody = hits.map(function (p) { return '「' + p + '」'; }).join('') +
        '。下文【圣意】已标朱点，可细看用字。';
    } else {
      var rf = findRef(rec, catObj);
      v.phraseLead = '圣意未直指此事：';
      v.phraseBody = rf
        ? '八句里没有专对「' + catObj.label + '」的断语，不必强套。可参' + rf.from + '：「' + rf.text + '」。再以签诗、签题故事自参。'
        : '八句里没有专对「' + catObj.label + '」的断语，不必强套。请以「解曰」「释义」的总气韵自参，再看签诗与签题故事。';
    }
  } else {
    var first = String(rec.jieyue || '').split('。')[0];
    v.phraseLead = '大意：';
    v.phraseBody = first + '。' + (mode !== 'ask' ? '想在某一件事上看这支签，点上方「换一种问法」，圣意会随之标出相应之句。' : '');
  }
  return v;
}

// 圣意分句（标朱点）
function buildSyItems(rec, activeCat) {
  var catObj = catOf(activeCat);
  return splitSy(rec).map(function (p) {
    return { text: p, hit: isHit(p, catObj) };
  });
}

// 签题故事：缺载时如实注明
function buildStory(rec) {
  var story = String(rec.gushi || '').replace(/^\s+/, '');
  var lack = /^（原书缺）/.test(story);
  if (lack) story = story.replace(/^（原书缺）[\s　]*/, '');
  var note = '';
  if (lack) {
    note = story
      ? '底本此处故事原缺，仅存后人按语，录以备考。'
      : '底本此处故事原缺（旧刻本脱漏）。签题「' + rec.name + '」可顾名思义，签诗、圣意、解曰、释义俱在，仍可照常解签。';
  }
  return {
    name: rec.name,
    lack: lack,
    note: note,
    paras: paras(story),
    footNote: '故事为签题本事，借古人处境映照今事：看其正处何关口、如何自处，取其心法，不拘细节。'
  };
}

function fmtTime(t) {
  var d = new Date(t);
  var p = function (x) { return (x < 10 ? '0' : '') + x; };
  return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

function fullTime(t) {
  var d = new Date(t);
  var p = function (x) { return (x < 10 ? '0' : '') + x; };
  return d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日　' + p(d.getHours()) + ':' + p(d.getMinutes());
}

// 复制到剪贴板的签文文本
function buildCopyText(rec, activeCat) {
  var cat = catOf(activeCat);
  var parts = [
    '【关帝灵签】第' + cn(rec.id) + '签　' + rec.ganzhi + '　' + rec.luck + '　' + rec.name,
    rec.poem,
    '圣意：' + rec.shengyi,
    '解曰：' + String(rec.jieyue || '').replace(/\n/g, ''),
    '占验：' + String(rec.zhanyan || '').replace(/\n/g, '\n　　'),
    '故事：' + String(rec.gushi || '').replace(/\n/g, '\n　　'),
    '释义：' + String(rec.shiyi || '').replace(/\n/g, ''),
    '东坡解：' + String(rec.dongpo || '').replace(/\n/g, '　'),
    '碧仙注：' + String(rec.bixian || '').replace(/\n/g, '　')
  ];
  if (cat && cat.id !== 'qita') parts.push('（所问：' + cat.label + '）');
  return parts.join('\n');
}

module.exports = {
  SIGNS: SIGNS,
  byId: byId,
  CATS: CATS,
  LUCK_CLASS: LUCK_CLASS,
  LUCK_ORDER: LUCK_ORDER,
  TONE: TONE,
  cn: cn,
  luckClassOf: luckClassOf,
  catOf: catOf,
  splitSy: splitSy,
  isHit: isHit,
  findRef: findRef,
  poemLines: poemLines,
  paras: paras,
  verseLines: verseLines,
  buildVerdict: buildVerdict,
  buildSyItems: buildSyItems,
  buildStory: buildStory,
  fmtTime: fmtTime,
  fullTime: fullTime,
  buildCopyText: buildCopyText
};
