// 导出签图：在离屏 2D Canvas 上绘制 720×1080（2 倍输出 1440×2160）签图，
// 生成临时图片后保存到相册；无权保存时改为预览、长按保存。

var logic = require('./logic.js');

var KAI = '"KaiTi","STKaiti","Kaiti SC","BiauKai","Noto Serif CJK SC",serif';
var SONG = '"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif';

function pad2(n) { return (n < 10 ? '0' : '') + n; }

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawSpaced(ctx, text, cx, y, spacing) {
  var chars = String(text).split(''), widths = [], total = 0, i;
  for (i = 0; i < chars.length; i++) {
    widths.push(ctx.measureText(chars[i]).width);
    total += widths[i] + (i < chars.length - 1 ? spacing : 0);
  }
  var x = cx - total / 2;
  for (i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x + widths[i] / 2, y);
    x += widths[i] + spacing;
  }
  return total;
}

function wrapLines(ctx, text, maxW) {
  var lines = [], cur = '', i, ch;
  for (i = 0; i < text.length; i++) {
    ch = text.charAt(i);
    if (ch === '\n') { if (cur) lines.push(cur); cur = ''; continue; }
    if (cur && ctx.measureText(cur + ch).width > maxW) { lines.push(cur); cur = ch; }
    else cur += ch;
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawSign(ctx, rec, meta) {
  var W = 720, H = 1080;
  meta = meta || {};
  ctx.textBaseline = 'middle';

  var bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#fcf6e6');
  bg.addColorStop(1, '#f1e4c4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#b08b4f'; ctx.lineWidth = 2; ctx.strokeRect(26, 26, W - 52, H - 52);
  ctx.strokeStyle = 'rgba(165,135,90,.55)'; ctx.lineWidth = 1; ctx.strokeRect(36, 36, W - 72, H - 72);

  var cx = W / 2;

  // 眉头
  ctx.fillStyle = '#8a7f6a'; ctx.font = '20px ' + KAI; ctx.textAlign = 'center';
  drawSpaced(ctx, '底本 · 泉州通淮关岳庙《关圣灵签》', cx, 80, 4);

  // 第 X 签 + 吉格朱印
  ctx.font = '700 46px ' + KAI;
  var title = '第' + logic.cn(rec.id) + '签';
  var tw = ctx.measureText(title).width;
  var sealW = 86, sealH = 46, gap = 14, left = cx - (tw + gap + sealW) / 2;
  ctx.fillStyle = '#29261f'; ctx.textAlign = 'left';
  ctx.fillText(title, left, 150);
  var lc = logic.luckClassOf(rec.luck);
  ctx.fillStyle = (lc === 'bad' || lc === 'low') ? '#5e584f' : '#a8392a';
  drawRoundRect(ctx, left + tw + gap, 150 - sealH / 2, sealW, sealH, 3);
  ctx.fill();
  ctx.fillStyle = '#fdf1dd'; ctx.font = '700 24px ' + KAI; ctx.textAlign = 'center';
  ctx.fillText(rec.luck, left + tw + gap + sealW / 2, 151);

  // 干支
  ctx.fillStyle = '#8a7f6a'; ctx.font = '18px ' + SONG;
  drawSpaced(ctx, rec.ganzhi, cx, 198, 10);
  ctx.strokeStyle = '#d9caa8'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cx - 220, 224); ctx.lineTo(cx + 220, 224); ctx.stroke();

  // 签诗：竖排四列，自右而左
  var lines = logic.poemLines(rec);
  var xs = [cx + 168, cx + 56, cx - 56, cx - 168];
  ctx.fillStyle = '#221f19'; ctx.font = '46px ' + KAI; ctx.textAlign = 'center';
  lines.slice(0, 4).forEach(function (line, i) {
    for (var j = 0; j < line.length; j++) ctx.fillText(line.charAt(j), xs[i], 268 + j * 47);
  });

  // 签题
  ctx.fillStyle = '#29261f'; ctx.font = '600 28px ' + KAI;
  ctx.fillText('「' + rec.name + '」', cx, 628);
  ctx.strokeStyle = '#d9caa8'; ctx.lineWidth = 1;
  if (ctx.setLineDash) ctx.setLineDash([3, 5]);
  ctx.beginPath(); ctx.moveTo(cx - 220, 662); ctx.lineTo(cx + 220, 662); ctx.stroke();
  if (ctx.setLineDash) ctx.setLineDash([]);

  // 所问 / 求签人 / 时间 / 圣意
  var y = 696, rows = [], maxW = 520, lh = 33;
  if (meta.catLabel || meta.question) {
    rows.push('所问：' + (meta.catLabel || '') + (meta.question ? '　「' + meta.question + '」' : ''));
  }
  if (meta.who) rows.push('求签人：' + meta.who);
  var d = new Date(meta.t || Date.now());
  rows.push('时间：' + d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日　' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()));
  var cat = meta.catId ? logic.catOf(meta.catId) : null;
  if (cat) {
    var hits = logic.splitSy(rec).filter(function (p) { return logic.isHit(p, cat); });
    if (hits.length) rows.push('圣意：' + hits.slice(0, 4).join('、'));
  }
  ctx.font = '21px ' + SONG; ctx.textAlign = 'left'; ctx.fillStyle = '#3a352b';
  rows.forEach(function (row) {
    wrapLines(ctx, row, maxW).forEach(function (ln) { ctx.fillText(ln, cx - maxW / 2, y); y += lh; });
    y += 4;
  });

  // 页脚
  ctx.fillStyle = '#8a7f6a'; ctx.font = '15px ' + SONG; ctx.textAlign = 'center';
  drawSpaced(ctx, '民俗文献体验 · 签为提醒，不是定数', cx - 26, 1012, 2);

  // 朱印
  ctx.save();
  ctx.translate(W - 92, H - 98); ctx.rotate(-0.1);
  ctx.strokeStyle = 'rgba(168,57,42,.8)'; ctx.lineWidth = 2.5;
  drawRoundRect(ctx, -31, -31, 62, 62, 4); ctx.stroke();
  ctx.fillStyle = 'rgba(168,57,42,.88)'; ctx.font = '600 21px ' + KAI; ctx.textAlign = 'center';
  ctx.fillText('關', -13, -12); ctx.fillText('帝', 13, -12);
  ctx.fillText('靈', -13, 14); ctx.fillText('籤', 13, 14);
  ctx.restore();
}

function toast(title) {
  wx.showToast({ title: title, icon: 'none', duration: 2200 });
}

function preview(path) {
  wx.previewImage({ urls: [path], current: path });
  toast('已生成签图，长按图片可保存');
}

// 计算导出签图的元信息：{ catId, catLabel, question, who, t }
function metaFrom(activeCat, cat, q, name, t) {
  var c = logic.catOf(activeCat);
  var valid = c && c.id !== 'qita';
  return {
    catId: valid ? c.id : '',
    catLabel: valid ? c.label : '',
    question: (q && activeCat === cat) ? q : '',
    who: name || '',
    t: t || Date.now()
  };
}

function exportSign(page, rec, meta, done) {
  if (!rec) return;
  // 页面级查询：#signCanvas 只存在于当前页
  var query = wx.createSelectorQuery();
  query.select('#signCanvas').fields({ node: true, size: true }).exec(function (res) {
    var node = res && res[0] && res[0].node;
    if (!node) {
      toast('导出失败，可改用「复制签文」');
      if (done) done(false);
      return;
    }
    try {
      node.width = 1440;
      node.height = 2160;
      var ctx = node.getContext('2d');
      ctx.scale(2, 2);
      drawSign(ctx, rec, meta || {});
    } catch (e) {
      toast('导出失败，可改用「复制签文」');
      if (done) done(false);
      return;
    }
    wx.canvasToTempFilePath({
      canvas: node,
      x: 0, y: 0, width: 1440, height: 2160,
      destWidth: 1440, destHeight: 2160,
      fileType: 'png',
      success: function (r) {
        var path = r.tempFilePath;
        wx.saveImageToPhotosAlbum({
          filePath: path,
          success: function () {
            toast('签图已保存到相册');
            if (done) done(true);
          },
          fail: function (err) {
            var msg = (err && err.errMsg) || '';
            if (msg.indexOf('auth') >= 0 || msg.indexOf('deny') >= 0 || msg.indexOf('privacy') >= 0) {
              wx.showModal({
                title: '保存签图需要相册权限',
                content: '可以直接预览签图、长按保存；也可以去设置里开启「添加到相册」后再试。',
                confirmText: '去设置',
                cancelText: '预览签图',
                success: function (r2) {
                  if (r2.confirm) {
                    wx.openSetting({});
                  } else {
                    preview(path);
                  }
                }
              });
            } else {
              preview(path);
            }
            if (done) done(false);
          }
        });
      },
      fail: function () {
        toast('导出失败，可改用「复制签文」');
        if (done) done(false);
      }
    });
  });
}

module.exports = {
  drawSign: drawSign,
  metaFrom: metaFrom,
  exportSign: exportSign
};
