// 公平随机：优先用 wx.getRandomValues（密码学安全随机源），
// 采用拒绝采样消除取模偏差；低版本基础库或调用失败时回退 Math.random。

function fallback(n) {
  return Math.floor(Math.random() * n);
}

function randInt(n, cb) {
  if (n <= 1) { cb(0); return; }
  if (typeof wx === 'undefined' || typeof wx.getRandomValues !== 'function') {
    cb(fallback(n));
    return;
  }
  var tries = 0;
  function attempt() {
    wx.getRandomValues({
      length: 4,
      success: function (res) {
        var x;
        try {
          var b = new Uint8Array(res.randomValues);
          x = ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0;
        } catch (e) {
          cb(fallback(n));
          return;
        }
        var lim = Math.floor(4294967296 / n) * n;
        if (x >= lim) {
          tries += 1;
          if (tries < 8) { attempt(); return; }
          cb(fallback(n));
          return;
        }
        cb(x % n);
      },
      fail: function () { cb(fallback(n)); }
    });
  }
  attempt();
}

// 两枚筊杯：各取 0/1（0 阴 1 阳）
function tossTwo(cb) {
  randInt(2, function (a) {
    randInt(2, function (b) { cb(a, b); });
  });
}

module.exports = { randInt: randInt, tossTwo: tossTwo };
