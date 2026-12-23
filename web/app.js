/* 界面逻辑：VC2010 外壳 + 教学面板 + 真实执行（interp.js）
   纯函数（esc / highlight / lessonHTML / exHTML / quizHTML）不碰 DOM，
   所以可以在 node 里单独测。 */
(function (root) {
  'use strict';

  /* 版本号：只在这里改一处；换版本时同步 CHANGELOG.md 和 android/app/build.gradle */
  var APP_VERSION = '1.6.0';

  /* ==================== 纯函数 ==================== */

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var KW = ['int', 'char', 'double', 'float', 'void', 'long', 'short', 'unsigned',
    'signed', 'const', 'if', 'else', 'while', 'do', 'for', 'switch', 'case',
    'default', 'break', 'continue', 'return', 'sizeof', 'static', 'struct',
    'typedef', 'enum', 'union', 'extern', 'goto'];

  // 简易 C 语法着色：只有注释、字符串、字符、数字、关键字、函数名
  function highlight(src) {
    var out = '';
    var i = 0;
    var n = src.length;
    var lineStart = true;

    function push(cls, text) {
      out += cls ? '<span class="' + cls + '">' + esc(text) + '</span>' : esc(text);
    }

    while (i < n) {
      var c = src[i];

      if (c === '\n') { out += '\n'; i++; lineStart = true; continue; }

      // 预处理指令：行首的 #
      if (lineStart && (c === '#' || (c === ' ' && /^[ \t]*#/.test(src.slice(i))))) {
        var j = i;
        while (j < n && src[j] !== '\n') j++;
        push('t-pre', src.slice(i, j));
        i = j;
        lineStart = false;
        continue;
      }
      if (c !== ' ' && c !== '\t') lineStart = false;

      // 块注释
      if (c === '/' && src[i + 1] === '*') {
        var k = src.indexOf('*/', i + 2);
        k = k < 0 ? n : k + 2;
        push('t-com', src.slice(i, k));
        i = k;
        continue;
      }
      // 行注释
      if (c === '/' && src[i + 1] === '/') {
        var k2 = src.indexOf('\n', i);
        k2 = k2 < 0 ? n : k2;
        push('t-com', src.slice(i, k2));
        i = k2;
        continue;
      }
      // 字符串
      if (c === '"') {
        var k3 = i + 1;
        while (k3 < n && src[k3] !== '"') {
          if (src[k3] === '\\') k3++;
          k3++;
        }
        k3 = Math.min(k3 + 1, n);
        push('t-str', src.slice(i, k3));
        i = k3;
        continue;
      }
      // 字符常量
      if (c === "'") {
        var k4 = i + 1;
        while (k4 < n && src[k4] !== "'") {
          if (src[k4] === '\\') k4++;
          k4++;
        }
        k4 = Math.min(k4 + 1, n);
        push('t-str', src.slice(i, k4));
        i = k4;
        continue;
      }
      // 数字
      if (c >= '0' && c <= '9') {
        var k5 = i;
        while (k5 < n && /[0-9a-fA-FxX.]/.test(src[k5])) k5++;
        push('t-num', src.slice(i, k5));
        i = k5;
        continue;
      }
      // 标识符
      if (/[A-Za-z_]/.test(c)) {
        var k6 = i;
        while (k6 < n && /[A-Za-z0-9_]/.test(src[k6])) k6++;
        var word = src.slice(i, k6);
        if (KW.indexOf(word) >= 0) {
          push('t-kw', word);
        } else {
          var rest = src.slice(k6);
          if (/^\s*\(/.test(rest)) push('t-fn', word);
          else out += esc(word);
        }
        i = k6;
        continue;
      }

      out += esc(c);
      i++;
    }
    return out;
  }

  function lessonHTML(lesson, state) {
    var h = '';
    h += '<select class="lesson-select" id="lessonSel">';
    for (var i = 0; i < root.LESSONS.length; i++) {
      var L = root.LESSONS[i];
      h += '<option value="' + L.id + '"' + (L.id === lesson.id ? ' selected' : '') + '>' +
        esc(L.title) + '</option>';
    }
    h += '</select>';
    h += '<div class="map-toggle" data-map="1">📋 看全课程知识地图 →</div>';
    h += '<div class="les-title">第 ' + lesson.id + ' 课 · ' + esc(lesson.title) + '</div>';
    h += '<div class="les-sub">' + esc(lesson.sub) + '</div>';
    h += '<div class="les-goal">目标：' + esc(lesson.goal) + '</div>';
    if (lesson.runsInApp === false) {
      h += '<div class="les-warn">⚠ ' + esc(lesson.runNote || '这一课的代码需要真编译器。') + '</div>';
    }

    for (var s = 0; s < lesson.sections.length; s++) {
      var sec = lesson.sections[s];

      // 例题块：题目 → 思路 → 代码 → 运行结果 → 讲解
      if (sec.ex) {
        var ex = sec.ex;
        h += '<div class="ex-block">';
        h += '<div class="ex-hd">例 ' + esc(ex.no || (s + 1)) + '　' + esc(ex.title || '') + '</div>';
        if (ex.task) h += '<div class="ex-task"><b>题目</b>' + ex.task + '</div>';
        if (ex.think) h += '<div class="ex-think"><b>思路</b>' + ex.think + '</div>';
        if (ex.code) {
          h += '<pre>' + esc(ex.code) + '</pre>';
          h += '<div class="ex-act"><span class="askbtn" data-runcode="' + lesson.id + ':' + s + '">载入沙盒跑一遍</span></div>';
        }
        if (ex.out) h += '<div class="ex-out"><b>运行结果</b><pre>' + esc(ex.out) + '</pre></div>';
        if (ex.notes && ex.notes.length) {
          h += '<div class="ex-notes"><b>逐句看</b><ul>';
          for (var n = 0; n < ex.notes.length; n++) h += '<li>' + ex.notes[n] + '</li>';
          h += '</ul></div>';
        }
        h += '</div>';
        continue;
      }

      h += '<div class="sec"><h4>' + esc(sec.h) + '</h4>';
      h += '<p>' + sec.p + '</p>';
      if (sec.code) h += '<pre>' + esc(sec.code) + '</pre>';
      if (sec.out) h += '<div class="ex-out"><b>运行结果</b><pre>' + esc(sec.out) + '</pre></div>';
      if (sec.tip) h += '<div class="tip-box"><b>重点</b>' + sec.tip + '</div>';
      if (sec.warn) h += '<div class="warn-box"><b>常见错误</b>' + sec.warn + '</div>';
      h += '</div>';
    }

    h += '<div style="margin-top:14px;padding-top:10px;border-top:1px solid #eee;color:#666;font-size:11.5px">' +
      '左边编辑器里的代码就是这一课的例子。按 <b>Ctrl+F5</b> 运行它。' +
      '改坏了就 文件 → 恢复本课初始代码。</div>';
    return h;
  }

  function exDetail(key) {
    var map = root.EX_DETAIL || {};
    var d = map[key];
    if (d) return d;
    // 老数据：只有 hint
    var parts = String(key).split('-');
    var L = null;
    for (var i = 0; i < root.LESSONS.length; i++) {
      if (String(root.LESSONS[i].id) === parts[0]) { L = root.LESSONS[i]; break; }
    }
    var ex = L && L.exercises ? L.exercises[parseInt(parts[1], 10)] : null;
    return ex ? { think: ex.hint || '', answer: '' } : {};
  }

  function exHTML(lesson, state) {
    var h = '<div class="les-title" style="font-size:13.5px">第 ' + lesson.id + ' 课练习</div>' +
      '<div class="les-sub">点方框标记完成。每题都能「看思路」「看答案」「载入模板」；能判分的点「检查输出」。</div>';
    for (var i = 0; i < lesson.exercises.length; i++) {
      var ex = lesson.exercises[i];
      var key = lesson.id + '-' + i;
      var d = exDetail(key);
      var done = !!(state.exDone && state.exDone[key]);
      var judgeable = !!(d.expect && (d.stdin !== undefined || d.expect !== null));
      h += '<div class="ex-item' + (done ? ' done' : '') + '" data-ex="' + key + '">' +
        '<div class="bx">' + (done ? '✓' : '') + '</div>' +
        '<div class="tt">' + esc(ex.t) +
        '<div class="ex-act">' +
        '<span class="exbtn" data-exa="think:' + key + '">看思路</span>' +
        (d.answer ? '<span class="exbtn" data-exa="answer:' + key + '">看答案</span>' : '') +
        '<span class="exbtn" data-exa="load:' + key + '">载入模板</span>' +
        (judgeable ? '<span class="exbtn" data-exa="judge:' + key + '">检查输出</span>' : '') +
        '</div>' +
        '<div class="ex-detail" id="exd-' + key + '"></div>' +
        '</div></div>';
    }
    h += '<div style="margin-top:12px;color:#666;font-size:11.5px">' +
      '写完后按 Ctrl+Enter（或点工具栏 ▶）跑，看输出对不对。卡住就把代码贴给老师。</div>';
    return h;
  }

  function exAction(kind, key) {
    var box = $('exd-' + key);
    var d = exDetail(key);
    if (!box || !d) return;

    if (kind === 'load') {
      if (!d.starter) { toast('这题没有模板，直接写吧'); return; }
      openFile('practice.c', d.starter);
      toast('模板已载入 practice.c');
      return;
    }

    if (kind === 'judge') {
      var r;
      try {
        r = window.MiniC.run(codeEl.value, { input: d.stdin || '', files: state.vdisk });
      } catch (err) {
        box.className = 'ex-detail show bad';
        box.innerHTML = '模拟器出错：' + esc(err.message);
        return;
      }
      syncDisk(r.files);
      box.className = 'ex-detail show';
      if (!r.ok) {
        box.innerHTML = '<b style="color:#b3261e">程序没跑起来</b>：第 ' + r.error.line + ' 行 ' + esc(r.error.cError);
        return;
      }
      var got = normalizeOut(r.out, true);
      var want = normalizeOut(d.expect, true);
      if (got === want) {
        state.exDone[key] = true;
        saveState();
        var item = document.querySelector('[data-ex="' + key + '"]');
        if (item) { item.classList.add('done'); var bx = item.querySelector('.bx'); if (bx) bx.textContent = '✓'; }
        box.innerHTML = '<b style="color:#1a7f37">✓ 通过</b>　输出和样例一致。';
      } else {
        box.innerHTML = '<b style="color:#b3261e">还不对</b><br>期望：<pre>' + esc(d.expect) +
          '</pre>你的输出：<pre>' + esc(r.out || '（没有输出）') + '</pre>';
      }
      return;
    }

    var open = box.classList.contains('show') && box.getAttribute('data-kind') === kind;
    if (open) { box.classList.remove('show'); box.innerHTML = ''; return; }
    box.className = 'ex-detail show';
    box.setAttribute('data-kind', kind);
    box.innerHTML = kind === 'answer'
      ? '<b>参考解</b><pre>' + esc(d.answer || '') + '</pre>'
      : '<b>思路</b><p>' + (d.think || exDetail(key).think || '暂无') + '</p>' +
        (d.answer ? '<p class="muted">先自己写，写不下去再点「看答案」。</p>' : '');
  }


  /* ---------- 自测题库 ----------
     quiz.js 是主题库；lessons.js 里每课原有的 3 题作为补充一起进来。 */

  function allQuiz() {
    var out = [];
    var Q = root.QUIZ || [];
    var i, j, k;
    for (i = 0; i < Q.length; i++) out.push(Q[i]);
    // 模考专用题只在主动回传后加入自测，避免同一模板的变式挤占原题库。
    (root.EXAM_ITEMS || []).forEach(function (item) {
      if (state.quiz.answers[item.id] !== undefined) out.push(item);
    });
    var L = root.LESSONS || [];
    for (j = 0; j < L.length; j++) {
      var qs = L[j].quiz || [];
      for (k = 0; k < qs.length; k++) {
        out.push({
          id: 'L' + L[j].id + '-' + k, ch: L[j].id, cat: '本课补充', d: 2,
          q: qs[k].q, options: qs[k].options, answer: qs[k].answer, explain: qs[k].explain
        });
      }
    }
    return out;
  }

  function quizCounts() {
    var all = allQuiz();
    var answered = 0, right = 0, wrong = [];
    for (var i = 0; i < all.length; i++) {
      var a = state.quiz.answers[all[i].id];
      if (a === undefined) continue;
      answered++;
      if (a === all[i].answer) right++;
      else wrong.push(all[i].id);
    }
    var emp = 0;
    for (var k = 0; k < all.length; k++) if (all[k].cat === '老师强调') emp++;
    return { total: all.length, answered: answered, right: right, wrong: wrong, emp: emp };
  }

  function quizFiltered() {
    var all = allQuiz();
    var f = state.quiz.filter;
    var lesson = currentLesson();
    if (f === 'ch') {
      var ch = lesson.ch || lesson.id;
      return all.filter(function (x) { return x.ch === ch; });
    }
    if (f === 'emp') {
      return all.filter(function (x) { return x.cat === '老师强调'; });
    }
    if (f === 'wrong') {
      return all.filter(function (x) {
        var a = state.quiz.answers[x.id];
        return a !== undefined && a !== x.answer;
      });
    }
    if (f === 'random') {
      var ids = state.quiz.random || [];
      var out = [];
      for (var i = 0; i < ids.length; i++) {
        for (var j = 0; j < all.length; j++) {
          if (all[j].id === ids[i]) { out.push(all[j]); break; }
        }
      }
      return out;
    }
    return all;
  }

  function quizCardHTML(q, idx) {
    var picked = state.quiz.answers[q.id];
    var h = '<div class="qcard" data-qid="' + q.id + '">';
    h += '<div class="q"><span class="qno">' + (idx + 1) + '.</span> ' + esc(q.q) +
      '<span class="qtag">' + esc(q.cat) + '</span></div>';
    for (var o = 0; o < q.options.length; o++) {
      var cls = 'qopt';
      if (picked !== undefined) {
        if (o === q.answer) cls += ' right';
        else if (o === picked) cls += ' wrong';
      }
      h += '<div class="' + cls + '" data-opt="' + o + '">' +
        '<span class="om">' + String.fromCharCode(65 + o) + '</span>' +
        '<span>' + esc(q.options[o]) + '</span></div>';
    }
    var shown = picked !== undefined;
    h += '<div class="qexp' + (shown ? ' show' : '') + '">' +
      (shown ? (picked === q.answer ? '<b>对。</b> ' :
        '<b>不对，正确答案是 ' + String.fromCharCode(65 + q.answer) + '。</b> ') + esc(q.explain) : '') +
      '</div></div>';
    return h;
  }

  function quizHTML() {
    if (state.quizView !== 'bank') return dailyHTML();
    var counts = quizCounts();
    var lesson = currentLesson();
    var f = state.quiz.filter;
    var list = quizFiltered();
    var rate = counts.answered ? Math.round(counts.right / counts.answered * 100) : 0;

    var h = '<div class="dl-more" style="margin:-4px 0 8px"><span class="dl-link" data-qview="daily">← 回到今日 5 题</span></div>' +
      '<div class="qz-head">' +
      '<div class="qz-filters">' +
      '<span class="qz-f' + (f === 'ch' ? ' on' : '') + '" data-qf="ch">本课（第 ' + (lesson.ch || lesson.id) + ' 章）</span>' +
      '<span class="qz-f' + (f === 'all' ? ' on' : '') + '" data-qf="all">全部</span>' +
      '<span class="qz-f' + (f === 'emp' ? ' on' : '') + '" data-qf="emp">老师强调 (' + counts.emp + ')</span>' +
      '<span class="qz-f' + (f === 'wrong' ? ' on' : '') + '" data-qf="wrong">错题本 (' + counts.wrong.length + ')</span>' +
      '<span class="qz-f' + (f === 'random' ? ' on' : '') + '" data-qf="random">随机 10 题</span>' +
      '</div>' +
      '<div class="qz-stat">共 <b>' + counts.total + '</b> 题 · 已答 <b>' + counts.answered +
      '</b> · 正确率 <b>' + rate + '%</b></div>' +
      '</div>';

    if (!list.length) {
      h += '<div class="qz-empty">' +
        (f === 'wrong' ? '错题本是空的——要么你全做对了，要么还没开始做。' :
          f === 'ch' ? '这一课没有配题，切到「全部」看看，或者点「随机 10 题」。' : '没有题目。') +
        '</div>';
      return h;
    }

    h += '<div class="qz-list">';
    for (var i = 0; i < list.length; i++) h += quizCardHTML(list[i], i);
    h += '</div>';
    return h;
  }

  /* ---------- 每日 5 题 ---------- */

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function dayNumber() {
    return Math.floor(Date.now() / 86400000);
  }

  function seededShuffle(arr, seed) {
    var a = arr.slice();
    var x = seed >>> 0 || 1;
    for (var i = a.length - 1; i > 0; i--) {
      x = (x * 1103515245 + 12345) & 0x7fffffff;
      var j = x % (i + 1);
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function currentStage() {
    var D = root.DAILY || { stages: [] };
    var i = state.daily.stageIdx || 0;
    return D.stages[i] || D.stages[0];
  }

  function buildDaily() {
    var D = root.DAILY || { stages: [], tasks: [] };
    var st = state.daily;
    var today = todayStr();
    if (st.date === today && st.ids && st.ids.length) return st;

    var stage = currentStage();
    var pool = allQuiz().filter(function (q) { return stage.chapters.indexOf(q.ch) >= 0; });
    var unseen = pool.filter(function (q) { return state.quiz.answers[q.id] === undefined; });
    var src = unseen.length >= 3 ? unseen : pool;
    var seed = dayNumber() + (st.stageIdx || 0) * 7;

    var pick = seededShuffle(src, seed).slice(0, 3);
    var wrong = allQuiz().filter(function (q) {
      var a = state.quiz.answers[q.id];
      return a !== undefined && a !== q.answer && pick.indexOf(q) < 0;
    });
    var review = wrong.length ? wrong[dayNumber() % wrong.length] : null;

    var tasks = D.tasks.filter(function (t) { return t.stage === stage.key; });
    var task = tasks.length ? tasks[dayNumber() % tasks.length] : null;

    st.date = today;
    st.ids = pick.map(function (q) { return q.id; });
    st.reviewId = review ? review.id : null;
    st.taskId = task ? task.id : null;
    st.taskPassed = false;
    saveState();
    return st;
  }

  function dailyItems() {
    var st = buildDaily();
    var all = allQuiz();
    var out = [];
    for (var i = 0; i < st.ids.length; i++) {
      for (var j = 0; j < all.length; j++) if (all[j].id === st.ids[i]) { out.push({ q: all[j], kind: 'quiz' }); break; }
    }
    if (st.reviewId) {
      for (var k = 0; k < all.length; k++) if (all[k].id === st.reviewId) { out.push({ q: all[k], kind: 'review' }); break; }
    }
    return out;
  }

  function dailyProgress() {
    var st = state.daily;
    var items = dailyItems();
    var done = 0;
    for (var i = 0; i < items.length; i++) {
      if (state.quiz.answers[items[i].q.id] !== undefined) done++;
    }
    var total = items.length + (st.taskId ? 1 : 0);
    if (st.taskPassed) done++;
    return { done: done, total: total };
  }

  function markDailyDone() {
    var st = state.daily;
    var p = dailyProgress();
    if (p.done < p.total) return;
    if (st.lastDone === todayStr()) return;
    var y = new Date(Date.now() - 86400000);
    var yStr = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
    st.streak = (st.lastDone === yStr) ? (st.streak || 0) + 1 : 1;
    st.lastDone = todayStr();
    saveState();
    toast('今天的 5 题做完了，连续 ' + st.streak + ' 天');
  }

  function normalizeOut(s, lenient) {
    var lines = String(s || '').replace(/\r/g, '').split('\n');
    for (var i = 0; i < lines.length; i++) {
      lines[i] = lines[i].replace(/\s+$/, '');
      if (lenient) lines[i] = lines[i].replace(/\s+/g, ' ').replace(/^ | $/g, '');
    }
    while (lines.length && lines[lines.length - 1] === '') lines.pop();
    return lines.join('\n');
  }

  function refreshDailyProgressUI() {
    var p = dailyProgress();
    var el = $('dailyProgress');
    if (el) el.textContent = p.done + ' / ' + p.total;
  }

  function checkDailyTask() {
    var task = dailyTask();
    if (!task) return;
    var box = $('dlResult');
    var r;
    try {
      r = window.MiniC.run(codeEl.value, { input: task.stdin || '', files: state.vdisk });
    } catch (e) {
      if (box) box.innerHTML = '<b>模拟器出错</b>：' + esc(e.message);
      return;
    }
    syncDisk(r.files);

    if (!r.ok) {
      if (box) {
        box.className = 'dl-result bad';
        box.innerHTML = '<b>程序没跑起来</b>：第 ' + r.error.line + ' 行 ' + esc(r.error.cError);
      }
      return;
    }

    var got = normalizeOut(r.out, task.lenient);
    var want = normalizeOut(task.expect, task.lenient);
    if (got === want) {
      state.daily.taskPassed = true;
      saveState();
      if (box) {
        box.className = 'dl-result ok';
        box.innerHTML = '<b>✓ 通过</b>　输出和期望一致。';
      }
      refreshDailyProgressUI();
      markDailyDone();
    } else {
      recordWeak(task.stage === 'pointer' ? '指针' : task.stage === 'array' ? '数组' : '循环');
      if (box) {
        box.className = 'dl-result bad';
        box.innerHTML = '<b>还不对</b>（比的是输出，不是代码写法）<br>期望：<pre>' +
          esc(task.expect) + '</pre>你的输出：<pre>' + esc(r.out || '（没有任何输出）') + '</pre>';
      }
    }
  }

  function dailyTask() {
    var D = root.DAILY || { tasks: [] };
    for (var i = 0; i < D.tasks.length; i++) if (D.tasks[i].id === state.daily.taskId) return D.tasks[i];
    return null;
  }

  function dailyHTML() {
    var D = root.DAILY || { stages: [] };
    var stage = currentStage();
    var st = state.daily;
    var p = dailyProgress();
    var h = '' +
      '<div class="daily">' +
      '<div class="dl-head"><span class="dl-t">今日 5 题</span>' +
      '<span class="dl-s">' + esc(stage.name) + '</span>' +
      '<span class="dl-streak">' + (st.streak ? ('连续 ' + st.streak + ' 天') : '第一天') + '</span>' +
      '<span class="dl-prog" id="dailyProgress">' + p.done + ' / ' + p.total + '</span></div>' +
      '<div class="dl-tip">' + esc(stage.tip) + '</div>' +
      '<div class="dl-stages">';
    for (var i = 0; i < D.stages.length; i++) {
      h += '<span class="dl-st' + (i === (st.stageIdx || 0) ? ' on' : '') + '" data-stage="' + i + '">' +
        esc(D.stages[i].name.replace('第 ', '第')) + '</span>';
    }
    h += '<span class="dl-link" data-qview="bank">看全部题 →</span></div>';

    var items = dailyItems();
    for (var k = 0; k < items.length; k++) {
      var it = items[k];
      var tag = it.kind === 'review' ? '<div class="dl-tag">复习：之前做错的</div>' : '';
      h += tag + quizCardHTML(it.q, k);
    }

    var task = dailyTask();
    if (task) {
      h += '<div class="dl-task"><div class="dl-tag">动手写：' + esc(task.title) + '</div>' +
        '<div class="dl-prompt">' + esc(task.prompt) + '</div>' +
        '<div class="dl-acts">' +
        '<span class="askbtn" data-loadtask="1">载入起始代码到编辑器</span>' +
        '<span class="askbtn" data-checktask="1">检查我的输出</span>' +
        '<span class="askbtn" data-hint="1">看提示</span>' +
        '</div>' +
        '<div class="dl-hint" id="dlHint" style="display:none">' + esc(task.hint) + '</div>' +
        '<div class="dl-result" id="dlResult">' +
        (st.taskPassed ? '<span style="color:#1a7f37">✓ 这道题已经通过了</span>' : '') +
        '</div></div>';
    }

    if (p.done >= p.total) {
      h += '<div class="dl-done">今天的 5 题做完了 🎉 明天再来。</div>';
    }
    h += '</div>';
    h += '<div class="dl-more"><span class="dl-link" data-qview="bank">还想多做题？看全部 ' +
      allQuiz().length + ' 道 →</span></div>';
    return h;
  }

  /* ---------- 知识地图（从各课的小节标题生成，不额外造内容） ---------- */

  function mapHTML() {
    var L = root.LESSONS || [];
    var LEC = root.LECTURES || { items: [] };
    var h = '<div class="map-toggle" data-map="1">← 回到本课</div>' +
      '<div class="les-title" style="font-size:13.5px">知识地图</div>';

    // —— 老师怎么讲的 ——
    var pages = 0;
    for (var q = 0; q < LEC.items.length; q++) pages += LEC.items[q].pages;
    h += '<div class="map-sec">老师怎么讲的<span class="map-sub">' + esc(LEC.teacher || '') +
      ' · ' + LEC.items.length + ' 课时 · ' + pages + ' 页</span></div>';

    for (var i = 0; i < LEC.items.length; i++) {
      var it = LEC.items[i];
      var key = 'lec:' + it.id;
      var open = !!state.mapOpen[key];
      h += '<div class="map-les">';
      h += '<div class="map-t" data-fold="' + key + '" style="cursor:default">' +
        '<span class="tw" style="display:inline-block;width:10px;color:#666">' + (open ? '▾' : '▸') + '</span> ' +
        esc(it.title) + '<span class="map-sub">' + it.pages + ' 页</span></div>';
      if (open) {
        h += '<div class="map-pts" style="margin:5px 0 4px">';
        for (var k = 0; k < it.outline.length; k++) h += '<span class="map-pt">' + esc(it.outline[k]) + '</span>';
        h += '</div>';
        if (it.emphasis && it.emphasis.length) {
          h += '<div class="map-emp"><b>老师强调：</b>';
          for (var e = 0; e < it.emphasis.length; e++) {
            h += (e ? '；' : '') + esc(it.emphasis[e]);
          }
          h += '</div>';
        }
        if (it.lessonIds && it.lessonIds.length) {
          h += '<div style="margin-top:5px">';
          for (var m = 0; m < it.lessonIds.length; m++) {
            h += '<span class="askbtn" data-goto="' + it.lessonIds[m] + '">看第 ' + it.lessonIds[m] + ' 课</span>';
          }
          h += '</div>';
        }
      }
      h += '</div>';
    }
    if (LEC.missing) h += '<div class="map-note">' + esc(LEC.missing) + '</div>';

    // —— 按教材章节 ——
    h += '<div class="map-sec" style="margin-top:14px">按教材章节<span class="map-sub">' + L.length + ' 课</span></div>';
    var total = 0;
    for (var j = 0; j < L.length; j++) {
      var les = L[j];
      var pts = [];
      for (var t = 0; t < les.sections.length; t++) pts.push(les.sections[t].h);
      total += pts.length;
      h += '<div class="map-les" data-goto="' + les.id + '">' +
        '<div class="map-t">第 ' + les.id + ' 课 · ' + esc(les.title) +
        (les.runsInApp === false ? '<span class="map-sub" style="color:#b26a00">需真编译器</span>' : '') +
        '<span class="map-sub">' + esc(les.ch ? ('第 ' + les.ch + ' 章') : '') + '</span></div>' +
        '<div class="map-pts">';
      for (var p2 = 0; p2 < pts.length; p2++) h += '<span class="map-pt">' + esc(pts[p2]) + '</span>';
      h += '</div></div>';
    }
    h += '<div class="map-note">共 ' + total + ' 个知识点，' + L.length + ' 课。</div>';
    return h;
  }

  /* ---------- 把模型返回的文本变成 HTML ---------- */

  function inlineFmt(src) {
    var h = esc(src);
    h = h.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    h = h.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    h = h.replace(/\n/g, '<br>');
    return h;
  }

  // 先整体转义，再把 ``` 代码块单独拎出来，避免代码里的换行被换成 <br>
  function fmtReply(text) {
    var raw = String(text == null ? '' : text);
    var out = '';
    var re = /```([a-zA-Z]*)\n([\s\S]*?)```/g;
    var last = 0;
    var m;
    while ((m = re.exec(raw))) {
      out += inlineFmt(raw.slice(last, m.index));
      out += '<pre>' + esc(m[2].replace(/\n$/, '')) + '</pre>';
      last = re.lastIndex;
    }
    out += inlineFmt(raw.slice(last));
    return out;
  }

  /* ---------- 调试：在轨迹里算下一步 ---------- */

  function stepIndex(trace, idx, mode) {
    if (!trace || !trace.length) return -1;
    if (idx < 0) return 0;
    if (mode === 'into') return idx + 1 < trace.length ? idx + 1 : -1;
    var d = trace[idx].depth;
    for (var j = idx + 1; j < trace.length; j++) {
      if (mode === 'over' && trace[j].depth <= d) return j;
      if (mode === 'out' && trace[j].depth < d) return j;
    }
    return -1;
  }

  function nextBreakpoint(trace, idx, breakpoints) {
    for (var j = idx + 1; j < trace.length; j++) {
      if (breakpoints[trace[j].line]) return j;
    }
    return -1;
  }

  root.AppPure = {
    esc: esc, highlight: highlight, lessonHTML: lessonHTML, exHTML: exHTML,
    quizHTML: quizHTML, mapHTML: mapHTML, allQuiz: allQuiz,
    todayTask: function () { return dailyTask(); }, normalizeOut: normalizeOut, buildDaily: buildDaily,
    renderTree: renderTree, openFile: openFile, newFile: newFile, renameFile: renameFile,
    exAction: exAction, exDetail: exDetail,
    markLines: markLines, clearMarks: clearMarks, applyChatMarkers: applyChatMarkers,
    askText: askText, closeAsk: closeAsk, nextFileName: nextFileName,
    renderMarks: renderMarks, lineTop: lineTop, codeLH: codeLH, applyCodeFont: applyCodeFont,
    APP_VERSION: APP_VERSION,
    loadState: loadState, saveState: saveState,
    collectAllData: collectAllData, importAllData: importAllData, backupSummary: backupSummary,
    exportAllData: exportAllData, handleImportFile: handleImportFile,
    filesNow: function () { return state.files; },
    profileNow: function () { return state.profile; },
    stripMarkers: stripMarkers,
    deleteFile: deleteFile, doTreeAction: doTreeAction, showTreeMenu: showTreeMenu,
    recordWeak: recordWeak, profileSummary: profileSummary, renderChatMemo: renderChatMemo,
    addPlanItem: addPlanItem, removePlanItem: removePlanItem, removePlanByText: removePlanByText,
    planPromptText: planPromptText, planList: planList,
    newSession: newSession, switchSession: switchSession, deleteSession: deleteSession,
    chatSessions: chatSessions, currentSession: currentSession,
    platformDoc: platformDoc, isPlatformQ: isPlatformQ, retrieveFor: retrieveFor,
    examHTML: examHTML, examCheck: checkExam, examImport: importExamDoc, examTask: function (id) { return examTask(id); },
    fmtReply: fmtReply, stepIndex: stepIndex, nextBreakpoint: nextBreakpoint
  };

  if (typeof document === 'undefined') {
    if (typeof module !== 'undefined' && module.exports) module.exports = root.AppPure;
    return;
  }

  /* ==================== DOM 部分 ==================== */

  function $(id) { return document.getElementById(id); }

  var STORE_KEY = 'cc2010.v1';

  var state = {
    lessonId: 1,
    ttab: 'lesson',
    btab: 'out',
    exDone: {},
    doneLesson: {},
    code: {},
    files: {},
    activeFile: '',
    profile: { weak: {} },
    plan: [],
    examDone: {},
    chatSessions: [],
    chatCurrent: '',
    apiCfg: null,
    lastError: '',
    lastOutput: '',
    dbg: { active: false, trace: [], idx: 0, breakpoints: {}, result: null },
    bank: { done: {}, open: {}, limit: {}, q: '', maxDiff: 0, hideDone: false },
    quiz: { answers: {}, filter: 'ch', random: [] },
    mapOpen: {},
    vdisk: {},
    snippets: [],
    codeFS: 13,
    daily: { date: '', stageIdx: 0, ids: [], reviewId: null, taskId: null, taskPassed: false, streak: 0, lastDone: '' },
    quizView: 'daily',
    lessonMap: false
  };

  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      state.lessonId = s.lessonId || 1;
      state.exDone = s.exDone || {};
      state.doneLesson = s.doneLesson || {};
      state.code = s.code || {};      // 旧版字段，下面会迁移成 files
      state.files = s.files || {};
      state.activeFile = s.activeFile || '';
      if (s.profile && s.profile.weak) state.profile = s.profile;
      if (s.quiz) {
        state.quiz.answers = s.quiz.answers || {};
        state.quiz.filter = s.quiz.filter || 'ch';
      }
      state.vdisk = s.vdisk || {};
      if (s.daily) {
        state.daily = Object.assign(state.daily, s.daily);
      }
      state.quizView = s.quizView || 'daily';
      state.codeFS = s.codeFS || 13;
      state.plan = Array.isArray(s.plan) ? s.plan : [];
      state.examDone = s.examDone || {};
      state.chatSessions = Array.isArray(s.chatSessions) ? s.chatSessions : [];
      state.chatCurrent = s.chatCurrent || '';
      state.snippets = s.snippets || [];
      if (s.bank) {
        state.bank.done = s.bank.done || {};
        state.bank.open = s.bank.open || {};
        state.bank.hideDone = !!s.bank.hideDone;
      }
    } catch (e) { /* 忽略 */ }
  }

  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        v: 2,                       // 存储格式版本，以后结构变了靠它做迁移
        lessonId: state.lessonId,
        files: state.files,
        activeFile: state.activeFile,
        profile: state.profile,
        exDone: state.exDone,
        doneLesson: state.doneLesson,
        code: state.code,
        vdisk: state.vdisk,
        daily: state.daily,
        quizView: state.quizView,
        plan: state.plan,
        examDone: state.examDone,
        chatSessions: state.chatSessions,
        chatCurrent: state.chatCurrent,
        codeFS: state.codeFS,
        snippets: state.snippets,
        bank: { done: state.bank.done, open: state.bank.open, hideDone: state.bank.hideDone },
        quiz: { answers: state.quiz.answers, filter: state.quiz.filter }
      }));
    } catch (e) { /* 忽略 */ }
  }

  function currentLesson() {
    for (var i = 0; i < root.LESSONS.length; i++) {
      if (root.LESSONS[i].id === state.lessonId) return root.LESSONS[i];
    }
    return root.LESSONS[0];
  }

  function fileNameFor(lesson) {
    return lesson.key.replace(/^\d+-/, '') + '.c';
  }

  /* ---------- 应用内输入框 ---------- */

  var _askCb = null;

  function askText(title, def, cb) {
    var m = $('askModal');
    if (!m) { if (cb) cb(def); return; }        // 没有对话框就直接用默认值
    _askCb = cb;
    $('askTitle').textContent = title;
    var inp = $('askInput');
    inp.value = def || '';
    m.classList.add('show');
    setTimeout(function () { try { inp.focus(); inp.select(); } catch (e) { /* 忽略 */ } }, 30);
  }

  function closeAsk(ok) {
    var m = $('askModal');
    if (m) m.classList.remove('show');
    var cb = _askCb;
    _askCb = null;
    if (ok && cb) cb($('askInput').value);
  }

  function initAskModal() {
    if ($('askOk')) $('askOk').addEventListener('click', function () { closeAsk(true); });
    if ($('askCancel')) $('askCancel').addEventListener('click', function () { closeAsk(false); });
    var inp = $('askInput');
    if (inp) {
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); closeAsk(true); }
        else if (e.key === 'Escape') { e.preventDefault(); closeAsk(false); }
      });
    }
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 1900);
  }

  /* ---------- 文件模型（真文件树） ---------- */

  function fileNameById(id) {
    for (var i = 0; i < root.LESSONS.length; i++) {
      if (root.LESSONS[i].id === id) return fileNameFor(root.LESSONS[i]);
    }
    return '';
  }

  var _extraApplied = false;
  function applyLessonExtra() {
    if (_extraApplied) return;
    _extraApplied = true;
    var E = root.LESSON_EXTRA || {};
    for (var i = 0; i < root.LESSONS.length; i++) {
      var L = root.LESSONS[i];
      var e = E[L.id];
      if (e && e.sections && e.sections.length) {
        L.sections = L.sections.concat(e.sections);
      }
    }
  }

  function initFileModel() {
    if (!state.files) state.files = {};
    // 旧版本是按 lessonId 存的，迁移过来
    if (state.code && typeof state.code === 'object') {
      for (var k in state.code) {
        if (typeof state.code[k] !== 'string') continue;
        var nm = (k === 'sandbox') ? 'sandbox.c' : fileNameById(k);
        if (nm && state.files[nm] === undefined) state.files[nm] = state.code[k];
      }
      state.code = {};
    }
    for (var j = 0; j < root.LESSONS.length; j++) {
      var fn = fileNameFor(root.LESSONS[j]);
      if (state.files[fn] === undefined) state.files[fn] = root.LESSONS[j].starter;
    }
    if (!state.activeFile || state.files[state.activeFile] === undefined) {
      state.activeFile = fileNameFor(currentLesson());
    }
  }

  function openFile(name, text) {
    if (!name) return;
    if (state.files[name] === undefined) state.files[name] = text === undefined ? '' : text;
    else if (text !== undefined) state.files[name] = text;
    state.activeFile = name;
    clearMarks();
    setCode(state.files[name], false);
    refreshFileLabels();
    renderTree();
    saveState();
  }

  // new1.c / new2.c … 第一个没被占用的
  function nextFileName() {
    for (var i = 1; i < 999; i++) {
      var n = 'new' + i + '.c';
      if (state.files[n] === undefined) return n;
    }
    return 'new999.c';
  }

  function newFile(rawName) {
    var name = String(rawName || '').replace(/[\/\\:*?"<>|]/g, '').trim();
    if (!name) return;
    if (!/\.(c|h)$/i.test(name)) name += '.c';
    if (state.files[name] !== undefined) { toast('已经有同名文件了'); openFile(name); return; }
    openFile(name, '#include <stdio.h>\n\nint main(void)\n{\n    \n    return 0;\n}\n');
    toast('已新建 ' + name);
  }

  function renameFile(oldName, rawName) {
    var name = String(rawName || '').replace(/[\/\\:*?"<>|]/g, '').trim();
    if (!name || name === oldName) return;
    if (!/\.(c|h)$/i.test(name)) name += '.c';
    if (state.files[name] !== undefined) { toast('已经有同名文件了'); return; }
    state.files[name] = state.files[oldName];
    delete state.files[oldName];
    if (state.activeFile === oldName) state.activeFile = name;
    refreshFileLabels();
    renderTree();
    saveState();
    toast('已改名为 ' + name);
  }

  function deleteFile(name) {
    if (Object.keys(state.files).length <= 1) { toast('至少留一个文件'); return; }
    if (!window.confirm('从项目里删除 ' + name + ' ？')) return;
    delete state.files[name];
    if (state.activeFile === name) {
      var rest = Object.keys(state.files).sort();
      openFile(rest[0]);
    } else {
      renderTree();
      saveState();
    }
    toast('已删除 ' + name);
  }

  // 是不是"某一课的固定文件"（hello.c / loop.c …）
  function isLessonFile(name) {
    for (var i = 0; i < root.LESSONS.length; i++) {
      if (fileNameFor(root.LESSONS[i]) === name) return true;
    }
    return false;
  }

  // 解决方案 → 项目 → 文件夹 → 文件，四层
  // 只显示当前这一课的文件 + 你自己建的文件，别的课的文件不显示
  function renderTree() {
    var el = $('tree');
    if (!el) return;
    // 当前这一课的固定文件 + 你自己建的文件；别的课的文件不显示
    var lessonFile = fileNameFor(currentLesson());
    var names = Object.keys(state.files || {}).filter(function (n) {
      return n === lessonFile || !isLessonFile(n);
    }).sort(function (a, b) { return a < b ? -1 : 1; });
    var h = '';
    h += '<div class="tree-row" data-node="solution">' +
      '<span class="tw">▾</span><span class="ico sol">▣</span>解决方案 \'CStudy\'（1 个项目）</div>';
    h += '<div class="tree-row depth1" data-node="project">' +
      '<span class="tw">▾</span><span class="ico">▤</span>CStudy</div>';
    h += '<div class="tree-row depth2" data-node="folder">' +
      '<span class="tw">▾</span><span class="ico">▫</span>源文件</div>';
    for (var i = 0; i < names.length; i++) {
      var n = names[i];
      h += '<div class="tree-row depth3' + (n === state.activeFile ? ' sel' : '') +
        '" data-node="file" data-file="' + esc(n) + '">' +
        '<span class="ico cfile">C</span><span>' + esc(n) + '</span></div>';
    }
    h += '<div class="tree-row depth2" data-node="folder"><span class="tw">▸</span><span class="ico">▫</span>头文件</div>';
    h += '<div class="tree-row depth2" data-node="folder"><span class="tw">▸</span><span class="ico">▫</span>资源文件</div>';
    el.innerHTML = h;
  }

  var TREE_MENU = {
    solution: [['build', '生成解决方案'], ['-'], ['props', '属性']],
    project: [['additem', '添加 → 新建项…'], ['addexist', '添加 → 现有项…'], ['-'],
      ['build', '生成'], ['clean', '清理'], ['-'], ['props', '属性']],
    folder: [['additem', '添加 → 新建项…']],
    file: [['open', '打开'], ['rename', '重命名'], ['delete', '删除'], ['-'], ['build', '生成']]
  };

  function showTreeMenu(kind, file, x, y) {
    var menu = $('treeMenu');
    if (!menu) return;
    var items = TREE_MENU[kind] || [];
    var h = '';
    for (var i = 0; i < items.length; i++) {
      h += items[i][0] === '-'
        ? '<div class="ctx-sep"></div>'
        : '<div class="ctx-item" data-treeact="' + items[i][0] + '">' + items[i][1] + '</div>';
    }
    menu.innerHTML = h;
    menu.setAttribute('data-target', file || '');
    menu.classList.add('show');
    menu.style.left = Math.min(x, (window.innerWidth || 1440) - 210) + 'px';
    menu.style.top = Math.min(y, (window.innerHeight || 900) - 190) + 'px';
  }

  function doTreeAction(act, file) {
    if (act === 'build') { build(); return; }
    if (act === 'clean') { clearOut(); toast('已清理输出'); return; }
    if (act === 'props') { toast('属性页在模拟器里是占位'); return; }
    if (act === 'addexist') { toast('模拟器没有"现有项"，直接用新建项') ; return; }
    if (act === 'additem') {
      newFile(nextFileName());
      return;
    }
    if (act === 'open' && file) { openFile(file); return; }
    if (act === 'rename' && file) {
      askText('重命名', file, function (nn) { if (nn) renameFile(file, nn); });
      return;
    }
    if (act === 'delete' && file) { deleteFile(file); }
  }

  function initTree() {
    var tree = $('tree');
    var menu = $('treeMenu');
    if (!tree || !menu) return;

    tree.addEventListener('click', function (e) {
      var row = e.target.closest ? e.target.closest('[data-node]') : null;
      if (!row) return;
      if (row.getAttribute('data-node') === 'file') openFile(row.getAttribute('data-file'));
      menu.classList.remove('show');
    });

    tree.addEventListener('contextmenu', function (e) {
      var row = e.target.closest ? e.target.closest('[data-node]') : null;
      if (!row) return;
      e.preventDefault();
      showTreeMenu(row.getAttribute('data-node'), row.getAttribute('data-file') || '', e.clientX, e.clientY);
    });

    menu.addEventListener('click', function (e) {
      var it = e.target.closest ? e.target.closest('[data-treeact]') : null;
      if (!it) return;
      var act = it.getAttribute('data-treeact');
      var file = menu.getAttribute('data-target') || '';
      menu.classList.remove('show');
      doTreeAction(act, file);
    });

    document.addEventListener('click', function (e) {
      if (menu.contains && menu.contains(e.target)) return;
      menu.classList.remove('show');
    });
  }

  /* ---------- 备份与恢复：把本地数据整个带走 ---------- */

  var BACKUP_KEYS = ['cc2010.v1', 'cc2010.consolewin'];   // 故意不含 API 密钥
  var BACKUP_TAG = 'lishi-akmon';

  function collectAllData() {
    var out = {
      app: BACKUP_TAG,
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      data: {}
    };
    for (var i = 0; i < BACKUP_KEYS.length; i++) {
      var v = null;
      try { v = localStorage.getItem(BACKUP_KEYS[i]); } catch (e) { v = null; }
      if (v !== null) out.data[BACKUP_KEYS[i]] = v;
    }
    return out;
  }

  function backupSummary(obj) {
    var raw = obj && obj.data && obj.data['cc2010.v1'];
    if (!raw) return { files: 0, lessons: 0, quiz: 0, chats: 0 };
    var st = {};
    try { st = JSON.parse(raw); } catch (e) { st = {}; }
    return {
      files: Object.keys(st.files || {}).length,
      lessons: Object.keys(st.doneLesson || {}).length,
      quiz: Object.keys((st.quiz && st.quiz.answers) || {}).length,
      chats: (st.chatSessions || []).length
    };
  }

  function exportAllData() {
    var obj = collectAllData();
    var d = new Date();
    var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    var name = 'lishi-backup-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) +
      '-' + pad(d.getHours()) + pad(d.getMinutes()) + '.json';
    try {
      var blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      var sum = backupSummary(obj);
      toast('已备份：' + sum.files + ' 个文件、' + sum.quiz + ' 道题的进度、' + sum.chats + ' 段对话');
    } catch (e) {
      toast('备份失败：' + e.message);
    }
  }

  function importAllData(obj) {
    if (!obj || obj.app !== BACKUP_TAG) throw new Error('这不是砺石的备份文件');
    var d = obj.data || {};
    var keys = [];
    for (var i = 0; i < BACKUP_KEYS.length; i++) {
      if (typeof d[BACKUP_KEYS[i]] === 'string') keys.push(BACKUP_KEYS[i]);
    }
    if (!keys.length) throw new Error('备份里没有可恢复的数据');
    for (var j = 0; j < keys.length; j++) {
      localStorage.setItem(keys[j], d[keys[j]]);
    }
    return keys;
  }

  function pickImportFile() {
    var inp = $('importFile');
    if (!inp) return;
    inp.value = '';
    inp.click();
  }

  function handleImportFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var obj;
      try {
        obj = JSON.parse(String(reader.result));
      } catch (e) {
        toast('这个文件不是 JSON，或者已经损坏');
        return;
      }
      if (!obj || obj.app !== BACKUP_TAG) { toast('这不是砺石的备份文件'); return; }
      var sum = backupSummary(obj);
      var msg = '要用这份备份覆盖当前数据吗？\n\n' +
        '备份里：' + sum.files + ' 个文件、' + sum.quiz + ' 道题的进度、' + sum.chats + ' 段对话\n' +
        '（导出于 ' + (obj.exportedAt || '未知时间') + '，版本 ' + (obj.version || '?') + '）\n\n' +
        '当前的数据会被替换，而且不能撤销。';
      if (!window.confirm(msg)) return;
      try {
        importAllData(obj);
      } catch (e) {
        toast(e.message);
        return;
      }
      toast('恢复完成，正在重新载入…');
      setTimeout(function () { location.reload(); }, 600);
    };
    reader.readAsText(file);
  }

  function initBackup() {
    var inp = $('importFile');
    if (inp) {
      inp.addEventListener('change', function () {
        handleImportFile(inp.files && inp.files[0]);
      });
    }
  }

  /* ---------- 编辑器 ---------- */

  var codeEl, hlEl, gutterEl;
  var errLines = {};
  var errRanges = [];          // { line, col, len }：精确到词的位置

  // 从报错原文里把"出错的那个词"抠出来，再在这一行里找它的列号。
  // 解释器在消息里已经用引号标了出事的词，所以这里不用改解释器。
  function errorRange(err) {
    var lines = codeEl.value.split('\n');
    var lineText = lines[err.line - 1] || '';
    if (!lineText) return null;

    var m = /（卡在 "([^"]*)"）/.exec(err.cError);
    var token = m ? m[1] : null;
    var at = -1;
    if (token) {
      at = lineText.lastIndexOf(token);
      if (at >= 0) return { col: at + 1, len: token.length };
    }
    var m2 = /[“"]([^”"]{1,40})[”"]/.exec(err.cError);
    if (m2) {
      var t2 = m2[1];
      at = lineText.indexOf(t2);
      if (at < 0) at = lineText.lastIndexOf(t2);
      if (at >= 0) return { col: at + 1, len: t2.length };
    }
    return null;
  }

  function pushErrRange(err) {
    var r = errorRange(err);
    if (r) {
      errRanges.push({ line: err.line, col: r.col, len: r.len });
      return r;
    }
    return null;
  }

  function setCode(text, remember) {
    codeEl.value = text;
    if (!state.activeFile) state.activeFile = fileNameFor(currentLesson());
    state.files[state.activeFile] = text;
    if (remember !== false) saveState();
    refreshEditor();
  }

  function currentFileName() {
    return state.activeFile || fileNameFor(currentLesson());
  }

  function refreshFileLabels() {
    var fn = currentFileName();
    $('tabFileName').textContent = fn;
    $('winTitle').textContent = 'CStudy - ' + fn + ' - Microsoft Visual C++ 2010 Express';
  }

  function currentDebugLine() {
    if (!state.dbg.active) return 0;
    var t = state.dbg.trace[state.dbg.idx];
    return t ? t.line : 0;
  }

  /* ---------- 编辑器字号 ---------- */

  var CODE_FS_MIN = 10, CODE_FS_MAX = 28, CODE_FS_DEFAULT = 13;

  function codeLH() {
    return Math.round((state.codeFS || CODE_FS_DEFAULT) * 18 / 13);
  }

  function applyCodeFontVars() {
    var root = document.documentElement;
    if (root && root.style && root.style.setProperty) {
      root.style.setProperty('--code-fs', (state.codeFS || CODE_FS_DEFAULT) + 'px');
      root.style.setProperty('--code-lh', codeLH() + 'px');
      root.style.setProperty('--gutter-w', Math.round((state.codeFS || CODE_FS_DEFAULT) * 3.6) + 'px');
    }
    _charW = 0;
    var lab = $('fsLabel');
    if (lab) lab.textContent = String(state.codeFS || CODE_FS_DEFAULT);
  }

  function applyCodeFont(fs) {
    var v = Math.max(CODE_FS_MIN, Math.min(CODE_FS_MAX, Math.round(fs)));
    if (v === state.codeFS) return;
    state.codeFS = v;
    applyCodeFontVars();
    saveState();
    refreshEditor();
  }

  function refreshEditor() {
    var src = codeEl.value;
    hlEl.innerHTML = highlight(src) + '\n';
    var lines = src.split('\n').length;
    var dbgLine = currentDebugLine();
    var g = '';
    for (var i = 1; i <= Math.max(lines, 1); i++) {
      var cls = '';
      if (i === dbgLine) cls = 'ln-dbg';
      else if (state.dbg.breakpoints[i]) cls = 'ln-bp';
      else if (errLines[i]) cls = 'ln-err';
      g += (cls ? '<span class="' + cls + '">' + i + '</span>' : String(i)) + '\n';
    }
    gutterEl.innerHTML = g;
    renderGuides();
    syncScroll();
    refreshOverlays();
  }

  function positionDebugLine(line) {
    var el = $('dbgLine');
    if (!el) return;
    if (!line) { el.style.display = 'none'; return; }
    el.style.display = 'block';
    el.style.top = (6 + (line - 1) * codeLH() - codeEl.scrollTop) + 'px';
  }

  function syncScroll() {
    hlEl.scrollTop = codeEl.scrollTop;
    hlEl.scrollLeft = codeEl.scrollLeft;
    gutterEl.scrollTop = codeEl.scrollTop;
    refreshOverlays();
  }

  function updatePos() {
    var pos = codeEl.selectionStart;
    var before = codeEl.value.slice(0, pos);
    var line = before.split('\n').length;
    var col = pos - before.lastIndexOf('\n');
    $('stPos').textContent = 'Ln ' + line + ', Col ' + col;
    refreshOverlays();
  }

  /* ---------- 编辑器装饰层：波浪线 / 参考线 / 括号匹配 / 当前行箭头 ---------- */

  var _charW = 0;
  function charWidth() {
    if (_charW) return _charW;
    var probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;font:' + (state.codeFS || 13) +
      'px Consolas,Menlo,"Courier New",monospace;white-space:pre';
    probe.textContent = '0123456789';
    document.body.appendChild(probe);
    var w = probe.getBoundingClientRect().width / 10;
    document.body.removeChild(probe);
    _charW = w > 0 ? w : 7.8;
    return _charW;
  }

  function lineTop(line) {
    return 6 + (line - 1) * codeLH() - codeEl.scrollTop;
  }

  // 每 4 个空格一条虚线，只画到这份代码里最深的缩进
  function renderGuides() {
    var box = $('guides');
    if (!box) return;
    var lines = codeEl.value.split('\n');
    var maxIndent = 0;
    for (var i = 0; i < lines.length; i++) {
      var m = /^ +/.exec(lines[i]);
      if (m && m[0].length > maxIndent) maxIndent = m[0].length;
    }
    maxIndent = Math.min(maxIndent, 40);
    var cw = charWidth();
    var h = '';
    for (var c = 4; c <= maxIndent; c += 4) {
      h += '<div class="g" style="left:' + (10 + c * cw - 1).toFixed(1) + 'px"></div>';
    }
    box.innerHTML = h;
  }

  // 出错的行下面画红色波浪线
  function renderWavy() {
    var box = $('wavy');
    if (!box) return;
    var cw = charWidth();
    var h = '';
    var covered = {};

    for (var i = 0; i < errRanges.length; i++) {
      var r = errRanges[i];
      covered[r.line] = true;
      h += '<div class="w seg" style="top:' + (lineTop(r.line) + codeLH() - 4).toFixed(1) +
        'px;left:' + (10 + (r.col - 1) * cw).toFixed(1) +
        'px;width:' + Math.max(cw, r.len * cw).toFixed(1) + 'px"></div>';
    }
    for (var key in errLines) {
      if (!errLines[key]) continue;
      var ln = parseInt(key, 10);
      if (!ln || covered[ln]) continue;
      h += '<div class="w" style="top:' + (lineTop(ln) + codeLH() - 4).toFixed(1) + 'px"></div>';
    }
    box.innerHTML = h;
  }

  function findPartner(s, idx) {
    var ch = s.charAt(idx);
    var open = '([{';
    var close = ')]}';
    var dir, target;
    var depth = 0;
    var oi = open.indexOf(ch);
    if (oi >= 0) { dir = 1; target = close.charAt(oi); }
    else {
      var ci = close.indexOf(ch);
      if (ci < 0) return -1;
      dir = -1;
      target = open.charAt(ci);
    }
    for (var i = idx + dir; i >= 0 && i < s.length; i += dir) {
      if (s.charAt(i) === ch) depth++;
      else if (s.charAt(i) === target) {
        if (depth === 0) return i;
        depth--;
      }
    }
    return -1;
  }

  function renderBrackets() {
    var box = $('brackets');
    if (!box) return;
    var s = codeEl.value;
    var pos = codeEl.selectionStart || 0;
    var BR = '()[]{}';
    var idx = -1;
    if (pos > 0 && BR.indexOf(s.charAt(pos - 1)) >= 0) idx = pos - 1;
    else if (BR.indexOf(s.charAt(pos)) >= 0) idx = pos;
    if (idx < 0) { box.innerHTML = ''; return; }

    var partner = findPartner(s, idx);
    if (partner < 0) { box.innerHTML = ''; return; }

    var cw = charWidth();
    var h = '';
    [idx, partner].forEach(function (i) {
      var head = s.slice(0, i).split('\n');
      var line = head.length;
      var col = head[head.length - 1].length;
      h += '<div class="b" style="left:' + (10 + col * cw - 1).toFixed(1) +
        'px;top:' + lineTop(line).toFixed(1) + 'px;width:' + cw.toFixed(1) + 'px"></div>';
    });
    box.innerHTML = h;
  }

  function positionArrow(line) {
    var a = $('dbgArrow');
    if (!a) return;
    if (!line) { a.style.display = 'none'; return; }
    a.style.display = 'block';
    a.style.top = (6 + (line - 1) * codeLH() - codeEl.scrollTop) + 'px';
  }

  function refreshOverlaysNow() {
    var line = currentDebugLine();
    positionDebugLine(line);
    positionArrow(line);
    renderWavy();
    renderBrackets();
    renderMarks();
  }

  // 滚动时一帧会触发好几次，合并成一次；没有 rAF 的环境（node 测试）直接同步跑
  var _overlayRaf = 0;
  function refreshOverlays() {
    var raf = window.requestAnimationFrame;
    if (!raf) { refreshOverlaysNow(); return; }
    if (_overlayRaf) return;
    _overlayRaf = raf(function () { _overlayRaf = 0; refreshOverlaysNow(); });
  }

  /* ---------- 编辑器右键菜单 ---------- */

  function doCtxAction(act) {
    try {
      if (act === 'cut') { codeEl.focus(); document.execCommand('cut'); }
      else if (act === 'copy') { codeEl.focus(); document.execCommand('copy'); }
      else if (act === 'paste') {
        codeEl.focus();
        var ok = false;
        try { ok = document.execCommand('paste'); } catch (err) { ok = false; }
        if (!ok) toast('浏览器不让脚本粘贴，用 Ctrl+V（Mac 是 ⌘V）吧');
      }
      else if (act === 'comment') { toggleComment(); }
      else if (act === 'selectall') { codeEl.focus(); codeEl.select(); }
      else if (act === 'mark') { markSelection(); }
      else if (act === 'unmark') { clearMarks(); toast('荧光笔擦掉了'); }
      else if (act === 'gotoline') {
        askText('跳到第几行（1 - ' + codeEl.value.split('\n').length + '）', '1', function (v) {
          var n = parseInt(v, 10);
          if (n > 0) jumpTo(n);
        });
      }
    } catch (e) {
      toast('浏览器不允许这个操作');
    }
    setTimeout(function () { codeEl.focus(); }, 10);
  }

  function initContextMenu() {
    var menu = $('ctxMenu');
    if (!menu) return;

    codeEl.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      menu.classList.add('show');
      var vw = window.innerWidth || 1440;
      var vh = window.innerHeight || 900;
      menu.style.left = Math.min(e.clientX, vw - 190) + 'px';
      menu.style.top = Math.min(e.clientY, vh - 190) + 'px';
    });

    document.addEventListener('click', function (e) {
      if (menu.contains && menu.contains(e.target)) return;
      menu.classList.remove('show');
    });

    menu.addEventListener('click', function (e) {
      var it = e.target.closest ? e.target.closest('[data-ctx]') : null;
      if (!it) return;
      var act = it.getAttribute('data-ctx');
      menu.classList.remove('show');
      doCtxAction(act);
    });
  }

  /* ---------- 输出面板 ---------- */

  function outLine(html) {
    var p = $('paneOut');
    p.innerHTML += (p.innerHTML ? '\n' : '') + html;
    p.scrollTop = p.scrollHeight;
  }

  function clearOut() { $('paneOut').innerHTML = ''; }

  function setStatus(msg) { $('stMsg').textContent = msg; }

  function showTab(btab) {
    state.btab = btab;
    var tabs = document.querySelectorAll('.btab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle('active', tabs[i].getAttribute('data-btab') === btab);
    }
    if (btab === 'dbg') $('bottomPane').classList.add('debug');
    else $('bottomPane').classList.remove('debug');
    $('paneDbg').style.display = btab === 'dbg' ? 'flex' : 'none';
    $('paneFiles').style.display = btab === 'files' ? 'block' : 'none';
    if (btab === 'files') renderFiles();
    $('paneOut').style.display = btab === 'out' ? 'block' : 'none';
    $('paneErr').style.display = btab === 'err' ? 'block' : 'none';
    $('paneAbout').style.display = btab === 'about' ? 'block' : 'none';
  }

  /* ---------- 生成 / 运行 ---------- */

  function exeName() { return currentFileName().replace(/\.c$/, '.exe'); }

  function renderErrList(items) {
    var p = $('paneErr');
    if (!items.length) { p.innerHTML = '<span class="dim">没有错误，也没有 C89 兼容性问题。</span>'; return; }
    var h = '';
    var hasErr = items.some(function (it) { return it.level === 'error'; });
    if (hasErr) {
      h += '<div style="margin-bottom:5px"><span class="askbtn" data-ask="error">看不懂这个错？点这里问老师</span></div>';
    }
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var cls = it.level === 'error' ? 'err' : 'warn';
      var head = (it.level === 'error' ? 'error' : 'warning') +
        (it.code ? ' ' + it.code : '') + ': ';
      h += '<div class="' + cls + '"><span class="link" data-jump="' + it.line + '"' +
        (it.col ? ' data-col="' + it.col + '"' : '') + '>' +
        esc(currentFileName()) + '(' + it.line + ')</span> ' +
        head + esc(it.text) +
        (it.hint ? '<div class="errhint">' + esc(it.hint) + '</div>' : '') + '</div>';
    }
    p.innerHTML = h;
  }

  function build() {
    var src = codeEl.value;
    errLines = {};
    errRanges = [];
    var r = window.MiniC.parseOnly(src);
    var items = [];
    var fnName = currentFileName();

    clearOut();
    if (currentLesson().runsInApp === false) {
      outLine('<span class="warn">提示：第 ' + currentLesson().id + ' 课的内容（结构体/文件）模拟器跑不了，请在 VC2010 里练。</span>');
    }
    outLine('1>------ 生成启动: 项目: CStudy, 配置: Debug Win32 ------');
    outLine('1>  ' + fnName);

    var t0 = Date.now();

    function fail() {
      var firstErr = items.filter(function (it) { return it.level === 'error'; })[0];
      if (firstErr) recordWeak(weakLabelForError(firstErr.text));
      state.lastError = items.filter(function (it) { return it.level === 'error'; })
        .map(function (it) { return '第 ' + it.line + ' 行: ' + it.text; }).join('\n');
      outLine('1>');
      outLine('========== 生成: 0 成功，1 失败，0 最新，0 已跳过 ==========');
      renderErrList(items);
      setStatus('生成失败');
      refreshEditor();
      showTab('err');
      return false;
    }

    // 语法错误：一次只报第一条，和 VC 的做法一致
    if (r.error) {
      errLines[r.error.line] = true;
      var rg = pushErrRange(r.error);
      outLine('1>' + fnName + '(' + r.error.line + '): <span class="err">error ' +
        (r.error.code || '') + '</span>: ' + esc(r.error.cError));
      items.push({ level: 'error', line: r.error.line, text: r.error.cError,
        code: r.error.code, hint: r.error.hint, col: rg ? rg.col : 0 });
      return fail();
    }

    // VS2010 的真实行为：一用 scanf 就报 C4996 安全警告。
    // 这个警告不让编译失败，但学校里一定会看到，所以照实还原。
    if (/\bscanf\s*\(/.test(src) && src.indexOf('_CRT_SECURE_NO_WARNINGS') < 0) {
      var sl = 1;
      var lines = src.split('\n');
      for (var li2 = 0; li2 < lines.length; li2++) {
        if (/\bscanf\s*\(/.test(lines[li2])) { sl = li2 + 1; break; }
      }
      items.push({
        level: 'warning', line: sl, code: 'C4996',
        text: '“scanf”: 此函数或变量可能不安全。请考虑改用 scanf_s。',
        hint: 'VS2010 的 CRT 安全警告，不影响编译和运行。想消掉：在文件第一行加 #define _CRT_SECURE_NO_WARNINGS'
      });
      outLine('1>' + fnName + '(' + sl + '): <span class="warn">warning C4996</span>: “scanf”: 此函数或变量可能不安全。');
    }

    // 编译期语义错误：变量没声明（VC2010 的 C2065 就在这一步）
    if (r.nameErrors && r.nameErrors.length) {
      for (var n = 0; n < r.nameErrors.length; n++) {
        var ne = r.nameErrors[n];
        errLines[ne.line] = true;
        outLine('1>' + fnName + '(' + ne.line + '): <span class="err">error</span>: ' + esc(ne.text));
        var rgn = pushErrRange({ line: ne.line, cError: ne.text });
        items.push({ level: 'error', line: ne.line, text: ne.text, col: rgn ? rgn.col : 0 });
      }
      return fail();
    }

    // 警告：未定义函数、C89 写法问题
    var warns = (r.nameWarns || []).concat(r.lint || []);
    for (var i = 0; i < warns.length; i++) {
      var L = warns[i];
      if (L.info) continue;
      outLine('1>' + fnName + '(' + L.line + '): <span class="warn">warning</span>: ' + esc(L.text));
      items.push({ level: 'warn', line: L.line, text: L.text });
    }

    state.lastError = '';
    var ms = Math.max(1, Date.now() - t0);
    outLine('1>CStudy.vcxproj -> C:\\Users\\student\\Documents\\CStudy\\Debug\\' + exeName());
    outLine('1>');
    outLine('========== 生成: 1 成功，0 失败，0 最新，0 已跳过 ==========');
    outLine('<span class="dim">（用时 ' + ms + ' 毫秒。这是模拟器；真实 VC2010 编一个 hello 大约 1~2 秒）</span>');
    renderErrList(items);
    setStatus(items.length ? ('生成成功，' + items.length + ' 个警告') : '生成成功');
    refreshEditor();
    return true;
  }

  function c89check() {
    var src = codeEl.value;
    var r = window.MiniC.parseOnly(src);
    var items = [];
    clearOut();
    outLine('1>------ C89 兼容性检查（VC2010 只支持 C89） ------');
    if (r.error) {
      items.push({ level: 'error', line: r.error.line, text: r.error.cError });
      outLine('1><span class="err">error</span>: ' + esc(r.error.cError));
    }
    var nameErrs = r.nameErrors || [];
    for (var q = 0; q < nameErrs.length; q++) {
      items.push({ level: 'error', line: nameErrs[q].line, text: nameErrs[q].text });
      outLine('1>' + fileNameFor(currentLesson()) + '(' + nameErrs[q].line + '): <span class="err">error</span>: ' + esc(nameErrs[q].text));
    }
    var lint = r.lint || [];
    for (var i = 0; i < lint.length; i++) {
      var L = lint[i];
      items.push({ level: L.info ? 'warn' : 'warn', line: L.line, text: L.text });
      outLine('1>' + fileNameFor(currentLesson()) + '(' + L.line + '): <span class="warn">warning</span>: ' + esc(L.text));
    }
    if (!items.length) outLine('1><span class="ok">干净。这份代码在真实的 VC2010 里也应该能编过。</span>');
    renderErrList(items);
    showTab('err');
    setStatus('C89 检查完成');
  }

  function run() {
    if (!build()) {
      toast('生成失败，先改掉错误再运行');
      return;
    }
    var src = codeEl.value;
    var r = window.MiniC.run(src, { input: $('cwInput').value, files: state.vdisk });
    syncDisk(r.files);

    state.lastOutput = r.out || '';
    if (!r.ok && r.error) {
      state.lastError = '运行出错，第 ' + r.error.line + ' 行: ' + r.error.cError;
    }

    var body = $('cwBody');
    var path = 'C:\\Users\\student\\Documents\\CStudy\\Debug\\' + exeName();
    var html = '<span class="path">' + esc(path) + '</span>\n';
    if (r.out) html += '<span class="out">' + esc(r.out) + '</span>';

    if (!r.ok) {
      var e = r.error;
      errLines[e.line] = true;
      pushErrRange(e);
      html += '<span style="color:#ff8a80">\n--- 程序在这里停住了 ---\n第 ' + e.line + ' 行：' + esc(e.cError) + '</span>';
      setStatus('运行出错');
      var rgr = pushErrRange(e);
      renderErrList([{ level: 'error', line: e.line, text: e.cError, code: e.code,
        hint: e.hint, col: rgr ? rgr.col : 0 }]);
      refreshEditor();
    } else {
      html += '<span class="pause">请按任意键继续. . .</span>';
      state.doneLesson[state.lessonId] = true;
      saveState();
      setStatus('运行结束（退出码 ' + r.exitCode + '）');
      renderErrList([]);
    }
    body.innerHTML = html;
    body.scrollTop = body.scrollHeight;
    showConsole();
  }

  /* ---------- 教学面板 ---------- */

  /* ---------- 期末冲刺 ---------- */

  function examData() { return root.EXAM || { INFO: {}, TASKS: [] }; }

  function examNorm(s) {
    return String(s || '').replace(/\r/g, '').split('\n')
      .map(function (x) { return x.replace(/\s+$/, ''); })
      .join('\n').replace(/\n+$/, '');
  }

  function examProgText() {
    var T = examData().TASKS;
    var n = 0;
    for (var i = 0; i < T.length; i++) if (state.examDone[T[i].id]) n++;
    return n + ' / ' + T.length;
  }

  function examBlankCode(t) {
    return esc(t.code).replace(/___(\d)___/g, '<span class="ex-blank">＿' + '$1' + '＿</span>');
  }

  function examHTML() {
    var E = examData(), I = E.INFO, T = E.TASKS;
    var h = '<div class="exam">';
    h += '<div class="exam-hd"><b>' + esc(I.title || '期末冲刺') + '</b>' +
      '<span class="exam-sub">' + esc(I.subtitle || '') + '</span>' +
      '<span class="exam-prog">已通过 ' + examProgText() + '</span></div>';
    h += '<div class="mock-launch"><button type="button" data-mock-open>模拟考试</button>' +
      '<span>40 道选择题 + 3 道程序题<br>随机卷、固定卷或继续上次模拟</span></div>';

    h += '<table class="exam-score"><tr><th>题型</th><th>分值</th><th>怎么答</th></tr>';
    for (var i = 0; i < (I.scores || []).length; i++) {
      var r = I.scores[i];
      h += '<tr><td>' + esc(r[0]) + '</td><td class="n">' + r[1] + '</td><td>' + esc(r[2]) + '</td></tr>';
    }
    h += '</table>';

    h += '<div class="exam-focus">' + esc(I.focus || '') + '</div>';
    h += '<ul class="exam-rules">';
    for (var j = 0; j < (I.rules || []).length; j++) h += '<li>' + esc(I.rules[j]) + '</li>';
    h += '</ul>';

    h += '<div class="exam-acts"><span class="askbtn" data-examdoc="1">看老师原文档</span>' +
      '<span class="askbtn" data-examimport="1">导入 docx</span>' +
      '<span class="exam-tip">下面按算法类型练，代码会真的跑一遍判分</span></div>';

    for (var k = 0; k < T.length; k++) {
      var t = T[k], done = !!state.examDone[t.id];
      h += '<div class="ex-card' + (done ? ' done' : '') + '" id="ex-' + t.id + '">';
      h += '<div class="ex-hd"><b>' + (k + 1) + '. ' + esc(t.cat) + ' · ' + esc(t.title) + '</b>' +
        (done ? '<span class="ex-ok">✓ 通过</span>' : '') + '</div>';
      h += '<div class="ex-prompt">' + esc(t.prompt) + '</div>';
      h += '<pre class="ex-code">' + examBlankCode(t) + '</pre>';
      h += '<div class="ex-blanks">';
      for (var b = 0; b < t.answers.length; b++) {
        h += '<label class="ex-bl"><span>空 ' + (b + 1) + '</span>' +
          '<input class="ex-in" data-exin="' + t.id + ':' + b + '" spellcheck="false" placeholder="填这里"></label>';
      }
      h += '</div>';
      h += '<div class="ex-acts">' +
        '<span class="askbtn" data-excheck="' + t.id + '">判分</span>' +
        '<span class="askbtn" data-exans="' + t.id + '">看答案</span>' +
        '<span class="askbtn" data-exhint="' + t.id + '">提示</span>' +
        '</div>';
      h += '<div class="ex-result" id="exres-' + t.id + '"></div>';
      h += '</div>';
    }
    h += '</div>';
    return h;
  }

  function examTask(id) {
    var T = examData().TASKS;
    for (var i = 0; i < T.length; i++) if (T[i].id === id) return T[i];
    return null;
  }

  function examInputs(id) {
    var out = [];
    var list = document.querySelectorAll('[data-exin^="' + id + ':"]');
    for (var i = 0; i < list.length; i++) out.push(list[i]);
    return out;
  }

  function examFill(id, values) {
    var ins = examInputs(id);
    for (var i = 0; i < ins.length && i < values.length; i++) ins[i].value = values[i];
  }

  function checkExam(id, values) {
    var t = examTask(id);
    if (!t) return;
    var box = $('exres-' + id);
    var ins = examInputs(id);
    if (!values) {
      values = [];
      for (var q = 0; q < ins.length; q++) values.push(ins[q].value);
    }
    var code = t.code;
    for (var i = 0; i < t.answers.length; i++) {
      var v = values[i];
      if (!String(v).trim()) {
        box.className = 'ex-result bad';
        box.textContent = '第 ' + (i + 1) + ' 个空还没填。';
        return;
      }
      code = code.replace('___' + (i + 1) + '___', v);
    }

    var r;
    try { r = MiniC.run(code, { input: t.stdin || '' }); }
    catch (e) { box.className = 'ex-result bad'; box.textContent = '模拟器出错：' + e.message; return; }

    if (!r.ok) {
      box.className = 'ex-result bad';
      box.innerHTML = '<b>没跑起来</b>：第 ' + r.error.line + ' 行 ' + esc(r.error.cError);
      return;
    }
    var got = examNorm(r.out), want = examNorm(t.expect);
    if (got === want) {
      state.examDone[id] = true;
      saveState();
      box.className = 'ex-result ok';
      box.innerHTML = '<b>✓ 通过</b>　输出和标准答案一致。';
      var card = $('ex-' + id);
      if (card) {
        card.className = 'ex-card done';
        var hd = card.querySelector ? card.querySelector('.ex-hd') : null;
        if (hd && !card.querySelector('.ex-ok')) {
          var sp = document.createElement('span');
          sp.className = 'ex-ok';
          sp.textContent = '✓ 通过';
          hd.appendChild(sp);
        }
      }
      var pg = document.querySelector('.exam-prog');
      if (pg) pg.textContent = '已通过 ' + examProgText();
    } else {
      box.className = 'ex-result bad';
      box.innerHTML = '<b>还不对</b><br>期望输出：<pre>' + esc(t.expect) + '</pre>实际输出：<pre>' +
        esc(r.out || '（没有输出）') + '</pre>';
    }
  }

  var EXAM_DOC_KEY = 'cc2010.examdoc';

  // Keep the iframe alive on return so its editor and clock survive a trip to the course.
  function initMockExam() {
    var dialog = $('mockDialog'), frame = $('mockFrame');
    if (!dialog || !frame || !dialog.showModal) return;
    $('mockBack').addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('close', function () {
      if (frame.contentWindow) frame.contentWindow.postMessage({ type: 'akmon:hide-mock' }, '*');
    });
    root.addEventListener('message', function (event) {
      if (!dialog.open || event.source !== frame.contentWindow) return;
      // file:// browsers may serialize the local origin as "null".
      var localFile = root.location.protocol === 'file:' && event.origin === 'null';
      if (!localFile && event.origin !== root.location.origin) return;
      var data = event.data;
      if (!data || data.type !== 'akmon:review-wrong' || !Array.isArray(data.answers)) return;
      var added = 0;
      data.answers.slice(0, 40).forEach(function (item) {
        if (!item || !Number.isInteger(item.choice)) return;
        var q = root.QUIZ.concat(root.EXAM_ITEMS || []).find(function (x) { return x.id === item.id; });
        if (!q || state.quiz.answers[q.id] !== undefined) return;
        var dont = !!item.dont;
        // choice = -1 表示"标记了不会"：记成错题，但不假装选过哪个选项
        if (!dont) {
          if (item.choice < 0 || item.choice >= q.options.length || q.answer === item.choice) return;
        } else if (item.choice >= q.options.length) {
          return;
        }
        state.quiz.answers[q.id] = item.choice;
        added++;
      });
      dialog.close();
      state.quizView = 'bank';
      state.quiz.filter = 'wrong';
      saveState();
      setTTab('quiz');
      toast('已加入 ' + added + ' 道错题，保留了已有的自测答案');
    });
  }

  function openMockExam() {
    var dialog = $('mockDialog'), frame = $('mockFrame');
    if (!dialog || !dialog.showModal) {
      root.open('mock/index.html', '_blank', 'noopener');
      return;
    }
    if (!frame.hasAttribute('src')) frame.src = 'mock/index.html';
    dialog.showModal();
    frame.focus();
  }

  function loadSavedExamDoc() {
    if (root.EXAM_DOC) return;
    try {
      var raw = localStorage.getItem(EXAM_DOC_KEY);
      if (raw) root.EXAM_DOC = JSON.parse(raw);
    } catch (e) { /* 坏了就算了 */ }
  }

  function importExamDoc(file) {
    if (!file) return;
    if (!/\.docx$/i.test(file.name)) { toast('要 .docx 文件（Word 文档）'); return; }
    if (typeof root.DocxImport === 'undefined') { toast('docx 解析模块没加载'); return; }
    toast('正在读文档…');
    file.arrayBuffer().then(function (ab) {
      return root.DocxImport.toDoc(ab, file.name);
    }).then(function (doc) {
      root.EXAM_DOC = { title: doc.title, source: doc.source, html: doc.html };
      try { localStorage.setItem(EXAM_DOC_KEY, JSON.stringify(root.EXAM_DOC)); } catch (e) { /* 存不下也能看 */ }
      openExamDoc();
      toast('导入好了，以后点「看老师原文档」就能看');
    }).catch(function (e) {
      toast('读不了这个文件：' + (e && e.message ? e.message : e));
    });
  }

  function openExamDoc() {
    var d = root.EXAM_DOC;
    var box = $('docModal');
    var body = $('docBody');
    if (!box || !body) return;
    if (!d) {
      body.innerHTML = '<div class="doc-missing">还没有原文档。\n\n' +
        '点「导入 docx」，选老师发的那份文件——它只在你自己的浏览器里解析和保存，' +
        '不会上传、也不会进仓库。\n\n导入过一次，以后点「看老师原文档」直接就能看。' +
        '</div>';
    } else {
      body.innerHTML = '<div class="doc-src">' + esc(d.source || '') + '</div>' + d.html;
    }
    box.classList.add('show');
  }

  function renderTeach() {
    var lesson = currentLesson();
    var body = $('teachBody');
    if (state.ttab === 'teacher' || state.ttab === 'bank' || state.ttab === 'sandbox') return;
    if (state.ttab === 'lesson') body.innerHTML = state.lessonMap ? mapHTML() : lessonHTML(lesson, state);
    else if (state.ttab === 'ex') body.innerHTML = exHTML(lesson, state);
    else if (state.ttab === 'exam') body.innerHTML = examHTML();
    else body.innerHTML = quizHTML();

    var sel = $('lessonSel');
    if (sel) {
      sel.addEventListener('change', function () {
        var id = parseInt(sel.value, 10);
        loadLesson(id);
      });
    }
  }

  function setTTab(ttab) {
    state.ttab = ttab;
    var tabs = document.querySelectorAll('.ttab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle('active', tabs[i].getAttribute('data-ttab') === ttab);
    }
    var isChat = ttab === 'teacher';
    var isBank = ttab === 'bank';
    $('teachBody').style.display = (isChat || isBank) ? 'none' : 'block';
    $('chatPane').style.display = isChat ? 'flex' : 'none';
    $('bankPane').style.display = isBank ? 'flex' : 'none';
    if (ttab === 'sandbox') { renderSandbox(); return; }
    if (isBank) {
      initBank();
      renderBank();
      return;
    }
    if (isChat) {
      initChat();
      var t = $('chatText');
      if (t && t.focus) t.focus();
    } else {
      renderTeach();
    }
  }

  function loadLesson(id) {
    state.lessonId = id;
    errLines = {};
    errRanges = [];
    state.dbg = { active: false, trace: [], idx: 0, breakpoints: {}, result: null };
    var lesson = currentLesson();
    var name = fileNameFor(lesson);
    if (state.files[name] === undefined) state.files[name] = lesson.starter;
    state.activeFile = name;
    refreshFileLabels();
    renderTree();

    var saved = state.files[name];
    setCode(typeof saved === 'string' ? saved : lesson.starter, false);
    saveState();
    renderTeach();
    clearOut();
    outLine('已载入第 ' + lesson.id + ' 课：' + esc(lesson.title) + '。按 Ctrl+F5 运行。');
    showTab('out');
    setStatus('就绪');
  }

  /* ---------- 菜单 ---------- */

  var openMenu = null;

  function closeMenus() {
    if (openMenu) {
      $('dd-' + openMenu).classList.remove('show');
      var items = document.querySelectorAll('.menu-item');
      for (var i = 0; i < items.length; i++) items[i].classList.remove('open');
      openMenu = null;
    }
  }

  function initMenus() {
    var items = document.querySelectorAll('.menu-item');
    for (var i = 0; i < items.length; i++) {
      items[i].addEventListener('click', function (e) {
        e.stopPropagation();
        var name = this.getAttribute('data-menu');
        if (openMenu === name) { closeMenus(); return; }
        closeMenus();
        openMenu = name;
        this.classList.add('open');
        var dd = $('dd-' + name);
        dd.classList.add('show');
        var r = this.getBoundingClientRect();
        dd.style.left = Math.min(r.left, window.innerWidth - 210) + 'px';
      });
    }

    document.addEventListener('click', function (e) {
      var inside = e.target.closest && e.target.closest('.dropdown');
      if (!inside) closeMenus();
    });

    document.addEventListener('click', function (e) {
      var el = e.target.closest && e.target.closest('[data-act]');
      if (!el) return;
      var act = el.getAttribute('data-act');
      closeMenus();
      doAction(act);
    });
  }

  function doAction(act) {
    switch (act) {
      case 'new':
        setCode('#include <stdio.h>\n\nint main(void)\n{\n    \n    return 0;\n}\n');
        setTimeout(function () { codeEl.focus(); }, 10);
        toast('新建了一个空程序');
        break;
      case 'loadStarter':
        setCode(currentLesson().starter);
        toast('已恢复第 ' + currentLesson().id + ' 课的初始代码');
        break;
      case 'saveC':
        saveFile();
        break;
      case 'undo': document.execCommand && document.execCommand('undo'); break;
      case 'redo': document.execCommand && document.execCommand('redo'); break;
      case 'selectAll': codeEl.focus(); codeEl.select(); break;
      case 'comment': toggleComment(); break;
      case 'toggleSol':
        var sp = $('solPane');
        sp.style.display = sp.style.display === 'none' ? 'flex' : 'none';
        $('ckSol').textContent = sp.style.display === 'none' ? '' : '✓';
        break;
      case 'toggleTeach':
        var tp = $('teachPane');
        tp.classList.toggle('collapsed');
        $('ckTeach').textContent = tp.classList.contains('collapsed') ? '' : '✓';
        break;
      case 'toggleOut':
        var bp = $('bottomPane');
        var show = bp.style.display === 'none';
        bp.style.display = show ? 'flex' : 'none';
        $('ckOut').textContent = show ? '✓' : '';
        break;
      case 'fullscreen':
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
        break;
      case 'build': build(); break;
      case 'check': c89check(); break;
      case 'clean':
        clearOut(); outLine('已清理 C:\\Users\\student\\Documents\\CStudy\\Debug\\');
        break;
      case 'run': run(); break;
      case 'runDebug': startDebug(); break;
      case 'closeConsole': $('consoleWin').classList.remove('show'); break;
      case 'closeWin': toast('这是网页，关掉标签页就行 🙂'); break;
      case 'exportAll': exportAllData(); break;
      case 'importAll': pickImportFile(); break;
      case 'aboutSim': showTab('about'); break;
      case 'shortcuts':
        showTab('about');
        toast('⌘+Enter 运行（或 Ctrl+F5）· ⌘+Shift+Enter 生成 · ⌘S 导出');
        break;
      default: break;
    }
  }

  function saveFile() {
    var code = '\ufeff' + codeEl.value;
    var name = currentFileName();
    try {
      var blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      toast('已导出 ' + name + '（UTF-8 带 BOM，VC2010 直接打开不会乱码）');
    } catch (e) {
      toast('导出失败：' + e.message);
    }
  }

  function toggleComment() {
    var s = codeEl.selectionStart, e = codeEl.selectionEnd;
    var v = codeEl.value;
    var startLine = v.lastIndexOf('\n', s - 1) + 1;
    var endLine = v.indexOf('\n', e);
    if (endLine < 0) endLine = v.length;
    var block = v.slice(startLine, endLine);
    var lines = block.split('\n');
    var allCommented = lines.every(function (l) { return /^\s*\/\//.test(l) || !l.trim(); });
    var out = lines.map(function (l) {
      if (!l.trim()) return l;
      if (allCommented) return l.replace(/^(\s*)\/\/\s?/, '$1');
      return l.replace(/^(\s*)/, '$1// ');
    }).join('\n');
    codeEl.value = v.slice(0, startLine) + out + v.slice(endLine);
    codeEl.selectionStart = startLine;
    codeEl.selectionEnd = startLine + out.length;
    setCode(codeEl.value);
  }

  /* ---------- 调试器 ---------- */

  function scrollToLine(line) {
    var lh = codeLH();
    var want = (line - 1) * lh - 3 * lh;
    codeEl.scrollTop = Math.max(0, want);
    syncScroll();
  }

  function startDebug(fromAction) {
    if (state.dbg.active) { dbgAction('continue'); return; }

    var src = codeEl.value;
    errLines = {};
    errRanges = [];
    var chk = window.MiniC.parseOnly(src);
    if (!chk.ok) {
      var msg = chk.error ? ('第 ' + chk.error.line + ' 行: ' + chk.error.cError)
        : (chk.nameErrors && chk.nameErrors[0] ? ('第 ' + chk.nameErrors[0].line + ' 行: ' + chk.nameErrors[0].text) : '代码有问题');
      toast('先修好错误再调试');
      showTab('err');
      outLine('<span class="err">' + esc(msg) + '</span>');
      return;
    }

    var r;
    try {
      r = window.MiniC.debug(src, { input: $('cwInput').value, files: state.vdisk });
    } catch (e) {
      toast('调试器出错了：' + e.message);
      return;
    }

    if (!r.trace || !r.trace.length) {
      toast('这段代码没有可单步执行的语句');
      return;
    }

    state.dbg.active = true;
    state.dbg.trace = r.trace;
    state.dbg.result = r;
    state.dbg.idx = 0;

    $('bottomPane').classList.add('debug');
    showTab('dbg');

    if (!r.ok && r.error) {
      $('dbgPos').innerHTML = '程序在第 ' + r.error.line + ' 行出错：' + esc(r.error.cError);
    }

    // 有断点就直接停在第一个断点，否则停第一行
    var first = nextBreakpoint(r.trace, -1, state.dbg.breakpoints);
    gotoStep(first >= 0 ? first : 0);
    if (fromAction !== 'silent') setStatus('调试中');
  }

  function gotoStep(i) {
    if (i < 0 || i >= state.dbg.trace.length) { endDebug('已跑到最后一步'); return; }
    state.dbg.idx = i;
    renderDebug();
    refreshEditor();
    var t = state.dbg.trace[i];
    scrollToLine(t.line);
  }

  function prevLocalsMap(trace, idx) {
    var map = {};
    if (idx <= 0) return map;
    var prev = trace[idx - 1].locals;
    for (var i = 0; i < prev.length; i++) map[prev[i].name + '@' + prev[i].scope] = prev[i].value;
    return map;
  }

  function renderDebug() {
    var t = state.dbg.trace[state.dbg.idx];
    if (!t) return;

    $('dbgPos').textContent = '第 ' + (state.dbg.idx + 1) + ' / ' + state.dbg.trace.length +
      ' 步 · 第 ' + t.line + ' 行 · ' + t.fn + '()';

    var prev = prevLocalsMap(state.dbg.trace, state.dbg.idx);
    var vh = '';
    if (!t.locals.length) {
      vh = '<span class="dim">（还没有变量，或者都已经出了作用域）</span>';
    } else {
      for (var i = 0; i < t.locals.length; i++) {
        var L = t.locals[i];
        var changed = prev[L.name + '@' + L.scope] !== undefined &&
          prev[L.name + '@' + L.scope] !== L.value;
        vh += '<div class="dbg-row' + (changed ? ' changed' : '') + '">' +
          '<span class="nm">' + esc(L.name) + '</span> ' +
          '<span class="ty">' + esc(L.type) + '</span> = ' +
          '<span class="vl">' + esc(L.value) + '</span>' +
          '<span class="sc">' + esc(L.scope) + '</span></div>';
      }
    }
    $('dbgVars').innerHTML = vh;

    var sh = '';
    for (var k = t.stack.length - 1; k >= 0; k--) {
      sh += '<div class="dbg-stack-row' + (k === t.stack.length - 1 ? ' cur' : '') + '">' +
        esc(t.stack[k].name) + '()  <span class="ty">第 ' + t.stack[k].line + ' 行</span></div>';
    }
    sh += '<div class="dbg-stack-row' + (t.stack.length ? '' : ' cur') + '">' + esc(t.fn) +
      '()  <span class="ty">第 ' + t.line + ' 行</span></div>';
    $('dbgStack').innerHTML = sh;
  }

  function dbgAction(kind) {
    if (!state.dbg.active) {
      if (kind === 'over' || kind === 'into') startDebug('silent');
      else toast('先按 F10 或点「开始调试」');
      return;
    }
    var tr = state.dbg.trace;
    var idx = state.dbg.idx;

    if (kind === 'stop') { endDebug('已停止调试'); return; }

    if (kind === 'continue') {
      var hit = nextBreakpoint(tr, idx, state.dbg.breakpoints);
      if (hit >= 0) { gotoStep(hit); return; }
      endDebug(finishedMessage());
      return;
    }

    var next = stepIndex(tr, idx, kind);
    if (next < 0) { endDebug(finishedMessage()); return; }
    gotoStep(next);
  }

  function finishedMessage() {
    var r = state.dbg.result;
    var tail = (r && r.out) ? '输出在"输出"标签里' : '没有输出';
    if (r && !r.ok && r.error) {
      return '程序在第 ' + r.error.line + ' 行出错：' + r.error.cError;
    }
    return '调试结束（' + tail + '）';
  }

  function endDebug(reason) {
    state.dbg.active = false;
    refreshEditor();
    $('dbgPos').textContent = reason;
    setStatus('调试结束');
    var r = state.dbg.result;
    if (r) {
      clearOut();
      outLine('1>------ 调试运行结束 ------');
      if (r.out) outLine('<span class="out">' + esc(r.out) + '</span>');
      if (!r.ok && r.error) {
        outLine('<span class="err">第 ' + r.error.line + ' 行: ' + esc(r.error.cError) + '</span>');
      }
    }
  }

  /* ---------- 题库（洛谷索引） ---------- */

  var DIFF_NAME = { 1: '入门', 2: '普及−', 3: '普及/提高−', 4: '普及+', 5: '提高+', 6: '省选', 7: 'NOI' };

  function bankData() { return root.PROBLEMS || { chapters: [], notes: [], advanced: [] }; }

  function bankTemplate(pid, name) {
    return '/* 洛谷 ' + pid + '  ' + name + '\n' +
      ' * 题面：https://www.luogu.com.cn/problem/' + pid + '\n' +
      ' * 做法：把洛谷的「输入样例」粘到下方控制台的 stdin 框里，\n' +
      ' *       按 Ctrl+F5 跑，再和「输出样例」对照。\n' +
      ' */\n' +
      '#include <stdio.h>\n\n' +
      'int main(void)\n{\n    \n    return 0;\n}\n';
  }

  function bankLimit(id) {
    var v = state.bank.limit && state.bank.limit[id];
    return v || 150;
  }

  function bankMatch(p, q) {
    if (!q) return true;
    q = q.toLowerCase();
    return p.pid.toLowerCase().indexOf(q) >= 0 || (p.name || '').toLowerCase().indexOf(q) >= 0;
  }

  function bankVisible(p, ch) {
    var b = state.bank;
    if (p.d > b.maxDiff && b.maxDiff > 0) return false;
    if (b.hideDone && b.done[p.pid]) return false;
    return bankMatch(p, b.q);
  }

  function bankRowHTML(p, showHint) {
    var done = !!state.bank.done[p.pid];
    var h = '<div class="bk-row' + (done ? ' done' : '') + '" data-pid="' + p.pid + '">' +
      '<div class="ck" data-done="' + p.pid + '">' + (done ? '✓' : '') + '</div>' +
      '<span class="pid" data-open="' + p.pid + '">' + p.pid + '</span>' +
      '<span class="nm" data-open="' + p.pid + '">' +
      (p.star ? '<span class="star">★</span> ' : '') + esc(p.name) + '</span>' +
      '<span class="d d' + p.d + '" title="' + esc(DIFF_NAME[p.d] || '') + '">' + esc(DIFF_NAME[p.d] || ('D' + p.d)) + '</span>' +
      '<span class="rate">' + (p.rate ? p.rate + '%' : '-') + '</span>' +
      '<span class="wbtn" data-write="' + p.pid + '">写</span>' +
      '</div>';
    if (showHint && p.hint) {
      h += '<div class="bk-hint">' + esc(p.hint) + '</div>';
    }
    return h;
  }

  function bankTrainingLink(ids) {
    if (!ids || !ids.length) return '';
    var links = [];
    for (var i = 0; i < ids.length; i++) {
      links.push('<a href="https://www.luogu.com.cn/training/' + ids[i] + '" target="_blank" rel="noopener">题单 ' + ids[i] + '</a>');
    }
    return '　来源：' + links.join(' · ');
  }

  function renderBank() {
    var box = $('bankList');
    if (!box) return;
    var d = bankData();
    var b = state.bank;
    var total = 0;
    var doneN = 0;
    var shown = 0;
    (function () {
      var i, j, c2, a2, g2;
      for (i = 0; i < d.chapters.length; i++) {
        c2 = d.chapters[i];
        for (j = 0; j < c2.problems.length; j++) { total++; if (b.done[c2.problems[j].pid]) doneN++; }
      }
      for (i = 0; i < (d.advanced || []).length; i++) {
        a2 = d.advanced[i];
        for (j = 0; j < a2.problems.length; j++) { total++; if (b.done[a2.problems[j].pid]) doneN++; }
      }
      var K = d.knowledge || { groups: [] };
      for (i = 0; i < K.groups.length; i++) {
        g2 = K.groups[i];
        for (j = 0; j < g2.problems.length; j++) { total++; if (b.done[g2.problems[j].pid]) doneN++; }
      }
    })();

    var parts = [];

    function chapterBlock(ch) {
      var rows = '';
      var cnt = 0;
      var limit = bankLimit(ch.id);
      var cut = false;
      for (var i = 0; i < ch.problems.length; i++) {
        var p = ch.problems[i];
        if (!bankVisible(p, ch)) continue;
        cnt++;
        if (cnt > limit) { cut = true; continue; }
        shown++;
        if (ch.curCount && i === ch.curCount && cnt > 1) {
          rows += '<div class="bk-div">以下 ' + (ch.problems.length - ch.curCount) +
            ' 题来自洛谷标签「' + esc(ch.moreTag || '') + '」，没有预写提示，自己读题</div>';
        }
        rows += bankRowHTML(p, b.open[ch.id]);
      }
      if (!cnt) return '';
      var open = b.open[ch.id] === undefined ? true : !!b.open[ch.id];
      var doneHere = 0;
      for (var k = 0; k < ch.problems.length; k++) if (b.done[ch.problems[k].pid]) doneHere++;
      var h = '<div class="bk-chap">' +
        '<div class="bk-head" data-fold="' + ch.id + '">' +
        '<span class="tw">' + (open ? '▾' : '▸') + '</span>' +
        '<span class="t">' + esc(ch.title) + '</span>' +
        '<span class="n">' + doneHere + '/' + ch.problems.length + ' 题</span></div>';
      if (open) {
        h += '<div class="bk-intro">' + esc(ch.intro) + bankTrainingLink(ch.listIds) + '</div>';
        h += rows;
        if (cut) {
          h += '<div class="bk-div"><span class="wbtn" data-more="' + ch.id + '">再显示 150 题（还剩 ' +
            (cnt - limit) + '）</span></div>';
        }
      }
      return h + '</div>';
    }

    function noteBlock(n) {
      return '<div class="bk-note"><div class="t">' + esc(n.title) + '</div>' + esc(n.text) + '</div>';
    }

    var order = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch6s', 'ch7', 'ch8', 'ch9', 'ch10'];
    var chMap = {};
    for (var i = 0; i < d.chapters.length; i++) chMap[d.chapters[i].id] = d.chapters[i];
    var noteMap = {};
    for (var j = 0; j < d.notes.length; j++) noteMap[d.notes[j].id] = d.notes[j];

    for (var o = 0; o < order.length; o++) {
      var id = order[o];
      if (chMap[id]) parts.push(chapterBlock(chMap[id]));
      else if (noteMap[id]) parts.push(noteBlock(noteMap[id]));
    }

    // 知识点（按标签）
    var kn = d.knowledge || { groups: [], total: 0 };
    var knOpen = b.open['kn'] === undefined ? false : !!b.open['kn'];
    var knH = '<div class="bk-chap"><div class="bk-head" data-fold="kn">' +
      '<span class="tw">' + (knOpen ? '▾' : '▸') + '</span>' +
      '<span class="t">按知识点（' + kn.total + ' 题）</span>' +
      '<span class="n">算法标签分组</span></div>';
    if (knOpen) {
      for (var kg = 0; kg < kn.groups.length; kg++) {
        var G = kn.groups[kg];
        var key = 'kn:' + G.tag;
        var go = !!b.open[key];
        var gc = 0;
        var grow = '';
        var glim = bankLimit(key);
        var gcut = false;
        for (var gi = 0; gi < G.problems.length; gi++) {
          var gp = G.problems[gi];
          if (!bankVisible(gp, G)) continue;
          gc++;
          if (gc > glim) { gcut = true; continue; }
          shown++;
          grow += bankRowHTML(gp, false);
        }
        if (!gc) continue;
        knH += '<div class="bk-row" style="background:#f8fafc;padding-left:12px" data-fold="' + key + '">' +
          '<span class="tw">' + (go ? '▾' : '▸') + '</span>' +
          '<span class="nm" style="font-weight:600">' + esc(G.tag) + '</span>' +
          '<span class="rate" style="width:auto">' + G.problems.length + ' 题</span></div>';
        if (go) {
          knH += grow;
          if (gcut) {
            knH += '<div class="bk-div"><span class="wbtn" data-more="' + key + '">再显示 150 题（还剩 ' +
              (gc - glim) + '）</span></div>';
          }
        }
      }
    }
    parts.push(knH + '</div>');

    // 进阶
    var advOpen = b.open['adv'] === undefined ? false : !!b.open['adv'];
    var advCount = 0;
    for (var a = 0; a < d.advanced.length; a++) {
      advCount += d.advanced[a].problems.length;
    }
    var advH = '<div class="bk-chap"><div class="bk-head" data-fold="adv">' +
      '<span class="tw">' + (advOpen ? '▾' : '▸') + '</span>' +
      '<span class="t">进阶：超出教材范围（%d 题）'.replace('%d', advCount) + '</span>' +
      '<span class="n">学完再看</span></div>';
    if (advOpen) {
      for (var x = 0; x < d.advanced.length; x++) {
        var g = d.advanced[x];
        var sub = '';
        var n2 = 0;
        for (var y = 0; y < g.problems.length; y++) {
          var pp = g.problems[y];
          if (!bankVisible(pp, g)) continue;
          n2++;
          shown++;
          sub += bankRowHTML(pp, false);
        }
        if (n2) {
          advH += '<div class="bk-intro" style="padding-left:24px"><b>' + esc(g.name) + '</b>（' + g.problems.length +
            ' 题）—— ' + esc(g.note) + bankTrainingLink(g.listIds) + '</div>' + sub;
        }
      }
    }
    parts.push(advH + '</div>');

    var meta = d.meta || {};
    var head = '<div class="bank-sum">共 <b>' + total + '</b> 题 · 已做 <b>' + doneN +
      '</b> · 当前显示 <b>' + shown + '</b>' +
      '<div style="margin-top:3px;color:#999">数据来自 ' + esc(meta.source || '洛谷') +
      '（' + esc(meta.fetched || '') + '）。点题号去洛谷看题面、提交。</div></div>';

    box.innerHTML = head + parts.join('');
  }

  function toggleBankDone(pid) {
    state.bank.done[pid] = !state.bank.done[pid];
    if (!state.bank.done[pid]) delete state.bank.done[pid];
    saveState();
    renderBank();
  }

  function initBank() {
    var q = $('bankQ');
    if (q && !q._bound) {
      q._bound = true;
      q.addEventListener('input', function () {
        state.bank.q = this.value.trim();
        renderBank();
      });
    }
    var df = $('bankDiff');
    if (df && !df._bound) {
      df._bound = true;
      df.addEventListener('change', function () {
        state.bank.maxDiff = parseInt(this.value, 10) || 0;
        renderBank();
      });
    }
    var hd = $('bankHideDone');
    if (hd && !hd._bound) {
      hd._bound = true;
      hd.checked = state.bank.hideDone;
      hd.addEventListener('change', function () {
        state.bank.hideDone = this.checked;
        saveState();
        renderBank();
      });
    }
  }

  function openInLuogu(pid) {
    var url = 'https://www.luogu.com.cn/problem/' + pid;
    try {
      window.open(url, '_blank');
      toast('已在新标签打开 ' + pid);
    } catch (e) {
      toast('打开失败，手动访问 ' + url);
    }
  }

  /* ---------- 控制台窗口：拖动 / 缩放 / 记住位置 ---------- */

  var CW_POS_KEY = 'cc2010.consolewin';

  function consoleGeom() {
    var r = $('consoleWin').getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }

  function applyConsoleGeom(g) {
    var win = $('consoleWin');
    win.style.transform = 'none';
    win.style.left = Math.round(g.left) + 'px';
    win.style.top = Math.round(g.top) + 'px';
    win.style.width = Math.round(g.width) + 'px';
    win.style.height = Math.round(g.height) + 'px';
  }

  function clampConsoleGeom(g) {
    var vw = window.innerWidth || 1440;
    var vh = window.innerHeight || 900;
    var w = Math.min(Math.max(g.width || 660, 320), vw - 16);
    var h = Math.min(Math.max(g.height || 380, 200), vh - 16);
    var left = Math.min(Math.max(g.left, -w + 120), vw - 120);
    var top = Math.min(Math.max(g.top, 0), vh - 40);
    return { left: left, top: top, width: w, height: h };
  }

  function loadConsoleGeom() {
    try {
      var raw = localStorage.getItem(CW_POS_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function saveConsoleGeom(g) {
    try { localStorage.setItem(CW_POS_KEY, JSON.stringify(g)); } catch (e) { /* 忽略 */ }
  }

  function showConsole() {
    var g = loadConsoleGeom();
    if (g && typeof g.left === 'number' && typeof g.width === 'number') {
      applyConsoleGeom(clampConsoleGeom(g));
    }
    $('consoleWin').classList.add('show');
  }

  function resetConsoleGeom() {
    var win = $('consoleWin');
    win.style.transform = '';
    win.style.left = '50%';
    win.style.top = '52%';
    win.style.width = '';
    win.style.height = '';
    try { localStorage.removeItem(CW_POS_KEY); } catch (e) { /* 忽略 */ }
    toast('窗口位置已复位');
  }

  function initConsoleWindow() {
    var title = $('cwTitle');
    var grip = $('cwResize');
    var win = $('consoleWin');

    function beginDrag(kind, ev) {
      if (kind === 'move' && ev.target && ev.target.closest && ev.target.closest('.cwb')) return;
      var r = win.getBoundingClientRect();
      var start = { x: ev.clientX, y: ev.clientY, left: r.left, top: r.top, w: r.width, h: r.height };
      // 第一次拖动前先把 transform 换成明确的 left/top，否则坐标会飘
      applyConsoleGeom({ left: r.left, top: r.top, width: r.width, height: r.height });

      function onMove(e2) {
        var dx = e2.clientX - start.x;
        var dy = e2.clientY - start.y;
        if (kind === 'move') {
          applyConsoleGeom(clampConsoleGeom({
            left: start.left + dx, top: start.top + dy, width: start.w, height: start.h
          }));
        } else {
          applyConsoleGeom(clampConsoleGeom({
            left: start.left, top: start.top, width: start.w + dx, height: start.h + dy
          }));
        }
      }
      function onUp() {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        saveConsoleGeom(consoleGeom());
      }
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
      if (ev.preventDefault) ev.preventDefault();
    }

    if (title) {
      title.addEventListener('pointerdown', function (e) { beginDrag('move', e); });
      title.addEventListener('dblclick', resetConsoleGeom);
    }
    if (grip) {
      grip.addEventListener('pointerdown', function (e) { beginDrag('resize', e); });
    }
  }

  /* ---------- 虚拟磁盘 ---------- */

  function syncDisk(files) {
    if (!files) return;
    var changed = false;
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      if (state.vdisk[f.name] !== f.content) {
        state.vdisk[f.name] = f.content;
        changed = true;
      }
    }
    if (changed) {
      saveState();
      renderFiles();
      if (state.btab !== 'files') toast('程序写了文件，看「文件」标签');
    }
  }

  function renderFiles() {
    var box = $('paneFiles');
    if (!box) return;
    var names = Object.keys(state.vdisk || {});
    if (!names.length) {
      box.innerHTML = '<span class="dim">模拟磁盘是空的。写个程序试试：' +
        'FILE *fp = fopen("a.txt", "w"); fprintf(fp, "hello");</span>';
      return;
    }
    var h = '<div class="dim" style="margin-bottom:6px">模拟磁盘（' + names.length + ' 个文件，存在浏览器里，关掉页面也还在）' +
      '<span class="askbtn" data-clear-disk="1" style="margin-left:8px">全部清空</span></div>';
    for (var i = 0; i < names.length; i++) {
      var nm = names[i];
      var content = state.vdisk[nm] || '';
      h += '<div class="filecard"><div class="fhead"><b>' + esc(nm) + '</b>' +
        '<span class="dim"> ' + content.length + ' 字节</span>' +
        '<span class="askbtn" data-exp="' + esc(nm) + '">导出</span>' +
        '<span class="askbtn" data-del="' + esc(nm) + '">删除</span></div>' +
        '<pre>' + (content ? esc(content) : '<span class="dim">（空文件）</span>') + '</pre></div>';
    }
    box.innerHTML = h;
  }

  function exportText(name, text) {
    try {
      /* 带 BOM：VC2010 只有看到 BOM 才认 UTF-8，否则按 GBK 解释、中文全乱 */
      var blob = new Blob(['\ufeff' + text], { type: 'text/plain;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      toast('已导出 ' + name);
    } catch (e) {
      toast('导出失败：' + e.message);
    }
  }

  function exportDiskFile(name) {
    var content = state.vdisk[name] || '';
    try {
      var blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      toast('已导出 ' + name);
    } catch (e) {
      toast('导出失败：' + e.message);
    }
  }

  /* ---------- 沙盒 ---------- */

  var TEMPLATES = [
    {
      name: '九九乘法表', desc: '嵌套循环，最经典的练手',
      code: '#include <stdio.h>\n\nint main(void)\n{\n    int i, j;\n    for (i = 1; i <= 9; i++)\n    {\n        for (j = 1; j <= i; j++)\n        {\n            printf("%d*%d=%-3d", j, i, j * i);\n        }\n        printf("\\n");\n    }\n    return 0;\n}\n'
    },
    {
      name: '猜数字', desc: 'while + if + 随机数，输入放在控制台的 stdin 框',
      code: '#include <stdio.h>\n#include <stdlib.h>\n\nint main(void)\n{\n    int secret, guess, n = 0;\n    srand(7);\n    secret = rand() % 100 + 1;      /* 1~100 */\n\n    printf("我想了一个 1~100 的数，猜猜看\\n");\n    while (1)\n    {\n        scanf("%d", &guess);\n        n++;\n        if (guess == secret)\n        {\n            printf("猜对了！用了 %d 次\\n", n);\n            break;\n        }\n        else if (guess < secret)\n        {\n            printf("小了\\n");\n        }\n        else\n        {\n            printf("大了\\n");\n        }\n    }\n    return 0;\n}\n'
    },
    {
      name: '画菱形', desc: '看空格和星号的规律',
      code: '#include <stdio.h>\n\nint main(void)\n{\n    int n = 4, i, j;\n\n    for (i = 1; i <= n; i++)\n    {\n        for (j = 1; j <= n - i; j++) printf(" ");\n        for (j = 1; j <= 2 * i - 1; j++) printf("*");\n        printf("\\n");\n    }\n    for (i = n - 1; i >= 1; i--)\n    {\n        for (j = 1; j <= n - i; j++) printf(" ");\n        for (j = 1; j <= 2 * i - 1; j++) printf("*");\n        printf("\\n");\n    }\n    return 0;\n}\n'
    },
    {
      name: '斐波那契', desc: '递推：每项等于前两项之和',
      code: '#include <stdio.h>\n\nint main(void)\n{\n    int a = 1, b = 1, t, i;\n    printf("%d %d ", a, b);\n    for (i = 3; i <= 20; i++)\n    {\n        t = a + b;\n        printf("%d ", t);\n        a = b;\n        b = t;\n    }\n    printf("\\n");\n    return 0;\n}\n'
    },
    {
      name: '冒泡排序', desc: '读 5 个数，从小到大排好',
      code: '#include <stdio.h>\n\nint main(void)\n{\n    int a[5], i, j, t;\n    for (i = 0; i < 5; i++) scanf("%d", &a[i]);\n\n    for (i = 0; i < 4; i++)\n    {\n        for (j = 0; j < 4 - i; j++)\n        {\n            if (a[j] > a[j + 1])\n            {\n                t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;\n            }\n        }\n    }\n    for (i = 0; i < 5; i++) printf("%d ", a[i]);\n    printf("\\n");\n    return 0;\n}\n'
    },
    {
      name: '文本统计', desc: '读一整行，数一数字母、数字、空格各多少',
      code: '#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    char s[100];\n    int i, letters = 0, digits = 0, spaces = 0;\n\n    fgets(s, sizeof(s), stdin);\n    for (i = 0; s[i] != \'\\0\'; i++)\n    {\n        if (s[i] >= \'a\' && s[i] <= \'z\') letters++;\n        else if (s[i] >= \'A\' && s[i] <= \'Z\') letters++;\n        else if (s[i] >= \'0\' && s[i] <= \'9\') digits++;\n        else if (s[i] == \' \') spaces++;\n    }\n    printf("字母 %d 个，数字 %d 个，空格 %d 个\\n", letters, digits, spaces);\n    return 0;\n}\n'
    },
    {
      name: '通讯录', desc: '结构体数组 + 排序，第 9 章的综合练习',
      code: '#include <stdio.h>\n#include <string.h>\n\nstruct Person\n{\n    char name[20];\n    int  age;\n};\n\nint main(void)\n{\n    struct Person p[3];\n    struct Person t;\n    int i, j;\n\n    strcpy(p[0].name, "Wang");  p[0].age = 19;\n    strcpy(p[1].name, "Li");    p[1].age = 18;\n    strcpy(p[2].name, "Zhang"); p[2].age = 20;\n\n    for (i = 0; i < 2; i++)\n    {\n        for (j = 0; j < 2 - i; j++)\n        {\n            if (p[j].age > p[j + 1].age)\n            {\n                t = p[j]; p[j] = p[j + 1]; p[j + 1] = t;\n            }\n        }\n    }\n\n    for (i = 0; i < 3; i++)\n    {\n        printf("%s %d\\n", p[i].name, p[i].age);\n    }\n    return 0;\n}\n'
    },
    {
      name: '写文件再读回来', desc: '用模拟磁盘：先写，再打开读出来',
      code: '#include <stdio.h>\n\nint main(void)\n{\n    FILE *fp;\n    char line[100];\n    int i;\n\n    fp = fopen("note.txt", "w");\n    fprintf(fp, "第一行\\n");\n    for (i = 1; i <= 3; i++)\n    {\n        fprintf(fp, "第 %d 条记录\\n", i);\n    }\n    fclose(fp);\n\n    printf("写好了，现在读回来：\\n");\n    fp = fopen("note.txt", "r");\n    while (fgets(line, 100, fp) != NULL)\n    {\n        printf("  %s", line);\n    }\n    fclose(fp);\n    return 0;\n}\n'
    }
  ];

  function renderSandbox() {
    var body = $('teachBody');
    var h = '<div class="les-title" style="font-size:13.5px">沙盒</div>' +
      '<div class="les-sub">这里随便写、随便跑。代码不会影响课程练习，存下来的东西只在这台电脑上。</div>';

    h += '<div class="map-sec">模板<span class="map-sub">点一下载入编辑器</span></div>';
    for (var i = 0; i < TEMPLATES.length; i++) {
      h += '<div class="sb-tpl-item" data-tpl="' + i + '">' +
        '<div class="sb-t">' + esc(TEMPLATES[i].name) + '</div>' +
        '<div class="sb-d">' + esc(TEMPLATES[i].desc) + '</div></div>';
    }

    h += '<div class="map-sec" style="margin-top:12px">我的作品<span class="map-sub">' +
      (state.snippets.length ? state.snippets.length + ' 个' : '还没有') + '</span></div>';
    h += '<div class="sb-saverow"><input id="sbName" placeholder="起个名字，比如「我的九九表」">' +
      '<button id="sbSave">保存当前代码</button></div>';
    if (!state.snippets.length) {
      h += '<div class="qz-empty">写点东西，跑一跑，再点上面的按钮存下来。下次打开还在。</div>';
    } else {
      for (var k = 0; k < state.snippets.length; k++) {
        var sn = state.snippets[k];
        h += '<div class="sb-item"><div class="sb-t">' + esc(sn.name) + '</div>' +
          '<div class="sb-d">' + esc(sn.at || '') + ' · ' + (sn.code || '').split('\n').length + ' 行</div>' +
          '<div class="sb-acts"><span class="askbtn" data-snload="' + sn.id + '">载入</span>' +
          '<span class="askbtn" data-snexp="' + sn.id + '">导出</span>' +
          '<span class="askbtn" data-sndel="' + sn.id + '">删除</span></div></div>';
      }
    }
    body.innerHTML = h;

    var btn = $('sbSave');
    if (btn) {
      btn.addEventListener('click', function () {
        var nm = ($('sbName').value || '').trim();
        if (!nm) nm = '未命名 ' + new Date().toLocaleString('zh-CN', { hour12: false });
        state.snippets.unshift({
          id: 's' + Date.now(), name: nm, code: codeEl.value,
          at: new Date().toLocaleString('zh-CN', { hour12: false })
        });
        saveState();
        renderSandbox();
        toast('已存下「' + nm + '」');
      });
    }
  }

  /* ---------- 问老师 ---------- */

  var chat = { history: [], busy: false, handle: null, images: [] };
  var chatInited = false;
  var API_STORE = 'cc2010.api';

  function loadApiCfg() {
    try {
      var raw = localStorage.getItem(API_STORE);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function saveApiCfg(cfg) {
    try { localStorage.setItem(API_STORE, JSON.stringify(cfg)); } catch (e) { /* 忽略 */ }
  }

  function hasUsableCfg(cfg) {
    if (!cfg || !cfg.baseUrl || !cfg.model) return false;
    if (/127\.0\.0\.1|localhost|ollama/.test(String(cfg.baseUrl))) return true;  // 本地模型不用密钥
    return !!cfg.apiKey;
  }

  function chatEmptyHTML() {
    return '<div class="chat-empty">' +
      '我是你的 C 老师。能看你的<b>当前代码</b>、<b>第几课</b>和<b>刚才的报错</b>，' +
      '所以不用复制粘贴。' +
      '<div class="gapline"></div>' +
      '<span class="askbtn" data-ask="explain">解释这段代码</span>' +
      '<span class="askbtn" data-ask="error">这个报错什么意思</span>' +
      '<span class="askbtn" data-ask="hint">给个提示，别给答案</span>' +
      '<span class="askbtn" data-ask="how">我该怎么练</span>' +
      '</div>';
  }

  function imageStripHTML(imgs) {
    if (!imgs || !imgs.length) return '';
    var h = '<div class="bimgs">';
    for (var i = 0; i < imgs.length; i++) {
      h += '<img src="' + imgs[i].dataUrl + '" alt="截图">';
    }
    return h + '</div>';
  }

  function renderChatImages() {
    var box = $('chatImgs');
    if (!box) return;
    if (!chat.images.length) {
      box.className = 'chat-imgs';
      box.innerHTML = '';
      return;
    }
    box.className = 'chat-imgs has';
    var h = '';
    for (var i = 0; i < chat.images.length; i++) {
      h += '<div class="thumb"><img src="' + chat.images[i].dataUrl + '" alt="截图">' +
        '<div class="rm" data-rm="' + i + '">✕</div></div>';
    }
    box.innerHTML = h;
  }

  function addImageFiles(files) {
    var list = [];
    for (var i = 0; i < files.length; i++) {
      if (files[i]) list.push(files[i]);
    }
    if (!list.length) return;
    var room = 3 - chat.images.length;
    if (room <= 0) { toast('最多 3 张图，先删掉一张'); return; }
    if (list.length > room) { toast('最多 3 张图，只取了前 ' + room + ' 张'); list = list.slice(0, room); }

    for (var k = 0; k < list.length; k++) {
      (function (f) {
        ChatAPI.prepareImage(f).then(function (img) {
          chat.images.push(img);
          renderChatImages();
        }).catch(function (e) {
          toast(e.message || '这张图处理不了');
        });
      })(list[k]);
    }
  }

  function bubble(role, html) {
    var log = $('chatLog');
    var wrap = document.createElement('div');
    wrap.className = 'bubble ' + role;
    var av = role === 'me' ? '我' : (role === 'ai' ? '师' : '!');
    wrap.innerHTML = '<div class="av">' + av + '</div><div class="bd">' + html + '</div>';
    log.appendChild(wrap);
    log.scrollTop = log.scrollHeight;
    return wrap;
  }

  function initChat() {
    state.apiCfg = state.apiCfg || loadApiCfg();
    if (chatInited) return;
    chatInited = true;

    var log = $('chatLog');
    currentSession();
    chat.history = currentSession().messages;
    renderChatSess();
    renderChatLog();

    if ($('chatSessSel')) $('chatSessSel').addEventListener('change', function () { switchSession(this.value); });
    if ($('chatNew')) $('chatNew').addEventListener('click', function () { newSession(); toast('开了一个新会话'); });
    if ($('chatDel')) $('chatDel').addEventListener('click', function () {
      if (chatSessions().length <= 1) { deleteSession(state.chatCurrent); renderChatLog(); toast('已清空这个会话'); return; }
      deleteSession(state.chatCurrent);
      toast('删掉了这个会话');
    });

    log.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-ask]') : null;
      if (!b) return;
      askTeacher(b.getAttribute('data-ask'), '');
    });

    $('chatSend').addEventListener('click', function () {
      askTeacher('chat', $('chatText').value);
    });
    $('chatText').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();          /* 别让 Ctrl+Enter 顺带把程序也跑了 */
        askTeacher('chat', $('chatText').value);
      }
    });
    $('chatStop').addEventListener('click', function () {
      if (chat.handle) chat.handle.abort();
    });
    $('chatClear').addEventListener('click', function () {
      var cur = currentSession();
      cur.messages = [];
      cur.title = '新对话';
      chat.history = cur.messages;
      log.innerHTML = chatEmptyHTML();
      toast('对话已清空（老师不会记得之前说的了）');
    });
    $('chatGear').addEventListener('click', function () { openApiModal(); });

    $('chatAttach').addEventListener('click', function () { $('chatFile').click(); });
    $('chatFile').addEventListener('change', function () {
      addImageFiles(this.files || []);
      this.value = '';
    });

    $('chatImgs').addEventListener('click', function (e) {
      var rm = e.target.closest ? e.target.closest('[data-rm]') : null;
      if (!rm) return;
      chat.images.splice(parseInt(rm.getAttribute('data-rm'), 10), 1);
      renderChatImages();
    });

    $('chatText').addEventListener('paste', function (e) {
      var items = (e.clipboardData && e.clipboardData.items) || [];
      var files = [];
      for (var i = 0; i < items.length; i++) {
        if (items[i].kind === 'file' && /^image\//.test(items[i].type)) {
          var f = items[i].getAsFile();
          if (f) files.push(f);
        }
      }
      if (files.length) {
        e.preventDefault();
        addImageFiles(files);
        toast('图已贴上，发送时一起带上');
      }
    });

    var pane = $('chatPane');
    pane.addEventListener('dragover', function (e) { e.preventDefault(); pane.classList.add('drag'); });
    pane.addEventListener('dragleave', function () { pane.classList.remove('drag'); });
    pane.addEventListener('drop', function (e) {
      e.preventDefault();
      pane.classList.remove('drag');
      if (e.dataTransfer && e.dataTransfer.files) addImageFiles(e.dataTransfer.files);
    });
  }

  /* ---------- 学生画像：老师记住他常错什么 ---------- */

  function recordWeak(label) {
    if (!label) return;
    if (!state.profile) state.profile = { weak: {} };
    if (!state.profile.weak) state.profile.weak = {};
    state.profile.weak[label] = (state.profile.weak[label] || 0) + 1;
    saveState();
    renderChatMemo();
  }

  /* ---------- 学习计划（跨会话留存，只有它进 prompt） ---------- */

  function planList() { return Array.isArray(state.plan) ? state.plan : []; }

  function addPlanItem(text) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    if (!t) return null;
    t = t.slice(0, 80);
    var list = planList();
    for (var i = 0; i < list.length; i++) if (list[i].text === t) return null;
    var item = { id: 'p' + Date.now() + Math.floor(Math.random() * 1000), text: t, addedAt: Date.now() };
    var les = currentLesson();
    if (les) item.lessonId = les.id;
    state.plan = list.concat([item]);
    saveState();
    renderChatMemo();
    return item;
  }

  function removePlanItem(id) {
    var before = planList().length;
    state.plan = planList().filter(function (x) { return x.id !== id; });
    if (state.plan.length !== before) { saveState(); renderChatMemo(); return true; }
    return false;
  }

  function removePlanByText(q) {
    var t = String(q || '').replace(/[\s，。！？、]/g, '');
    if (!t) return 0;
    var hit = [];
    state.plan = planList().filter(function (x) {
      var key = String(x.text).replace(/[\s，。！？、]/g, '');
      var match = key.indexOf(t) >= 0 || t.indexOf(key) >= 0 ||
        (t.length >= 2 && key.slice(0, 2) === t.slice(0, 2));
      if (match) hit.push(x);
      return !match;
    });
    if (hit.length) { saveState(); renderChatMemo(); }
    return hit.length;
  }

  function planPromptText() {
    var list = planList();
    if (!list.length) return '';
    var out = [];
    for (var i = 0; i < list.length; i++) {
      out.push('- ' + list[i].text + (list[i].lessonId ? '（学到时在第 ' + list[i].lessonId + ' 课）' : ''));
    }
    return out.join('\n');
  }

  /* 自动计数器：只作为"可以加进计划"的候选，不进 prompt */
  function candidateText() {
    var w = (state.profile && state.profile.weak) || {};
    var arr = [];
    for (var k in w) if (w[k] > 0) arr.push([k, w[k]]);
    if (!arr.length) return '';
    arr.sort(function (a, b) { return b[1] - a[1]; });
    var top = [];
    for (var i = 0; i < arr.length && i < 3; i++) top.push(arr[i][0]);
    return top.join('、');
  }

  function profileSummary() {
    var w = (state.profile && state.profile.weak) || {};
    var arr = [];
    for (var k in w) if (w[k] > 0) arr.push([k, w[k]]);
    if (!arr.length) return '';
    arr.sort(function (a, b) { return b[1] - a[1]; });
    var top = [];
    for (var i = 0; i < arr.length && i < 4; i++) {
      top.push(arr[i][0] + '（错 ' + arr[i][1] + ' 次）');
    }
    return top.join('、') + '。现在在学第 ' + currentLesson().id + ' 课。';
  }

  function renderChatMemo() {
    var el = $('chatMemo');
    if (!el) return;
    var list = planList();
    if (!list.length) {
      var cand = candidateText();
      if (!cand) { el.style.display = 'none'; el.innerHTML = ''; return; }
      el.style.display = '';
      el.innerHTML = '<span class="memo-t">常错的类型：</span><span class="memo-cand">' + esc(cand) +
        '</span><span class="memo-hint">想盯住哪个，就跟老师说「帮我加到学习计划」</span>';
      return;
    }
    el.style.display = '';
    var h = '<div class="plan-hd"><span class="memo-t">学习计划 · ' + list.length + ' 条</span>' +
      '<span class="memo-clear" data-clearmemo="1">清空</span></div>';
    for (var i = 0; i < list.length; i++) {
      h += '<div class="plan-item"><span class="plan-x" data-planx="' + esc(list[i].id) + '" title="已掌握，移除">✕</span>' +
        esc(list[i].text) + '</div>';
    }
    el.innerHTML = h;
  }

  function weakLabelForError(text) {
    if (!text) return '生成报错';
    if (/C2065|未声明/.test(text)) return '变量没声明';
    if (/C2143|C2059|expected|缺少/.test(text)) return '语法写错';
    if (/C2082|C2660|参数/.test(text)) return '函数参数不对';
    return '生成报错';
  }

  /* ---------- 荧光笔（在代码上划重点） ---------- */

  function clearMarks() {
    curMarks = [];
    var box = $('marker');
    if (box) box.innerHTML = '';
  }

  var curMarks = [];

  function markLines(from, to, kind) {
    curMarks.push({ from: from, to: to, kind: kind || '' });
    renderMarks();
  }

  // 按当前滚动位置和字号重新画一遍（滚动、缩放都调它）
  function renderMarks() {
    var box = $('marker');
    if (!box) return;
    if (!curMarks.length) { box.innerHTML = ''; return; }
    var lines = codeEl.value.split('\n').length;
    var h = '';
    for (var i = 0; i < curMarks.length; i++) {
      var a = Math.max(1, Math.min(curMarks[i].from, lines));
      var b = Math.max(a, Math.min(curMarks[i].to, lines));
      for (var ln = a; ln <= b; ln++) {
        h += '<div class="mk' + (curMarks[i].kind === 'blue' ? ' blue' : '') +
          '" style="top:' + lineTop(ln).toFixed(1) + 'px"></div>';
      }
    }
    box.innerHTML = h;
  }

  function markSelection() {
    var v = codeEl.value;
    var a = codeEl.selectionStart, b = codeEl.selectionEnd;
    if (a === b) { toast('先选中几行再划'); return; }
    var from = v.slice(0, a).split('\n').length;
    var to = v.slice(0, b).split('\n').length;
    clearMarks();
    markLines(from, to);
    toast('划了第 ' + from + ' 到 ' + to + ' 行');
  }

  // 老师的回答里可以用 [高亮 3-5] 指定要划哪几行、[问]…[问] 反问他一个问题
  function applyChatMarkers(text) {
    if (!$('ctxInteractive') || !$('ctxInteractive').checked) return '';
    var marks = [];
    var re = /\[高亮\s*(\d+)\s*(?:[-–~]\s*(\d+))?\]/g;
    var m;
    while ((m = re.exec(text))) {
      marks.push({ from: parseInt(m[1], 10), to: parseInt(m[2] || m[1], 10) });
    }
    if (marks.length) {
      clearMarks();
      for (var i = 0; i < marks.length; i++) markLines(marks[i].from, marks[i].to);
    }
    var ask = /\[问\]([\s\S]*?)\[问\]/.exec(text);
    return ask ? ask[1].trim() : '';
  }

  function stripMarkers(text) {
    return String(text || '')
      .replace(/\[高亮[^\]]*\]/g, '')
      .replace(/\[计划[^\]]*\]/g, '')
      .replace(/\[掌握[^\]]*\]/g, '')
      .replace(/\[问\][\s\S]*?\[问\]/g, '')
      .replace(/\[问\]/g, '')
      .trim();
  }

  function renderAskCard(log, question) {
    if (!question) return;
    var box = document.createElement('div');
    box.className = 'chat-ask';
    box.innerHTML = '<div class="qa-t">老师问你：</div>' +
      '<div class="qa-q" style="font-size:12px;line-height:1.6">' + inlineFmt(question) + '</div>' +
      '<textarea rows="2" placeholder="用自己的话答一句，答错也没关系"></textarea>' +
      '<div class="qa-act"><button class="mini" data-ask-send="1">回答</button></div>';
    log.appendChild(box);
    log.scrollTop = log.scrollHeight;
    var btn = box.querySelector('[data-ask-send]');
    if (btn) {
      btn.addEventListener('click', function () {
        var ta = box.querySelector('textarea');
        var val = ta ? ta.value.trim() : '';
        if (!val) { toast('先写一句再发'); return; }
        box.remove();
        askTeacher('chat', val);
      });
    }
  }

  function askTeacher(mode, text) {
    var cfg = state.apiCfg || loadApiCfg();
    state.apiCfg = cfg;
    if (!hasUsableCfg(cfg)) {
      openApiModal('还差一步：选一个服务商，把密钥填进来，点「保存」就能问了。');
      return;
    }
    if (chat.busy) { toast('老师还在回答，等一下下'); return; }

    var lesson = currentLesson();
    var q = String(text || '').trim();

    var ctx = {
      lessonId: lesson.id,
      lessonTitle: $('ctxLesson').checked ? lesson.title : '',
      code: $('ctxCode').checked ? codeEl.value : '',
      lastError: $('ctxErr').checked ? state.lastError : '',
      lastOutput: $('ctxErr').checked ? state.lastOutput : '',
      plan: planPromptText(),
      platform: platformContext(q)
    };
    var LABEL = {
      explain: '解释一下这段代码',
      error: '这个报错是什么意思，我该怎么改',
      hint: '我在做练习，给个提示，别直接给答案',
      how: '这一课我应该怎么练？给我一个具体的练习顺序',
      chat: q
    };
    if (mode === 'how' && !q) q = LABEL.how;
    if (!q && !ctx.code && !ctx.lastError) {
      toast('先在编辑器里写点代码，或者在下面输入问题');
      return;
    }

    var imgs = chat.images.slice();
    var shown = q || LABEL[mode] || '问一个问题';
    if (!q && imgs.length) shown = '看看这张图';
    var log = $('chatLog');
    var empty = log.querySelector('.chat-empty');
    if (empty) empty.remove();

    bubble('me', inlineFmt(shown) + imageStripHTML(imgs));
    var msgs = ChatAPI.buildMessages(ctx, q, chat.history, mode, imgs);
    chat.history.push({
      role: 'user',
      content: (q || ('（' + shown + '）')) + (imgs.length ? '（附了 ' + imgs.length + ' 张截图）' : '')
    });
    touchSession();
    chat.images = [];
    renderChatImages();

    var holder = bubble('ai', '<span class="typing"><span></span><span></span><span></span></span>');
    var bd = holder.querySelector('.bd');
    var acc = '';

    chat.busy = true;
    $('chatSend').disabled = true;
    $('chatStop').style.display = '';
    $('chatText').value = '';
    log.scrollTop = log.scrollHeight;

    function finish() {
      var ask = acc ? applyChatMarkers(acc) : '';
      /* 有内容才重绘：出错时 err 气泡是 onError 画的，别被覆盖成空白 */
      if (bd && acc) bd.innerHTML = fmtReply(stripMarkers(acc)) ||
        '<span style="color:#999">（这次没有内容）</span>';
      if (ask) renderAskCard(log, ask);
      chat.busy = false;
      chat.handle = null;
      $('chatSend').disabled = false;
      $('chatStop').style.display = 'none';
      log.scrollTop = log.scrollHeight;
    }

    chat.handle = ChatAPI.sendStream(cfg, msgs, {
      onDelta: function (t) {
        acc += t;
        bd.innerHTML = inlineFmt(String(acc).replace(/\[(计划|掌握)[^\]]*\]/g, ''));
        log.scrollTop = log.scrollHeight;
      },
      onDone: function (full, meta) {
        acc = full || acc;
        var pm = applyPlanMarkers(acc);
        if (pm.added) toast('已加入学习计划，下次换会话也记得');
        if (pm.removed) toast('已从学习计划移除 ' + pm.removed + ' 条');
        bd.innerHTML = fmtReply(acc) ||
          '<span style="color:#999">（老师这次没说话，再问一次试试）</span>';
        chat.history.push({ role: 'assistant', content: acc });
        touchSession();
        if (meta && meta.truncated) addContinueButton(bd);
        finish();
      },
      onError: function (e) {
        holder.className = 'bubble ai err';
        bd.innerHTML = '<b>没连上。</b><br>' + inlineFmt(e.message) +
          (e.detail ? '<pre>' + esc(e.detail) + '</pre>' : '');
        if (e.kind === 'auth' || e.kind === 'notfound' || e.kind === 'config' || e.kind === 'network') {
          var btn = document.createElement('span');
          btn.className = 'askbtn';
          btn.textContent = '打开接口设置';
          btn.addEventListener('click', function () { openApiModal(); });
          bd.appendChild(document.createElement('br'));
          bd.appendChild(btn);
        }
        finish();
      },
      onAbort: function (partial) {
        if (partial) {
          bd.innerHTML = fmtReply(partial) +
            '<div style="color:#999;font-size:11px;margin-top:4px">（你按了停止）</div>';
          chat.history.push({ role: 'assistant', content: partial });
          touchSession();
        } else {
          bd.innerHTML = '<span style="color:#999">（已停止）</span>';
        }
        finish();
      }
    });
  }

  /* ---------- 平台接地：让老师看得见这个软件本身 ---------- */

  var _platDoc = null;

  function stripTags(x) {
    return String(x || '').replace(/<[^>]+>/g, '');
  }

  function platformDoc() {
    if (_platDoc) return _platDoc;
    var L = [];
    L.push('【平台说明：砺石 · AKMON —— 你现在就在这个网页里当老师】');
    L.push('界面仿 Visual C++ 2010 Express：左边解决方案资源管理器，中间编辑器，右边教学面板。');
    L.push('右边六个标签：');
    L.push('- 课程：10 课讲解，顶部「看全课程知识地图」能看到整体结构');
    L.push('- 练习：每课配套的上机题');
    L.push('- 自测：默认「今日 5 题」（3 道选择 + 1 道代码题 + 1 道复习），另有 167 道分章自测，可筛错题本');
    L.push('- 问老师：就是你现在回答的这个面板');
    L.push('- 题库：洛谷 3329 道题的索引（只存题号、标题、难度、通过率，题面要去原站看）');
    L.push('- 沙盒：8 个模板 + 自己存的代码片段，写在 sandbox.c 里，不会覆盖课程代码');
    L.push('底部三个标签：输出（仿 VC2010 的编译信息）、调试（变量表、调用栈）、文件（虚拟磁盘里程序写出来的文件）');
    L.push('快捷键：Ctrl+F5 运行；F5 调试；F10 单步；F11 进函数；Shift+F11 跳出；Ctrl+/ 注释；Ctrl+滚轮或 Ctrl+加减号 缩放编辑器字号；Ctrl+0 复位字号');
    L.push('已知限制：只支持 C89（VC2010）；不支持嵌套结构体、union、函数指针、goto、带参宏；指针 4 字节、long 4 字节（32 位语义）；文件是浏览器里的虚拟磁盘，可导出 .txt；进度存在浏览器 localStorage，清浏览器数据会丢；「问老师」需要接口密钥，file:// 打开时可能因跨域连不上，要用本地代理');
    L.push('');
    L.push('课程目录：');
    for (var i = 0; i < (root.LESSONS || []).length; i++) {
      var le = root.LESSONS[i];
      var titles = [];
      for (var j = 0; j < (le.sections || []).length && j < 6; j++) titles.push(stripTags(le.sections[j].h));
      L.push('第 ' + le.id + ' 课《' + le.title + '》：' + titles.join('；'));
    }
    _platDoc = L.join('\n');
    return _platDoc;
  }

  var PLATFORM_RE = /平台|这个软件|这个网页|这个网站|这个工具|这个界面|按钮|标签|面板|怎么用|在哪|哪里|找不到|没反应|打不开|快捷键|自测|每日|题库|沙盒|练习|部署|安装|进度|存档|导出|字号|断点|调试|这一课讲了什么/;

  function isPlatformQ(q) { return PLATFORM_RE.test(String(q || '')); }

  function grams(s) {
    var t = String(s || '').replace(/[\s\p{P}]/gu, '');
    var out = [];
    for (var i = 0; i < t.length - 1; i++) out.push(t.slice(i, i + 2));
    return out;
  }

  /* 从课程/自测里捞和问题最相关的几条 */
  function retrieveFor(q, limit) {
    var g = grams(q);
    if (!g.length) return [];
    var hits = [];
    var seen = {};

    function score(text) {
      var t = stripTags(text);
      var n = 0;
      for (var i = 0; i < g.length; i++) if (t.indexOf(g[i]) >= 0) n++;
      return n / g.length;
    }

    var L = root.LESSONS || [];
    for (var i = 0; i < L.length; i++) {
      for (var j = 0; j < (L[i].sections || []).length; j++) {
        var sec = L[i].sections[j];
        var sc = score(sec.h + ' ' + stripTags(sec.p));
        if (sc >= 0.34) {
          var key = L[i].id + ':' + j;
          if (!seen[key]) {
            seen[key] = 1;
            hits.push({
              s: sc, text: '第 ' + L[i].id + ' 课《' + L[i].title + '》· ' + stripTags(sec.h) +
                '：' + stripTags(sec.p).slice(0, 320)
            });
          }
        }
      }
    }
    var Q = allQuiz();
    for (var k = 0; k < Q.length; k++) {
      var sc2 = score(Q[k].q);
      if (sc2 >= 0.5) {
        hits.push({ s: sc2, text: '自测题（第 ' + Q[k].ch + ' 章）：' + stripTags(Q[k].q) + ' 答案：' + Q[k].answer });
      }
    }
    hits.sort(function (a, b) { return b.s - a.s; });
    return hits.slice(0, limit || 3).map(function (x) { return '- ' + x.text; });
  }

  function platformContext(q) {
    var out = [];
    if (isPlatformQ(q)) out.push(platformDoc());
    var hits = retrieveFor(q, 3);
    if (hits.length) {
      out.push('【平台里和这个问题相关的内容（你自己课程/自测里的原文）】\n' + hits.join('\n'));
    }
    if (/跑不了|运行不了|没反应|为什么.*(报错|失败)|打不开/.test(String(q || ''))) {
      var code = codeEl.value || '';
      out.push('【自动诊断】代码里' + (/int\s+main\s*\(/.test(code) ? '有' : '没有') + ' main 函数；' +
        (/^#include\s*<stdio\.h>/m.test(code) ? '有' : '没有') + ' #include <stdio.h>；最近一次报错：' +
        (state.lastError || '无'));
    }
    return out.join('\n\n');
  }

  /* ---------- 问老师：分会话 ---------- */

  var MAX_SESSIONS = 30;
  var MAX_MSGS = 60;

  function chatSessions() {
    if (!Array.isArray(state.chatSessions)) state.chatSessions = [];
    return state.chatSessions;
  }

  function findSession(id) {
    var list = chatSessions();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function newSession(silent) {
    var s = { id: 'c' + Date.now().toString(36) + Math.floor(Math.random() * 99), title: '新对话', createdAt: Date.now(), messages: [] };
    var list = chatSessions().concat([s]);
    if (list.length > MAX_SESSIONS) list = list.slice(list.length - MAX_SESSIONS);
    state.chatSessions = list;
    state.chatCurrent = s.id;
    chat.history = s.messages;
    if (!silent) { saveState(); renderChatLog(); renderChatSess(); }
    return s;
  }

  function currentSession() {
    var s = findSession(state.chatCurrent);
    if (s) return s;
    return newSession(true);
  }

  function switchSession(id) {
    var s = findSession(id);
    if (!s) return;
    state.chatCurrent = id;
    chat.history = s.messages;
    saveState();
    renderChatLog();
    renderChatSess();
  }

  function deleteSession(id) {
    var list = chatSessions().filter(function (x) { return x.id !== id; });
    state.chatSessions = list;
    if (state.chatCurrent === id) {
      state.chatCurrent = list.length ? list[list.length - 1].id : '';
    }
    currentSession();                     /* 没了就自动建一个 */
    saveState();
    renderChatLog();
    renderChatSess();
  }

  function touchSession() {
    var s = currentSession();
    var msgs = s.messages;
    if (s.title === '新对话' && msgs.length) {
      var first = '';
      for (var i = 0; i < msgs.length; i++) if (msgs[i].role === 'user') { first = msgs[i].content; break; }
      s.title = String(first || '新对话').replace(/\s+/g, ' ').slice(0, 18) || '新对话';
    }
    if (msgs.length > MAX_MSGS) s.messages = msgs.slice(msgs.length - MAX_MSGS);
    chat.history = s.messages;
    saveState();
    renderChatSess();
  }

  function renderChatSess() {
    var sel = $('chatSessSel');
    if (!sel) return;
    var list = chatSessions();
    var h = '';
    for (var i = 0; i < list.length; i++) {
      h += '<option value="' + esc(list[i].id) + '"' + (list[i].id === state.chatCurrent ? ' selected' : '') + '>' +
        esc(list[i].title) + '（' + list[i].messages.length + '）' + '</option>';
    }
    sel.innerHTML = h;
  }

  function renderChatLog() {
    var log = $('chatLog');
    if (!log) return;
    var msgs = currentSession().messages;
    if (!msgs.length) { log.innerHTML = chatEmptyHTML(); return; }
    log.innerHTML = '';
    for (var i = 0; i < msgs.length; i++) {
      var m = msgs[i];
      if (m.role === 'assistant') bubble('ai', fmtReply(stripMarkers(m.content)));
      else bubble('me', inlineFmt(m.content));
    }
    log.scrollTop = log.scrollHeight;
  }

  /* 学习计划面板在 #chatMemo 里，和 teachBody 是兄弟节点，事件委托收不到，单独绑 */
  function initChatMemo() {
    var memo = $('chatMemo');
    if (!memo) return;
    memo.addEventListener('click', function (e) {
      if (e.target.closest('[data-clearmemo]')) {
        state.plan = [];
        state.profile = { weak: {} };
        saveState();
        renderChatMemo();
        toast('记忆清空了：学习计划和常错记录都清了');
        return;
      }
      var px = e.target.closest('[data-planx]');
      if (px) {
        if (removePlanItem(px.getAttribute('data-planx'))) toast('已从学习计划移除');
      }
    });
  }

  /* 从老师的回答里读 [计划 …] / [掌握 …] */
  function applyPlanMarkers(text) {
    var s = String(text || '');
    var added = 0, removed = 0, m;
    var re1 = /\[计划\s*([^\]]+?)\]/g;
    while ((m = re1.exec(s))) { if (addPlanItem(m[1])) added++; }
    var re2 = /\[掌握\s*([^\]]+?)\]/g;
    while ((m = re2.exec(s))) { removed += removePlanByText(m[1]); }
    return { added: added, removed: removed };
  }

  /* 回答到达长度上限时，给一个「继续说」 */
  function addContinueButton(bd) {
    if (!bd || bd.querySelector('.cont-note')) return;
    var note = document.createElement('div');
    note.className = 'cont-note';
    note.innerHTML = '<span class="cont-tip">这条回答到了长度上限，被截断了</span>';

    var btn = document.createElement('span');
    btn.className = 'askbtn';
    btn.textContent = '继续说';
    btn.addEventListener('click', function () {
      note.remove();
      askTeacher('chat', '接着说。不要重复前面已经说过的内容，从断掉的地方继续往下讲，结构照旧。');
    });
    note.appendChild(btn);
    bd.appendChild(note);
  }

  /* ---------- 接口设置 ---------- */

  function initApiModal() {
    var sel = $('apiPreset');
    var keys = Object.keys(ChatAPI.PRESETS);
    var html = '';
    for (var i = 0; i < keys.length; i++) {
      html += '<option value="' + keys[i] + '">' + esc(ChatAPI.PRESETS[keys[i]].name) + '</option>';
    }
    sel.innerHTML = html;
    sel.addEventListener('change', function () { applyPreset(sel.value, false); });
    $('apiClose').addEventListener('click', closeApiModal);
    $('apiModal').addEventListener('click', function (e) {
      if (e.target === $('apiModal')) closeApiModal();
    });
    $('apiSave').addEventListener('click', saveApiFromForm);
    $('apiTest').addEventListener('click', testApiFromForm);
    $('apiProxy').addEventListener('click', toggleProxy);
  }

  function toggleProxy() {
    var base = $('apiBase').value.trim();
    var TAG = '/__proxy/';
    if (!base) {
      var r0 = $('apiResult');
      r0.className = 'testresult bad';
      r0.textContent = '先把接口地址填上，再点这个。';
      return;
    }
    var i = base.indexOf(TAG);
    if (i >= 0) {
      $('apiBase').value = base.slice(i + TAG.length);   // 取消代理
    } else {
      $('apiBase').value = 'http://127.0.0.1:8765' + TAG + base;   // 走代理
    }
    var r = $('apiResult');
    r.className = 'testresult';
    r.textContent = i >= 0
      ? '已取消代理，改回直连。'
      : '已改成走代理。记得先在本机跑：python3 c-course/web/本地代理.py';
  }

  function applyPreset(key, keepValues) {
    var p = ChatAPI.PRESETS[key];
    if (!p) return;
    if (!keepValues) {
      if (p.baseUrl) $('apiBase').value = p.baseUrl;
      if (p.model) $('apiModel').value = p.model;
    }
    var note = esc(p.note || '');
    if (p.keyUrl) note += (note ? '<br>' : '') + '拿密钥：' + esc(p.keyUrl);
    $('apiPresetNote').innerHTML = note;
    var r = $('apiResult');
    r.className = 'testresult';
    r.textContent = '';
  }

  function openApiModal(tip) {
    var cfg = (state.apiCfg || loadApiCfg() || {});
    var key = cfg.preset || 'deepseek';
    if (!ChatAPI.PRESETS[key]) key = 'deepseek';
    $('apiPreset').value = key;
    applyPreset(key, true);
    $('apiBase').value = cfg.baseUrl || ChatAPI.PRESETS[key].baseUrl || '';
    $('apiModel').value = cfg.model || ChatAPI.PRESETS[key].model || '';
    $('apiKey').value = cfg.apiKey || '';
    var r = $('apiResult');
    r.className = 'testresult';
    r.textContent = tip || '';
    $('apiModal').classList.add('show');
    setTimeout(function () { try { $('apiBase').focus(); } catch (e) {} }, 50);
  }

  function closeApiModal() { $('apiModal').classList.remove('show'); }

  function readApiForm() {
    return {
      preset: $('apiPreset').value,
      baseUrl: $('apiBase').value.trim(),
      model: $('apiModel').value.trim(),
      apiKey: $('apiKey').value.trim()
    };
  }

  function saveApiFromForm() {
    var cfg = readApiForm();
    var r = $('apiResult');
    if (!cfg.baseUrl || !cfg.model) {
      r.className = 'testresult bad';
      r.textContent = '接口地址和模型名都得填。';
      return;
    }
    state.apiCfg = cfg;
    saveApiCfg(cfg);
    closeApiModal();
    toast('已保存，可以直接问了');
    if (state.ttab !== 'teacher') setTTab('teacher');
  }

  function testApiFromForm() {
    var cfg = readApiForm();
    var r = $('apiResult');
    if (!cfg.baseUrl || !cfg.model) {
      r.className = 'testresult bad';
      r.textContent = '先把接口地址和模型名填上。';
      return;
    }
    r.className = 'testresult';
    r.textContent = '正在连接…';
    $('apiTest').disabled = true;
    ChatAPI.testConnection(cfg).then(function (res) {
      r.className = 'testresult ok';
      r.textContent = '连上了 ✓ 模型回了一句：' + (res.reply || '（空）');
      $('apiTest').disabled = false;
    }).catch(function (e) {
      r.className = 'testresult bad';
      r.textContent = e.message + (e.detail ? '\n\n原始返回：' + e.detail : '');
      $('apiTest').disabled = false;
    });
  }

  /* ---------- 事件绑定 ---------- */

  function init() {
    codeEl = $('code');
    hlEl = $('hl');
    gutterEl = $('gutter');

    loadState();
    applyLessonExtra();
    if ($('appVer')) $('appVer').textContent = 'v' + APP_VERSION;
    initFileModel();
    initTree();
    initBackup();
    renderTree();
    initChatMemo();
    if ($('docClose')) $('docClose').addEventListener('click', function () { $('docModal').classList.remove('show'); });
    if ($('docModal')) $('docModal').addEventListener('click', function (e) {
      if (e.target === $('docModal')) $('docModal').classList.remove('show');
    });
    loadSavedExamDoc();
    initMockExam();
    if ($('examDocFile')) $('examDocFile').addEventListener('change', function () {
      var f = this.files && this.files[0];
      importExamDoc(f);
      this.value = '';
    });
    /* 老师原文档是私有的：有就加载，没有就算了（404 不报错） */
    var ds = document.createElement('script');
    ds.src = 'exam-doc.js';
    ds.onerror = function () { /* 没放就没放 */ };
    if (document.head) document.head.appendChild(ds);
    renderChatMemo();
    applyCodeFontVars();

    codeEl.addEventListener('input', function () {
      state.files[state.activeFile] = codeEl.value;
      refreshEditor();
      updatePos();
      saveState();
    });
    codeEl.addEventListener('scroll', syncScroll);

    codeEl.addEventListener('wheel', function (e) {
      if (!(e.ctrlKey || e.metaKey)) return;      /* 普通滚动不拦 */
      if (e.preventDefault) e.preventDefault();
      applyCodeFont(state.codeFS + (e.deltaY < 0 ? 1 : -1));
    }, { passive: false });

    if ($('fsPlus')) $('fsPlus').addEventListener('click', function () { applyCodeFont(state.codeFS + 1); });
    if ($('fsMinus')) $('fsMinus').addEventListener('click', function () { applyCodeFont(state.codeFS - 1); });
    if ($('fsLabel')) $('fsLabel').addEventListener('dblclick', function () { applyCodeFont(CODE_FS_DEFAULT); });

    gutterEl.addEventListener('click', function (e) {
      var rect = gutterEl.getBoundingClientRect();
      var y = e.clientY - rect.top + codeEl.scrollTop - 6;
      var line = Math.floor(y / 18) + 1;
      var max = codeEl.value.split('\n').length;
      if (line < 1 || line > max) return;
      if (state.dbg.breakpoints[line]) delete state.dbg.breakpoints[line];
      else state.dbg.breakpoints[line] = true;
      refreshEditor();
      toast(state.dbg.breakpoints[line] ? ('第 ' + line + ' 行：设了断点') : ('第 ' + line + ' 行：取消断点'));
    });

    var dbtns = document.querySelectorAll('.dbtn');
    for (var di = 0; di < dbtns.length; di++) {
      dbtns[di].addEventListener('click', function () {
        dbgAction(this.getAttribute('data-dbg'));
      });
    }
    codeEl.addEventListener('keyup', updatePos);
    codeEl.addEventListener('click', updatePos);

    codeEl.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') {
        e.preventDefault();
        var s = codeEl.selectionStart, t = codeEl.selectionEnd;
        var v = codeEl.value;
        codeEl.value = v.slice(0, s) + '    ' + v.slice(t);
        codeEl.selectionStart = codeEl.selectionEnd = s + 4;
        state.files[state.activeFile] = codeEl.value;
        refreshEditor();
        saveState();
      }
    });

    document.addEventListener('keydown', function (e) {
      if ($('mockDialog') && $('mockDialog').open) return;
      var ctrl = e.ctrlKey;
      var meta = e.metaKey;
      // Mac 上 F5 要按 Fn，所以也给一套不用功能键的：⌘+Enter 运行，⌘+Shift+Enter 只生成
      if ((ctrl && e.key === 'F5') || ((ctrl || meta) && e.key === 'Enter' && !e.shiftKey)) {
        e.preventDefault(); run(); return;
      }
      if ((ctrl && e.shiftKey && (e.key === 'B' || e.key === 'b')) ||
          (meta && e.shiftKey && e.key === 'Enter')) {
        e.preventDefault(); build(); return;
      }
      if (e.shiftKey && e.key === 'F11') { e.preventDefault(); dbgAction('out'); return; }
      if (e.key === 'F11') { e.preventDefault(); dbgAction('into'); return; }
      if (e.key === 'F10') { e.preventDefault(); dbgAction('over'); return; }
      if (e.shiftKey && e.key === 'F5') { e.preventDefault(); dbgAction('stop'); return; }
      if (e.key === 'F5') { e.preventDefault(); if (state.dbg.active) dbgAction('continue'); else run(); return; }
      if (ctrl && (e.key === 's' || e.key === 'S')) { e.preventDefault(); saveFile(); return; }
      if (ctrl && (e.key === 'n' || e.key === 'N')) { e.preventDefault(); doAction('new'); return; }
      if (e.key === 'F11') { e.preventDefault(); doAction('fullscreen'); return; }
      if (ctrl && e.key === '/') { e.preventDefault(); toggleComment(); return; }
      if (ctrl && (e.key === '=' || e.key === '+')) { e.preventDefault(); applyCodeFont(state.codeFS + 1); return; }
      if (ctrl && (e.key === '-' || e.key === '_')) { e.preventDefault(); applyCodeFont(state.codeFS - 1); return; }
      if (ctrl && e.key === '0') { e.preventDefault(); applyCodeFont(CODE_FS_DEFAULT); return; }
      if (e.key === 'Escape') { closeMenus(); closeApiModal(); }
    });

    // 底部 tab
    var btabs = document.querySelectorAll('.btab');
    for (var i = 0; i < btabs.length; i++) {
      btabs[i].addEventListener('click', function () {
        showTab(this.getAttribute('data-btab'));
      });
    }

    // 教学面板 tab
    var ttabs = document.querySelectorAll('.ttab');
    for (var j = 0; j < ttabs.length; j++) {
      ttabs[j].addEventListener('click', function () {
        setTTab(this.getAttribute('data-ttab'));
      });
    }

    // 教学面板内容交互（事件委托）
    $('teachBody').addEventListener('click', function (e) {
      // 练习里的按钮必须最先处理：它们在 .ex-item 里面，
      // 晚一步就会被"点整行 = 打勾"的分支吃掉
      var exa = e.target.closest('[data-exa]');
      if (exa) {
        var spec = String(exa.getAttribute('data-exa')).split(':');
        exAction(spec[0], spec.slice(1).join(':'));
        return;
      }

      var exEl = e.target.closest('.ex-item');
      // 点按钮区/展开区不算"打勾"
      if (exEl && !e.target.closest('.ex-act') && !e.target.closest('.ex-detail')) {
        var k = exEl.getAttribute('data-ex');
        state.exDone[k] = !state.exDone[k];
        saveState();
        renderTeach();
        return;
      }
      var stg = e.target.closest('[data-stage]');
      if (stg) {
        state.daily.stageIdx = parseInt(stg.getAttribute('data-stage'), 10) || 0;
        state.daily.date = '';
        state.daily.ids = [];
        buildDaily();
        state.quizView = 'daily';
        saveState();
        renderTeach();
        return;
      }
      var qv = e.target.closest('[data-qview]');
      if (qv) {
        state.quizView = qv.getAttribute('data-qview');
        saveState();
        renderTeach();
        return;
      }
      if (e.target.closest('[data-hint]')) {
        var hd = $('dlHint');
        if (hd) hd.style.display = hd.style.display === 'none' ? 'block' : 'none';
        return;
      }
      if (e.target.closest('[data-loadtask]')) {
        var tk = dailyTask();
        if (tk) {
          openFile('sandbox.c', tk.starter);
          refreshFileLabels();
          toast('起始代码已放进编辑器，补完空格再点「检查我的输出」');
        }
        return;
      }
      var rc = e.target.closest('[data-runcode]');
      if (rc) {
        var parts = String(rc.getAttribute('data-runcode')).split(':');
        var Ls = null;
        for (var li = 0; li < root.LESSONS.length; li++) {
          if (String(root.LESSONS[li].id) === parts[0]) { Ls = root.LESSONS[li]; break; }
        }
        var sec2 = Ls && Ls.sections[parseInt(parts[1], 10)];
        if (sec2 && sec2.ex && sec2.ex.code) {
          openFile('sandbox.c', sec2.ex.code);
          toast('例题已放进沙盒，Ctrl+F5 跑一下');
        }
        return;
      }
      if (e.target.closest('[data-clearmemo]')) {
        state.plan = [];
        state.profile = { weak: {} };
        saveState();
        renderChatMemo();
        toast('记忆清空了：学习计划和常错记录都清了，老师不会再主动提');
        return;
      }
      var px = e.target.closest('[data-planx]');
      if (px) {
        if (removePlanItem(px.getAttribute('data-planx'))) toast('已从学习计划移除');
        return;
      }
      if (e.target.closest('[data-mock-open]')) { openMockExam(); return; }
      var exd = e.target.closest('[data-examdoc]');
      if (exd) { openExamDoc(); return; }
      var exi = e.target.closest('[data-examimport]');
      if (exi) { if ($('examDocFile')) $('examDocFile').click(); return; }
      var exc = e.target.closest('[data-excheck]');
      if (exc) { checkExam(exc.getAttribute('data-excheck')); return; }
      var exa = e.target.closest('[data-exans]');
      if (exa) {
        var t0 = examTask(exa.getAttribute('data-exans'));
        if (t0) { examFill(t0.id, t0.answers); toast('答案填好了，点「判分」看看能不能跑通'); }
        return;
      }
      var exh = e.target.closest('[data-exhint]');
      if (exh) {
        var t1 = examTask(exh.getAttribute('data-exhint'));
        if (t1) toast(t1.hints.join('；'));
        return;
      }
      if (e.target.closest('[data-checktask]')) {
        checkDailyTask();
        return;
      }

      var tpl = e.target.closest('[data-tpl]');
      if (tpl) {
        var ti = parseInt(tpl.getAttribute('data-tpl'), 10);
        if (TEMPLATES[ti]) {
          openFile('sandbox.c', TEMPLATES[ti].code);
          refreshFileLabels();
          toast('已载入「' + TEMPLATES[ti].name + '」，Ctrl+F5 跑跑看');
        }
        return;
      }
      var snl = e.target.closest('[data-snload]');
      if (snl) {
        var sid = snl.getAttribute('data-snload');
        for (var si = 0; si < state.snippets.length; si++) {
          if (state.snippets[si].id === sid) {
            openFile('sandbox.c', state.snippets[si].code);
            refreshFileLabels();
            toast('已载入「' + state.snippets[si].name + '」');
            break;
          }
        }
        return;
      }
      var sne = e.target.closest('[data-snexp]');
      if (sne) {
        var sid2 = sne.getAttribute('data-snexp');
        for (var sj = 0; sj < state.snippets.length; sj++) {
          if (state.snippets[sj].id === sid2) {
            exportText(state.snippets[sj].name.replace(/[\\/:*?"<>|]/g, '_') + '.c', state.snippets[sj].code);
            break;
          }
        }
        return;
      }
      var snd = e.target.closest('[data-sndel]');
      if (snd) {
        var sid3 = snd.getAttribute('data-sndel');
        state.snippets = state.snippets.filter(function (x) { return x.id !== sid3; });
        saveState();
        renderSandbox();
        return;
      }

      var qf = e.target.closest('[data-qf]');
      if (qf) {
        var f = qf.getAttribute('data-qf');
        if (f === 'random') {
          var all = allQuiz();
          var pool = all.filter(function (x) { return state.quiz.answers[x.id] === undefined; });
          if (pool.length < 10) pool = all.slice();
          for (var i2 = pool.length - 1; i2 > 0; i2--) {
            var j2 = Math.floor(Math.random() * (i2 + 1));
            var t2 = pool[i2]; pool[i2] = pool[j2]; pool[j2] = t2;
          }
          state.quiz.random = pool.slice(0, 10).map(function (x) { return x.id; });
        }
        state.quiz.filter = f;
        saveState();
        renderTeach();
        return;
      }

      var opt = e.target.closest('.qopt');
      if (opt) {
        var card = opt.closest('.qcard');
        var qid = card.getAttribute('data-qid');
        var oi = parseInt(opt.getAttribute('data-opt'), 10);
        if (state.quiz.answers[qid] !== undefined) return;
        var poolAll = allQuiz();
        var qq = null;
        for (var m = 0; m < poolAll.length; m++) {
          if (poolAll[m].id === qid) { qq = poolAll[m]; break; }
        }
        if (!qq) return;
        state.quiz.answers[qid] = oi;
        if (oi !== qq.answer) recordWeak(qq.cat);
        saveState();

        var opts2 = card.querySelectorAll('.qopt');
        for (var n = 0; n < opts2.length; n++) {
          opts2[n].classList.remove('right', 'wrong');
          if (n === qq.answer) opts2[n].classList.add('right');
          else if (n === oi) opts2[n].classList.add('wrong');
        }
        var exp = card.querySelector('.qexp');
        if (exp) {
          exp.classList.add('show');
          exp.innerHTML = (oi === qq.answer ? '<b>对。</b> ' :
            '<b>不对，正确答案是 ' + String.fromCharCode(65 + qq.answer) + '。</b> ') + esc(qq.explain);
        }
        var c2 = quizCounts();
        var rate2 = c2.answered ? Math.round(c2.right / c2.answered * 100) : 0;
        var stat = document.querySelector('.qz-stat');
        if (stat) {
          stat.innerHTML = '共 <b>' + c2.total + '</b> 题 · 已答 <b>' + c2.answered +
            '</b> · 正确率 <b>' + rate2 + '%</b>';
        }
        var wf = document.querySelector('[data-qf="wrong"]');
        if (wf) wf.textContent = '错题本 (' + c2.wrong.length + ')';
        if (state.quizView !== 'bank') {
          refreshDailyProgressUI();
          markDailyDone();
        }
        return;
      }

      var ld = e.target.closest('[data-fold]');
      if (ld && !e.target.closest('[data-goto]')) {
        var lk = ld.getAttribute('data-fold');
        state.mapOpen[lk] = !state.mapOpen[lk];
        renderTeach();
        return;
      }

      var mt = e.target.closest('[data-map]');
      if (mt) {
        state.lessonMap = !state.lessonMap;
        renderTeach();
        return;
      }

      var gl = e.target.closest('[data-goto]');
      if (gl) {
        state.lessonMap = false;
        loadLesson(parseInt(gl.getAttribute('data-goto'), 10));
        return;
      }

      // 错误列表跳转
      var jump = e.target.closest('[data-jump]');
      if (jump) {
        var ln = parseInt(jump.getAttribute('data-jump'), 10);
        var cl = parseInt(jump.getAttribute('data-col'), 10);
        jumpTo(ln, cl);
      }
    });

    $('bankList').addEventListener('click', function (e) {
      var t = e.target;
      var more = t.closest ? t.closest('[data-more]') : null;
      if (more) {
        var mid = more.getAttribute('data-more');
        state.bank.limit = state.bank.limit || {};
        state.bank.limit[mid] = bankLimit(mid) + 150;
        renderBank();
        return;
      }
      var fold = t.closest ? t.closest('[data-fold]') : null;
      if (fold) {
        var id = fold.getAttribute('data-fold');
        state.bank.open[id] = !state.bank.open[id];
        saveState();
        renderBank();
        return;
      }
      var ck = t.closest ? t.closest('[data-done]') : null;
      if (ck) { toggleBankDone(ck.getAttribute('data-done')); return; }
      var wr = t.closest ? t.closest('[data-write]') : null;
      if (wr) {
        var pid = wr.getAttribute('data-write');
        var nm = '';
        var d = bankData();
        for (var i = 0; i < d.chapters.length; i++) {
          for (var j = 0; j < d.chapters[i].problems.length; j++) {
            if (d.chapters[i].problems[j].pid === pid) nm = d.chapters[i].problems[j].name;
          }
        }
        for (var a = 0; a < d.advanced.length; a++) {
          for (var b2 = 0; b2 < d.advanced[a].problems.length; b2++) {
            if (d.advanced[a].problems[b2].pid === pid) nm = d.advanced[a].problems[b2].name;
          }
        }
        setCode(bankTemplate(pid, nm));
        toast('已经开了模板，去洛谷看题面吧');
        return;
      }
      var op = t.closest ? t.closest('[data-open]') : null;
      if (op) { openInLuogu(op.getAttribute('data-open')); return; }
    });

    $('paneFiles').addEventListener('click', function (e) {
      var ex = e.target.closest('[data-exp]');
      if (ex) { exportDiskFile(ex.getAttribute('data-exp')); return; }
      var dl = e.target.closest('[data-del]');
      if (dl) {
        delete state.vdisk[dl.getAttribute('data-del')];
        saveState();
        renderFiles();
        return;
      }
      if (e.target.closest('[data-clear-disk]')) {
        state.vdisk = {};
        saveState();
        renderFiles();
        toast('磁盘已清空');
      }
    });

    $('paneErr').addEventListener('click', function (e) {
      var ask = e.target.closest ? e.target.closest('[data-ask]') : null;
      if (ask) {
        setTTab('teacher');
        askTeacher(ask.getAttribute('data-ask'), '');
        return;
      }
      var j = e.target.closest('[data-jump]');
      if (j) jumpTo(parseInt(j.getAttribute('data-jump'), 10));
    });

    $('cwClose').addEventListener('click', function () {
      $('consoleWin').classList.remove('show');
    });
    $('cwRun').addEventListener('click', run);
    $('cwInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') run();
    });

    $('btnClose').addEventListener('click', function () {
      toast('这是网页，直接关标签页就行');
    });

    initMenus();
    initAskModal();
    initContextMenu();
    initConsoleWindow();
    initApiModal();
    state.apiCfg = loadApiCfg();
    loadLesson(state.lessonId || 1);

    // 首次进入给一句引导
    setTimeout(function () {
      toast('按 Ctrl+F5 运行左边的代码，右边看讲解');
    }, 600);

    // 调试用：?autorun 打开就直接跑一次（截图/自测时方便）
    if (typeof location !== 'undefined' && /[?&#]autorun/.test(location.href)) {
      setTimeout(run, 300);
    }
  }

  function jumpTo(line, col) {
    var v = codeEl.value;
    var lines = v.split('\n');
    var pos = 0;
    for (var i = 0; i < line - 1 && i < lines.length; i++) pos += lines[i].length + 1;
    if (col > 0) pos += col - 1;
    codeEl.focus();
    codeEl.setSelectionRange(pos, pos);
    var lh = codeLH();
    codeEl.scrollTop = Math.max(0, (line - 4) * lh);
    syncScroll();
    updatePos();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})(typeof window !== 'undefined' ? window : globalThis);
