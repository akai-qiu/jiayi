/* jiayi · DOM 实测审计 v1.2（V3 工具验证，页面无关）
 * 覆盖 B1–B9：
 *   B1 对比度(WCAG AA) B2 热区44pt B3 UA默认 B4 间距 B5 圆角
 *   B6 设备chrome几何+遮挡 B7 截断 B8 图表结构 B9 字号/图标清册
 * 调用：agent-browser open <file-url>
 *       agent-browser eval "$(cat scripts/dom-audit.js)"
 * 原则：确定性违规才记 fail；需登记/需人判的进 warn 或 inventory；不补默认 PASS。
 */
(function () {
  var BLOCK = 12, GRID = 8, CLUSTER = 8, MIN_TARGET = 44;
  var RADIUS_CORE = [8, 12, 16, 999, '50%'];
  var SCREEN_W = 375, SCREEN_H = 812;
  var NOTCH_W = 209, NOTCH_H = 30;

  var out = {
    meta: { screens: 0, nodes: 0 },
    block: [], grid: [], cluster: {},
    radius: { dist: {}, needRegister: {} },
    contrast: { total: 0, fail: [] },
    hotzone: { total: 0, fail: [] },
    ua: { checked: 0, suspect: [] },
    chrome: { screens: [] },
    truncation: { clipped: [], textOverflow: [] },
    chart: { svg: 0, dupLines: [], joinMismatch: [], aspectDistort: [] },
    inventory: { fontSize: {}, iconSize: {} },
    fail: [], warn: []
  };

  var screens = Array.prototype.slice.call(document.querySelectorAll('.c-screen'));
  out.meta.screens = screens.length;
  out.meta.nodes = document.querySelectorAll('.c-screen *').length;

  function idxOf(el) {
    var s = el.closest ? el.closest('.c-screen') : null;
    return s ? screens.indexOf(s) + 1 : 0;
  }
  function clsOf(e) {
    return String(e.className || e.tagName).slice(0, 34);
  }
  function lum(c) {
    var m = c.match(/[\d.]+/g);
    if (!m || m.length < 3) return null;
    var ch = [m[0], m[1], m[2]].map(function (v) { return parseFloat(v) / 255; });
    var f = function (x) { return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(ch[0]) + 0.7152 * f(ch[1]) + 0.0722 * f(ch[2]);
  }
  function ratio(a, b) {
    var l1 = lum(a), l2 = lum(b);
    if (l1 === null || l2 === null) return null;
    var hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }
  function bgOf(el) {
    var e = el;
    while (e && e !== document.documentElement) {
      var bc = getComputedStyle(e).backgroundColor;
      var m = bc.match(/[\d.]+/g);
      if (m && (m.length < 4 || parseFloat(m[3]) > 0.5)) return bc;
      e = e.parentElement;
    }
    return 'rgb(255, 255, 255)';
  }
  function overlap(a, b) {
    return !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
  }

  screens.forEach(function (s, i) {
    var p = i + 1;
    var sr = s.getBoundingClientRect();
    var screenRec = { p: p, w: Math.round(sr.width), h: Math.round(sr.height), notch: null, occluded: [] };

    if (Math.abs(sr.width - SCREEN_W) > 1) {
      out.fail.push({ p: p, type: 'B6 canvas-width', got: Math.round(sr.width), want: SCREEN_W, at: '.c-screen' });
    }
    if (sr.height + 1 < SCREEN_H) {
      out.fail.push({ p: p, type: 'B6 canvas-height', got: Math.round(sr.height), want: '>=' + SCREEN_H, at: '.c-screen' });
    }

    var notch = s.querySelector('.c-notch');
    if (notch) {
      var nr = notch.getBoundingClientRect();
      screenRec.notch = {
        w: Math.round(nr.width), h: Math.round(nr.height),
        topGap: Math.round(nr.top - sr.top),
        leftGap: Math.round(nr.left - sr.left)
      };
      if (Math.abs(nr.width - NOTCH_W) > 1 || Math.abs(nr.height - NOTCH_H) > 1) {
        out.fail.push({
          p: p, type: 'B6 notch-geometry',
          got: Math.round(nr.width) + 'x' + Math.round(nr.height),
          want: NOTCH_W + 'x' + NOTCH_H, at: '.c-notch'
        });
      }
      if (Math.round(nr.top - sr.top) !== 0) {
        out.fail.push({ p: p, type: 'B6 notch-not-flush', got: Math.round(nr.top - sr.top), want: 0, at: '.c-notch' });
      }
      var sb = s.querySelector('.c-statusbar');
      if (sb) {
        Array.prototype.forEach.call(sb.querySelectorAll('*'), function (e) {
          var r = e.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return;
          if (overlap(r, nr)) {
            screenRec.occluded.push(clsOf(e));
            out.fail.push({ p: p, type: 'B6 notch-occludes', at: clsOf(e), text: (e.textContent || '').trim().slice(0, 10) });
          }
        });
      }
    }

    if (s.scrollHeight > s.clientHeight + 1) {
      out.truncation.clipped.push({ p: p, at: '.c-screen', sh: s.scrollHeight, ch: s.clientHeight });
    }

    var page = s.querySelector('.c-page') || s;
    var blocks = Array.prototype.slice.call(page.children).filter(function (e) {
      return e.getBoundingClientRect().height > 0;
    });
    var seq = [];
    for (var k = 1; k < blocks.length; k++) {
      var a = blocks[k - 1].getBoundingClientRect();
      var b = blocks[k].getBoundingClientRect();
      var g = Math.round(b.top - a.bottom);
      seq.push(g);
      if (g !== BLOCK) out.fail.push({ p: p, type: 'B4 block-gap', got: g, want: BLOCK, at: clsOf(blocks[k]) });
    }
    out.block.push({ p: p, n: blocks.length, seq: seq.join('/') });

    out.chrome.screens.push(screenRec);
  });

  Array.prototype.forEach.call(document.querySelectorAll('.c-screen *'), function (e) {
    var cs = getComputedStyle(e);
    var r = e.getBoundingClientRect();

    if (cs.display === 'grid' || cs.display === 'inline-grid') {
      var rg = Math.round(parseFloat(cs.rowGap) || 0);
      var cg = Math.round(parseFloat(cs.columnGap) || 0);
      out.grid.push({ p: idxOf(e), cls: clsOf(e), row: rg, col: cg });
      if (rg !== cg) out.fail.push({ p: idxOf(e), type: 'B4 grid-axis-mismatch', got: 'row' + rg + '/col' + cg, at: clsOf(e) });
      else if (rg !== GRID) out.warn.push({ p: idxOf(e), type: 'B4 grid-gap-offsystem', got: rg, at: clsOf(e) });
    }

    var rad = cs.borderTopLeftRadius;
    if (rad && rad !== '0px') {
      out.radius.dist[rad] = (out.radius.dist[rad] || 0) + 1;
      var norm = rad.indexOf('%') > -1 ? rad : Math.round(parseFloat(rad));
      if (RADIUS_CORE.indexOf(norm) === -1 && !out.radius.needRegister[rad]) {
        out.radius.needRegister[rad] = {
          cls: clsOf(e), w: Math.round(r.width), h: Math.round(r.height),
          corners: cs.borderTopLeftRadius + '/' + cs.borderTopRightRadius + '/' + cs.borderBottomRightRadius + '/' + cs.borderBottomLeftRadius
        };
      }
    }

    if ((cs.overflow === 'hidden' || cs.overflowY === 'hidden') && e.scrollHeight > e.clientHeight + 1 && r.height > 0) {
      out.truncation.clipped.push({ p: idxOf(e), at: clsOf(e), sh: e.scrollHeight, ch: e.clientHeight });
    }
    if (e.scrollWidth > e.clientWidth + 1 && cs.textOverflow === 'ellipsis' && (e.textContent || '').trim().length > 0) {
      out.truncation.textOverflow.push({
        p: idxOf(e), at: clsOf(e), sw: e.scrollWidth, cw: e.clientWidth,
        text: (e.textContent || '').trim().slice(0, 14)
      });
    }

    if (e.tagName === 'svg' || e.tagName === 'SVG') {
      var ir = { w: Math.round(r.width), h: Math.round(r.height) };
      if (ir.w > 0) {
        var key = ir.w + 'x' + ir.h;
        out.inventory.iconSize[key] = (out.inventory.iconSize[key] || 0) + 1;
      }
    }

    var hasOwnText = Array.prototype.some.call(e.childNodes, function (n) {
      return n.nodeType === 3 && n.textContent.trim().length > 0;
    });
    if (hasOwnText && r.height > 0) {
      out.contrast.total++;
      var fs = parseFloat(cs.fontSize);
      var fk = fs + 'px';
      out.inventory.fontSize[fk] = (out.inventory.fontSize[fk] || 0) + 1;
      if (fs < 11) out.fail.push({ p: idxOf(e), type: 'B9 font-too-small', got: fk, want: '>=11px', at: clsOf(e) });

      var cr = ratio(cs.color, bgOf(e));
      if (cr !== null) {
        var bold = (parseInt(cs.fontWeight, 10) || 400) >= 700;
        var large = fs >= 24 || (fs >= 18.66 && bold);
        var need = large ? 3 : 4.5;
        if (cr < need) {
          out.contrast.fail.push({
            p: idxOf(e), cls: clsOf(e), text: (e.textContent || '').trim().slice(0, 16),
            ratio: Math.round(cr * 100) / 100, need: need, fg: cs.color, bg: bgOf(e), fs: fs
          });
        }
      }
    }
  });

  Array.prototype.forEach.call(document.querySelectorAll('.card-cluster, .action-stack'), function (e) {
    var g = Math.round(parseFloat(getComputedStyle(e).rowGap) || 0);
    var key = String(e.className).trim();
    out.cluster[key] = (out.cluster[key] || 0) + 1;
    if (g !== CLUSTER) out.fail.push({ type: 'B4 cluster-gap', got: g, want: CLUSTER, at: key });
  });

  Array.prototype.forEach.call(document.querySelectorAll('a,button,select,textarea,input[type=button],input[type=submit],[role=button],[onclick]'), function (e) {
    var r = e.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    out.hotzone.total++;
    if (r.width < MIN_TARGET || r.height < MIN_TARGET) {
      out.hotzone.fail.push({
        p: idxOf(e), cls: clsOf(e), w: Math.round(r.width), h: Math.round(r.height),
        text: (e.textContent || e.value || '').trim().slice(0, 12)
      });
    }
  });

  var baseFF = getComputedStyle(document.body).fontFamily.split(',')[0].trim();

  Array.prototype.forEach.call(document.querySelectorAll('button,input,select,textarea'), function (e) {
    var cs = getComputedStyle(e);
    out.ua.checked++;
    var isDefaultBg = cs.backgroundColor === 'rgb(239, 239, 239)' || cs.backgroundColor === 'rgb(240, 240, 240)';
    var isOutset = cs.borderTopStyle === 'outset' || cs.borderTopStyle === 'inset';
    if (isDefaultBg || isOutset) {
      out.ua.suspect.push({
        p: idxOf(e), cls: clsOf(e), tag: e.tagName.toLowerCase(), type: 'ua-style',
        bg: cs.backgroundColor, border: cs.borderTopStyle,
        text: (e.textContent || e.value || '').trim().slice(0, 12)
      });
    }
    if (baseFF && cs.fontFamily.indexOf(baseFF) === -1) {
      out.ua.suspect.push({
        p: idxOf(e), cls: clsOf(e), tag: e.tagName.toLowerCase(), type: 'font-not-inherited',
        got: cs.fontFamily.split(',')[0].trim(), want: baseFF,
        text: (e.textContent || e.value || '').trim().slice(0, 12)
      });
    }
  });

  Array.prototype.forEach.call(document.querySelectorAll('svg'), function (svg) {
    out.chart.svg++;
    var joins = {};
    var sig = {};
    var vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s]+/);
    var par = svg.getAttribute('preserveAspectRatio') || '';
    if (vb.length === 4) {
      var vw = parseFloat(vb[2]), vh = parseFloat(vb[3]);
      var sr = svg.getBoundingClientRect();
      if (vw > 0 && vh > 0 && sr.width > 0 && sr.height > 0) {
        var dev = Math.abs((sr.width / sr.height) / (vw / vh) - 1);
        if (par === 'none' && dev > 0.05) {
          out.chart.aspectDistort.push({
            p: idxOf(svg), at: svg.getAttribute('class') || 'svg',
            vb: Math.round(vw) + 'x' + Math.round(vh),
            render: Math.round(sr.width) + 'x' + Math.round(sr.height),
            dev: Math.round(dev * 1000) / 10 + '%'
          });
        }
      }
    }
    Array.prototype.forEach.call(svg.querySelectorAll('polyline,path,line'), function (ln) {
      var d = ln.getAttribute('points') || ln.getAttribute('d') || '';
      if (d.length > 20) {
        if (sig[d]) {
          out.chart.dupLines.push({ at: svg.getAttribute('class') || 'svg', tag: ln.tagName.toLowerCase(), key: d.slice(0, 28) });
        }
        sig[d] = 1;
      }
      var j = getComputedStyle(ln).strokeLinejoin;
      joins[j] = (joins[j] || 0) + 1;
    });
    var keys = Object.keys(joins);
    if (keys.length > 1) {
      out.chart.joinMismatch.push({ at: svg.getAttribute('class') || 'svg', joins: keys.join('/') });
    }
  });

  out.verdict = {
    fail: out.fail.length + out.contrast.fail.length + out.hotzone.fail.length + out.ua.suspect.length +
          out.truncation.clipped.length + out.truncation.textOverflow.length +
          out.chart.dupLines.length + out.chart.joinMismatch.length + out.chart.aspectDistort.length,
    warn: out.warn.length,
    contrast_fail: out.contrast.fail.length,
    hotzone_fail: out.hotzone.fail.length,
    ua_fail: out.ua.suspect.length,
    truncation_fail: out.truncation.clipped.length + out.truncation.textOverflow.length,
    chart_fail: out.chart.dupLines.length + out.chart.joinMismatch.length + out.chart.aspectDistort.length,
    chrome_fail: out.fail.filter(function (f) { return String(f.type).indexOf('B6') === 0; }).length
  };
  out.contrast.fail = out.contrast.fail.slice(0, 120);

  return JSON.stringify(out);
})()
