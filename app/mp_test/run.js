// 小程序页面逻辑离线模拟测试（不依赖微信开发者工具）
const path = require('path');
const assert = require('assert');
const MP = path.resolve(__dirname, '../../miniprogram');

const storage = {};
let clipboard = '';
const nav = [];
const toasts = [];
const randQueue = [];

function randBytes(n) {
  const b = new Uint8Array(n);
  if (randQueue.length) {
    const v = randQueue.shift();
    for (let i = 0; i < n; i++) b[i] = i < v.length ? v[i] : 0;
  } else {
    for (let i = 0; i < n; i++) b[i] = Math.floor(Math.random() * 256);
  }
  return b.buffer;
}

const fakeCtx = (() => {
  const calls = { fillText: 0, fillRect: 0, strokeRect: 0, gradient: 0, stroke: 0, fill: 0 };
  const grad = { addColorStop() { calls.gradient++; } };
  const ctx = {
    _calls: calls,
    createLinearGradient() { return grad; },
    fillRect() { calls.fillRect++; },
    strokeRect() { calls.strokeRect++; },
    fillText() { calls.fillText++; },
    measureText(t) { return { width: String(t).length * 20 }; },
    beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, closePath() {},
    fill() { calls.fill++; }, stroke() { calls.stroke++; },
    save() {}, restore() {}, translate() {}, rotate() {}, setLineDash() {}, scale() {}
  };
  return ctx;
})();
const fakeCanvas = { width: 0, height: 0, getContext() { return fakeCtx; } };

global.wx = {
  getRandomValues(opts) { opts.success && opts.success({ randomValues: randBytes(opts.length) }); },
  showToast(o) { toasts.push(o.title); },
  showModal(o) { toasts.push('MODAL:' + o.title); o.success && o.success({ confirm: true, cancel: false }); },
  navigateTo(o) { nav.push(o.url); },
  switchTab(o) { nav.push('SWITCH:' + o.url); },
  navigateBack() {},
  pageScrollTo() {},
  setClipboardData(o) { clipboard = o.data; o.success && o.success(); },
  setStorageSync(k, v) { storage[k] = JSON.stringify(v); },
  getStorageSync(k) { return storage[k] ? JSON.parse(storage[k]) : ''; },
  removeStorageSync(k) { delete storage[k]; },
  openSetting() {},
  previewImage() {},
  saveImageToPhotosAlbum(o) { o.success && o.success(); },
  canvasToTempFilePath(o) { o.success && o.success({ tempFilePath: 'wxfile://tmp/sign.png' }); },
  createSelectorQuery() {
    return {
      in() { return this; }, select() { return this; }, fields() { return this; },
      exec(cb) { cb([{ node: fakeCanvas }]); }
    };
  }
};

const appObj = { globalData: { resetHome: false } };
global.getApp = () => appObj;

let captured = null;
global.Page = (cfg) => { captured = cfg; };

function loadPage(rel) {
  captured = null;
  const full = path.join(MP, rel);
  delete require.cache[require.resolve(full)];
  require(full);
  assert(captured, 'Page() not called by ' + rel);
  return captured;
}

function instantiate(cfg) {
  const inst = {};
  Object.keys(cfg).forEach((k) => { if (k !== 'data') inst[k] = cfg[k]; });
  inst.data = JSON.parse(JSON.stringify(cfg.data || {}));
  inst.setData = function (obj) {
    Object.keys(obj).forEach((k) => {
      if (k.indexOf('.') > 0) {
        const parts = k.split('.');
        let cur = this.data;
        for (let i = 0; i < parts.length - 1; i++) cur = cur[parts[i]];
        cur[parts[parts.length - 1]] = obj[k];
      } else {
        this.data[k] = obj[k];
      }
    });
  };
  return inst;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
function check(name, cond, extra) {
  results.push((cond ? 'PASS ' : 'FAIL ') + name + (extra ? ' — ' + extra : ''));
  if (!cond) process.exitCode = 1;
}

(async () => {
  const logic = require(path.join(MP, 'utils/logic.js'));
  const card = require(path.join(MP, 'utils/card.js'));
  const store = require(path.join(MP, 'utils/store.js'));

  // ---------- 1. 纯逻辑：100 签 × 12 类 ----------
  let logicErrs = 0, hitTotal = 0, refTotal = 0;
  logic.SIGNS.forEach((rec) => {
    logic.CATS.forEach((c) => {
      try {
        const v = logic.buildVerdict(rec, c.id, 'ask', c.id, '测试问题');
        const sy = logic.buildSyItems(rec, c.id);
        const st = logic.buildStory(rec);
        const txt = logic.buildCopyText(rec, c.id);
        if (!v.tone || !v.legend || !sy.length || !txt) logicErrs++;
        if (c.id !== 'qita') {
          if (v.phraseLead === '圣意相应：') hitTotal++;
          else if (v.phraseBody.indexOf('可参') >= 0) refTotal++;
        }
      } catch (e) { logicErrs++; console.log('logic err', rec.id, c.id, e.message); }
    });
  });
  check('100签×12类 总断/圣意/故事/复制文本无异常', logicErrs === 0, `errors=${logicErrs}, 圣意命中=${hitTotal}, 回退引用=${refTotal}`);

  // 已知签核对
  const s17 = logic.byId[17];
  const v17 = logic.buildVerdict(s17, 'yinyuan', 'ask', 'yinyuan', '明年能否遇到良缘');
  check('第17签 姻缘 总断结构', v17.luck === s17.luck && !!v17.tone && v17.askText.indexOf('明年能否遇到良缘') >= 0, v17.phraseLead + v17.phraseBody.slice(0, 24));
  const st79 = logic.buildStory(logic.byId[79]);
  check('第79签 缺故事按语标注', st79.lack === true && st79.note.indexOf('仅存后人按语') >= 0, st79.note.slice(0, 20));
  const st88 = logic.buildStory(logic.byId[88]);
  check('第88签 原书缺故事标注', st88.lack === true && st88.note.indexOf('原书缺') === -1 && st88.note.indexOf('故事原缺') >= 0, st88.note.slice(0, 24));
  check('签诗均四句', logic.SIGNS.every((s) => logic.poemLines(s).length === 4));

  // ---------- 2. 首页流程 ----------
  const homeCfg = loadPage('pages/home/home.js');
  const home = instantiate(homeCfg);
  home.onLoad();
  home.onShow();
  check('首页初始 step=0，13 支签枝', home.data.step === 0 && home.data.sticks.length === 13);
  home.onStart();
  check('未选类别不能进入问允', home.data.step === 0 && toasts.indexOf('先点选你要问的那一类事') >= 0);
  home.onPickCat({ currentTarget: { dataset: { id: 'yinyuan' } } });
  home.onQInput({ detail: { value: '明年能否遇到良缘' } });
  home.onNameInput({ detail: { value: '阿泉' } });
  home.onStart();
  check('选类别后进入问允', home.data.step === 1 && home.data.showToDraw === false);

  // 第一次：笑杯（两阳）
  randQueue.push([0, 0, 0, 1], [0, 0, 0, 1]);
  home.onTossAsk();
  await sleep(950);
  check('两阳为笑杯', home.data.askStatus.big === '笑杯' && home.data.showToDraw === false, home.data.cupA.tag + '/' + home.data.cupB.tag);

  // 第二次：阴杯（两阴）
  randQueue.push([0, 0, 0, 0], [0, 0, 0, 0]);
  home.onTossAsk();
  await sleep(950);
  check('两阴为阴杯', home.data.askStatus.big === '阴杯' && home.data.showToDraw === false);

  // 第三次：圣杯（一阴一阳）
  randQueue.push([0, 0, 0, 0], [0, 0, 0, 1]);
  home.onTossAsk();
  await sleep(950);
  check('一阴一阳为圣杯并放行摇签', home.data.askStatus.big === '圣杯' && home.data.showToDraw === true && home.data.askBtnText === '再掷一次');

  home.onToDraw();
  check('进入摇签', home.data.step === 2 && home.data.showConfirmBtn === false);
  // 抽到第 17 签（r=16）
  randQueue.push([0, 0, 0, 16]);
  home.onShake();
  await sleep(700);
  check('摇签中显示摇动状态', home.data.tubeShaking === true && home.data.drawStatus.sub === '签筒摇动中……');
  await sleep(1500);
  const gz17 = logic.byId[17].ganzhi;
  check('跳出第17签且待钦定', home.data.tubePopped === true && home._pendingId === 17 && home.data.jumperText === '第17签 ' + gz17 && home.data.showConfirmBtn === true && home.data.showConfirmCups === true, home.data.jumperText);

  // 钦定失败：笑杯
  randQueue.push([0, 0, 0, 1], [0, 0, 0, 1]);
  home.onConfirm();
  await sleep(950);
  check('钦定笑杯则签回筒', home.data.drawStatus.big === '笑杯 · 未定' && home._pendingId === 0 && home.data.tubePopped === false && home.data.shakeText === '重新摇签' && home.data.showRead === false);

  // 重新摇签 → 抽第 17 签 → 圣杯钦定
  randQueue.push([0, 0, 0, 16]);
  home.onShake();
  await sleep(2100);
  randQueue.push([0, 0, 0, 1], [0, 0, 0, 0]);
  home.onConfirm();
  await sleep(950);
  check('成杯确认可取签诗', home.data.drawStatus.big === '圣杯 · 确认' && home.data.showRead === true && home.data.showConfirmBtn === false);

  home.onRead();
  home.onRead(); // 连点防重
  const navUrl = nav[nav.length - 1];
  check('取签诗跳转结果页并记入签录', nav.length === 1 && /\/pages\/result\/result\?id=17&mode=ask&cat=yinyuan/.test(navUrl) && store.load().length === 1, decodeURIComponent(navUrl));
  const entry = store.load()[0];
  check('签录字段完整', entry.id === 17 && entry.cat === 'yinyuan' && entry.q === '明年能否遇到良缘' && entry.name === '阿泉' && entry.t > 0);

  // 模拟再返回首页 onShow
  home.onShow();

  // ---------- 3. 结果页 ----------
  const q = {};
  navUrl.split('?')[1].split('&').forEach((kv) => { const [k, v] = kv.split('='); q[k] = v; });
  const resCfg = loadPage('pages/result/result.js');
  const res = instantiate(resCfg);
  res.onLoad(q);
  check('结果页签票信息', res.data.ticketNo === '第 十七 签' && res.data.rec.ganzhi === gz17 && res.data.poemLines.length === 4 && res.data.poemLines[3].last === true, res.data.poemLines.map((x) => x.t).join('|'));
  check('结果页默认展开前四层', res.data.open.shengyi && res.data.open.jieyue && res.data.open.zhanyan && res.data.open.story && !res.data.open.shiyi && !res.data.open.verse);
  check('结果页总断含所问', res.data.verdict.askText.indexOf('姻缘') >= 0 && res.data.verdict.askText.indexOf('明年能否遇到良缘') >= 0);
  check('第17签 姻缘 圣意无专句时走回退', res.data.verdict.phraseLead === '圣意未直指此事：' && res.data.syItems.length >= 4 && res.data.syItems.every((x) => !x.hit), res.data.syItems.map((x) => x.text).join(','));
  const beforeLead = res.data.verdict.phraseLead + res.data.verdict.phraseBody;
  res.onPickResCat({ currentTarget: { dataset: { id: 'licai' } } });
  const afterLead = res.data.verdict.phraseLead + res.data.verdict.phraseBody;
  check('换问法后总断与圣意随之变化', res.data.activeCat === 'licai' && beforeLead !== afterLead && res.data.verdict.phraseLead === '圣意相应：' && res.data.syItems.some((x) => x.hit && x.text === '名利未'), res.data.verdict.phraseLead + res.data.verdict.phraseBody.slice(0, 30));
  res.onPickResCat({ currentTarget: { dataset: { id: 'qita' } } });
  check('综合类总断取解曰首句', res.data.verdict.phraseLead === '大意：' && res.data.verdict.phraseBody.length > 10);
  res.onToggleAcc({ currentTarget: { dataset: { key: 'shiyi' } } });
  check('折叠层可展开', res.data.open.shiyi === true && res.data.open.shengyi === true);
  res.onToggleAcc({ currentTarget: { dataset: { key: 'shengyi' } } });
  check('折叠层可收起', res.data.open.shengyi === false);
  res.onPickResCat({ currentTarget: { dataset: { id: 'licai' } } });
  check('故事/释义/占验段落齐备', res.data.story.paras.length > 0 && res.data.zhanyanParas.length > 0 && res.data.shiyiParas.length > 0 && res.data.dongpoLines.length >= 2, `story=${res.data.story.paras.length} zhanyan=${res.data.zhanyanParas.length} shiyi=${res.data.shiyiParas.length}`);

  res.onCopy();
  check('复制签文含占验与故事', clipboard.indexOf('【关帝灵签】第十七签') >= 0 && clipboard.indexOf('占验：') >= 0 && clipboard.indexOf('故事：') >= 0 && clipboard.indexOf('（所问：求财）') >= 0, 'len=' + clipboard.length);

  const meta = card.metaFrom(res.data.activeCat, res.data.cat, res.data.q, res.data.who, res.data.t);
  check('导出元信息随当前问法', meta.catId === 'licai' && meta.catLabel === '求财' && meta.question === '' && meta.who === '阿泉', JSON.stringify(meta));
  const meta2 = card.metaFrom('yinyuan', 'yinyuan', '明年能否遇到良缘', '阿泉', 1);
  check('同原问法时带自述', meta2.question === '明年能否遇到良缘');

  // 导出签图（模拟 canvas）
  card.exportSign(res, res.data.rec, meta);
  await sleep(50);
  check('导出签图调用绘制并保存', fakeCtx._calls.fillText > 50 && fakeCtx._calls.gradient > 0 && fakeCanvas.width === 1440 && toasts.indexOf('签图已保存到相册') >= 0, `fillText=${fakeCtx._calls.fillText}`);
  check('缺故事签导出不报错', card.drawSign(fakeCtx, logic.byId[88], meta) === undefined);

  res.onAgain();
  check('再求一签置重置标记并回首页', appObj.globalData.resetHome === true && nav[nav.length - 1] === 'SWITCH:/pages/home/home');
  home.onShow();
  check('首页 onShow 响应重置', home.data.step === 0 && home.data.cat === '' && home.data.q === '' && home.data.todayText.indexOf('第十七签') >= 0, home.data.todayText);

  // ---------- 4. 百签谱 ----------
  const idxCfg = loadPage('pages/index/index.js');
  const idx = instantiate(idxCfg);
  idx.onLoad();
  check('百签谱默认 100 条与吉格筛选计数', idx.data.list.length === 100 && idx.data.chips.length === 7, idx.data.chips.map((c) => c.label + c.count).join(' '));
  idx.onSearch({ detail: { value: '石崇' } });
  check('搜“石崇”命中第17签（故事文字）', idx.data.list.length === 1 && idx.data.list[0].id === 17, idx.data.list.map((x) => x.name).join(','));
  idx.onSearch({ detail: { value: '17' } });
  check('按签号搜索', idx.data.list.some((x) => x.id === 17));
  idx.onSearch({ detail: { value: '' } });
  idx.onFilter({ currentTarget: { dataset: { key: '下下' } } });
  check('筛“下下”为 27 签', idx.data.list.length === 27 && idx.data.list.every((x) => x.luck === '下下'));
  idx.onFilter({ currentTarget: { dataset: { key: 'all' } } });
  idx.onSearch({ detail: { value: 'zzzz不存在' } });
  check('无结果时列表为空', idx.data.list.length === 0);
  idx.onSearch({ detail: { value: '' } });
  idx.onOpen({ currentTarget: { dataset: { id: 100 } } });
  check('百签谱点开跳结果页', nav[nav.length - 1] === '/pages/result/result?id=100&mode=read');

  // ---------- 5. 签录 ----------
  const hisCfg = loadPage('pages/history/history.js');
  const his = instantiate(hisCfg);
  his.onShow();
  check('签录列出 1 条', his.data.hasItems === true && his.data.items.length === 1 && his.data.items[0].no === '第十七签' && his.data.items[0].meta.indexOf('姻缘') >= 0, his.data.items[0].meta);
  his.onOpen({ currentTarget: { dataset: { i: 0 } } });
  check('签录回看带原问法', /\/pages\/result\/result\?id=17&mode=read&cat=yinyuan/.test(nav[nav.length - 1]), nav[nav.length - 1]);
  his.onExport({ currentTarget: { dataset: { i: 0 } } });
  await sleep(50);
  check('签录导出签图不报错', toasts.filter((t) => t === '签图已保存到相册').length >= 2);
  his.onClear();
  await sleep(30);
  check('清空签录生效', his.data.items.length === 0 && his.data.hasItems === false && store.load().length === 0 && toasts.indexOf('签录已清空') >= 0);

  // 结果页 direct open（来自分享 / 签录回看，缺参数）
  const res2 = instantiate(resCfg);
  res2.onLoad({ id: '88', mode: 'read' });
  check('直接打开无故事签结果页', res2.data.story.lack === true && res2.data.verdict.phraseLead === '大意：', res2.data.story.note.slice(0, 18));
  res2.onPickResCat({ currentTarget: { dataset: { id: 'qita' } } });
  check('无参数时重复选综合类安全', res2.data.activeCat === 'qita');
  const resBad = instantiate(resCfg);
  resBad.onLoad({ id: '999' });
  check('非法签号不崩溃', resBad.data.rec === null && toasts.indexOf('没有找到这一签') >= 0);

  // ---------- 6. 凡例 & 首页 ----------
  const aboutCfg = loadPage('pages/about/about.js');
  const about = instantiate(aboutCfg);
  check('凡例文案含底本与诚告', about.data.rules.length === 6 && about.data.steps.length === 8 && about.data.baseParas.length === 4 && about.data.fine.indexOf('光绪') >= 0);

  console.log(results.join('\n'));
  console.log('\nTOTAL', results.length, 'FAIL', results.filter((r) => r.startsWith('FAIL')).length);
})();
