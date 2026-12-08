/* ============================================================
   砺石 · 手机端外壳补丁
   只做三件事：加一条顶部切换条、把侧栏/教学面板/输出面板变成可开合、
   把 WebView 里失效的 blob 下载转给原生保存。不碰 app.js 的业务逻辑。
   ============================================================ */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function qs(sel) { return document.querySelector(sel); }
  function isNarrow() { return window.innerWidth < 820 || (window.innerHeight < 520 && window.innerWidth < 960); }

  function showToast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ---------- 顶部切换条 ---------- */
  var nav = null;
  function setActive(key) {
    if (!nav) return;
    var btns = nav.querySelectorAll('.mnav-btn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].getAttribute('data-m') === key);
    }
  }

  function closeAllPanels() {
    document.body.classList.remove('mnav-open', 'mnav-debug', 'mdrawer', 'mout');
  }

  function openTab(key) {
    var tab = qs('.ttab[data-ttab="' + key + '"]');
    var tp = $('teachPane');
    if (tp) tp.classList.remove('collapsed');
    closeAllPanels();
    document.body.classList.add('mnav-open');
    if (tab) tab.click();
    setActive(key);
  }

  function openDebug() {
    closeAllPanels();
    document.body.classList.add('mnav-debug');
    var bp = $('bottomPane');
    if (bp) bp.style.display = 'flex';
    var tab = qs('.btab[data-btab="dbg"]');
    if (tab) tab.click();
    setActive('debug');
  }

  function openCode() {
    closeAllPanels();
    setActive('code');
  }

  function toggleOut() {
    var bp = $('bottomPane');
    if (!bp) return;
    var willShow = !document.body.classList.contains('mout') &&
                   !document.body.classList.contains('mnav-debug');
    if (willShow) {
      bp.style.display = 'flex';
      document.body.classList.add('mout');
    } else {
      document.body.classList.remove('mout', 'mnav-debug');
      if (!document.body.classList.contains('mnav-open')) setActive('code');
    }
  }

  function buildNav() {
    if (qs('.mnav')) { nav = qs('.mnav'); return; }
    var menu = qs('.menubar');
    if (!menu) return;
    nav = document.createElement('div');
    nav.className = 'mnav';
    nav.id = 'mnav';
    var items = [
      ['code', '代码'],
      ['lesson', '课程'],
      ['ex', '练习'],
      ['quiz', '自测'],
      ['teacher', '问老师'],
      ['bank', '题库'],
      ['sandbox', '沙盒'],
      ['debug', '调试'],
      ['files', '文件']
    ];
    items.forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'mnav-btn' + (it[0] === 'files' ? ' mnav-files' : '');
      b.setAttribute('data-m', it[0]);
      b.textContent = it[1];
      b.addEventListener('click', function () {
        if (it[0] === 'code') { openCode(); return; }
        if (it[0] === 'files') {
          document.body.classList.toggle('mdrawer');
          return;
        }
        if (it[0] === 'debug') { openDebug(); return; }
        openTab(it[0]);
      });
      nav.appendChild(b);
    });
    menu.parentNode.insertBefore(nav, menu.nextSibling);

    // 抽屉遮罩
    var mask = document.createElement('div');
    mask.className = 'mdrawer-mask';
    mask.addEventListener('click', function () { document.body.classList.remove('mdrawer'); });
    var main = qs('.main');
    if (main) main.appendChild(mask);

    // 输出面板：右下角入口 + 面板内收起按钮
    var fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'mnav-out';
    fab.textContent = '输出';
    fab.addEventListener('click', toggleOut);
    var win = qs('.win');
    if (win) win.appendChild(fab);

    var btabs = qs('.btabs');
    if (btabs) {
      var close = document.createElement('button');
      close.type = 'button';
      close.className = 'bsheet-close';
      close.textContent = '▾';
      close.title = '收起输出面板';
      close.addEventListener('click', function () {
        document.body.classList.remove('mout', 'mnav-debug');
        setActive('code');
      });
      btabs.appendChild(close);
    }

    // 桌面标签被程序自己切换时，同步高亮
    var ttabs = document.querySelectorAll('.ttab');
    for (var i = 0; i < ttabs.length; i++) {
      ttabs[i].addEventListener('click', function () {
        if (!document.body.classList.contains('mnav-open')) return;
        setActive(this.getAttribute('data-ttab'));
      });
    }
    setActive('code');
  }

  /* ---------- 返回键：先关面板，再由原生决定回退/退出 ---------- */
  window.__mBack = function () {
    if (document.body.classList.contains('mdrawer')) {
      document.body.classList.remove('mdrawer');
      return true;
    }
    if (document.body.classList.contains('mnav-debug') ||
        document.body.classList.contains('mout')) {
      document.body.classList.remove('mnav-debug', 'mout');
      setActive('code');
      return true;
    }
    if (document.body.classList.contains('mnav-open')) {
      closeAllPanels();
      setActive('code');
      return true;
    }
    return false;
  };

  /* ---------- blob: 下载 → 原生保存 ---------- */
  function installDownloadBridge() {
    if (!window.Android || typeof Android.saveDownload !== 'function') return;
    document.addEventListener('click', function (e) {
      var el = e.target;
      while (el && el !== document && el.tagName !== 'A') el = el.parentNode;
      if (!el || el.tagName !== 'A' || !el.href) return;
      if (el.href.indexOf('blob:') !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      var name = el.getAttribute('download') || 'download.txt';
      var url = el.href;
      fetch(url).then(function (r) { return r.blob(); }).then(function (blob) {
        var fr = new FileReader();
        fr.onload = function () {
          var s = String(fr.result);
          var i = s.indexOf(',');
          Android.saveDownload(name, blob.type || 'application/octet-stream', s.slice(i + 1));
        };
        fr.readAsDataURL(blob);
      }).catch(function (err) {
        showToast('导出失败：' + err);
      });
    }, true);
  }

  /* ---------- 初始化 ---------- */
  function init() {
    buildNav();
    installDownloadBridge();
    // 手机端默认：编辑器 + 收起的面板
    if (isNarrow()) {
      setActive('code');
      // app.js 的首次提示是桌面说法，手机上补一句正确的
      setTimeout(function () {
        showToast('点 ▶ 运行代码；顶部切换课程 / 练习 / 自测');
      }, 2700);
    }
    window.addEventListener('orientationchange', function () {
      setTimeout(function () { if (isNarrow()) { /* 保持当前面板状态 */ } }, 200);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
