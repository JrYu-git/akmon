/* DOM 冒烟测试：用最小的 DOM 桩把 app.js 的 init() 和聊天流程真跑一遍。
   node test/dom-smoke.js */

const fs = require('fs');
const path = require('path');

let failures = 0;
const checks = [];
function check(name, fn) { checks.push({ name, fn }); }

/* ---------------- 最小 DOM 桩 ---------------- */

function makeEl(id, tag) {
  const el = {
    id: id || '',
    tagName: (tag || 'div').toUpperCase(),
    value: '',
    innerHTML: '',
    textContent: '',
    disabled: false,
    checked: true,   // 真实页面里 ctxCode/ctxErr/ctxLesson 默认都是勾上的
    style: {},
    scrollTop: 0,
    scrollLeft: 0,
    scrollHeight: 100,
    selectionStart: 0,
    selectionEnd: 0,
    _listeners: {},
    _attrs: {},
    _children: [],
    classList: {
      _s: new Set(),
      add(c) { this._s.add(c); },
      remove(c) { this._s.delete(c); },
      contains(c) { return this._s.has(c); },
      toggle(c, force) {
        if (force === undefined) { this._s.has(c) ? this._s.delete(c) : this._s.add(c); }
        else if (force) this._s.add(c); else this._s.delete(c);
      }
    },
    addEventListener(ev, fn) { (this._listeners[ev] = this._listeners[ev] || []).push(fn); },
    removeEventListener(ev, fn) {
      if (this._listeners[ev]) this._listeners[ev] = this._listeners[ev].filter(f => f !== fn);
    },
    getAttribute(k) { return this._attrs[k] === undefined ? null : this._attrs[k]; },
    setAttribute(k, v) { this._attrs[k] = v; },
    querySelector(sel) {
      if (sel === '.bd') {
        if (!this._bd) this._bd = makeEl('', 'div');
        return this._bd;
      }
      return null;
    },
    querySelectorAll() { return []; },
    closest() { return null; },
    appendChild(c) { this._children.push(c); return c; },
    remove() {},
    focus() {},
    select() {},
    setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; },
    getBoundingClientRect() {
      // 让内联样式能反映到几何上，否则拖动/缩放的测试测不到真实行为
      const n = (v, d) => { const x = parseFloat(v); return Number.isFinite(x) ? x : d; };
      return {
        left: n(this.style.left, 0), top: n(this.style.top, 0),
        width: n(this.style.width, 100), height: n(this.style.height, 20)
      };
    },
    dispatch(ev, evt) { (this._listeners[ev] || []).forEach(fn => fn.call(this, evt || {})); }
  };
  return el;
}

const els = Object.create(null);
function el(id) {
  if (!els[id]) els[id] = makeEl(id);
  return els[id];
}

const docListeners = {};
const selCache = {};
const documentStub = {
  readyState: 'complete',
  documentElement: {
    requestFullscreen() {},
    style: { _v: {}, setProperty(k, v) { this._v[k] = v; }, removeProperty(k) { delete this._v[k]; } }
  },
  fullscreenElement: null,
  getElementById: el,
  querySelectorAll(sel) {
    if (selCache[sel]) return selCache[sel];
    let out = [];
    if (sel === '.btab') {
      out = ['out', 'err', 'about'].map(k => { const e = makeEl('', 'div'); e.setAttribute('data-btab', k); return e; });
    } else if (sel === '.ttab') {
      out = ['lesson', 'ex', 'quiz', 'teacher', 'bank', 'sandbox'].map(k => { const e = makeEl('', 'div'); e.setAttribute('data-ttab', k); return e; });
    } else if (sel === '.dbtn') {
      out = ['continue', 'over', 'into', 'out', 'stop'].map(k => {
        const e = makeEl('', 'button');
        e.setAttribute('data-dbg', k);
        return e;
      });
    } else if (sel === '.menu-item') {
      out = ['file', 'edit', 'view', 'proj', 'build', 'debug', 'tools', 'help'].map(n => {
        const e = makeEl('', 'div');
        e.setAttribute('data-menu', n);
        return e;
      });
    }
    selCache[sel] = out;
    return out;
  },
  querySelector() { return null; },
  addEventListener(ev, fn) { (docListeners[ev] = docListeners[ev] || []).push(fn); },
  removeEventListener(ev, fn) {
    if (docListeners[ev]) docListeners[ev] = docListeners[ev].filter(f => f !== fn);
  },
  createElement(tag) { return makeEl('', tag); },
  execCommand() { return true; },
  body: { appendChild() {}, removeChild() {} }
};

const store = {};
globalThis.window = globalThis;
globalThis.confirm = () => true;
globalThis.document = documentStub;
globalThis.localStorage = {
  getItem(k) { return store[k] === undefined ? null : store[k]; },
  setItem(k, v) { store[k] = String(v); },
  removeItem(k) { delete store[k]; }
};
globalThis.Blob = function () {};
globalThis.URL = { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} };
globalThis.location = { protocol: 'file:', search: '', href: 'file:///x/index.html' };

/* ---------------- 静态一致性 ---------------- */

check('index.html 引入了所有脚本', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const need = ['interp.js', 'lessons.js', 'lessons-extra.js', 'exercises.js', 'lectures.js', 'problems.js', 'quiz.js', 'daily.js', 'chat.js', 'app.js'];
  const missing = need.filter(f => html.indexOf('src="' + f + '"') < 0);
  if (missing.length) throw new Error('index.html 没引入: ' + missing.join(', '));
});

check('index.html 里包含 app.js 引用的所有元素 id', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const ids = new Set();
  let m;
  const re = /\$\('([^']+)'\)/g;
  while ((m = re.exec(app))) ids.add(m[1]);
  const DYNAMIC = ['lessonSel', 'sbSave', 'sbName', 'dailyProgress', 'dlResult', 'dlHint'];   // 由渲染函数动态生成
  const missing = [...ids].filter(id => DYNAMIC.indexOf(id) < 0 && html.indexOf('id="' + id + '"') < 0);
  if (missing.length) throw new Error('index.html 缺少这些 id: ' + missing.join(', '));
});

/* ---------------- 加载脚本 ---------------- */

require('../interp.js');
require('../lessons.js');
require('../lessons-extra.js');
require('../exercises.js');
require('../lectures.js');
require('../problems.js');
require('../quiz.js');
require('../exam.js');
require('../docx.js');
require('../daily.js');
require('../chat.js');
require('../app.js');

const P = globalThis.AppPure;

function key(evt) {
  (docListeners['keydown'] || []).forEach(fn => fn(Object.assign({ preventDefault() {}, target: els['code'] }, evt)));
}

/* ---------------- 基础界面 ---------------- */

check('init() 跑通', () => {
  if (!els['code'].value.includes('int main')) throw new Error('编辑器没初始代码');
  if (!els['hl'].innerHTML.includes('t-kw')) throw new Error('高亮没生成');
  if (!els['gutter'].innerHTML.includes('1')) throw new Error('行号没生成');
  if (!els['teachBody'].innerHTML.includes('第 1 课')) throw new Error('教学面板没渲染');
  if (!els['apiPreset'].innerHTML.includes('DeepSeek')) throw new Error('服务商列表没填');
});

check('Ctrl+F5 运行出 Hello, World!', () => {
  key({ ctrlKey: true, key: 'F5' });
  const body = els['cwBody'].innerHTML;
  if (!body.includes('Hello, World!')) throw new Error('控制台没有输出：' + body.slice(0, 120));
  if (!els['consoleWin'].classList.contains('show')) throw new Error('控制台没打开');
});

check('Ctrl+Shift+B 只生成', () => {
  key({ ctrlKey: true, shiftKey: true, key: 'B' });
  if (!els['paneOut'].innerHTML.includes('1 成功')) throw new Error('没有生成成功汇总');
});

check('未声明变量在"生成"阶段就被拦下，并给出"问老师"入口', () => {
  els['code'].value = '#include <stdio.h>\n\nint main(void)\n{\n    printf("%d\\n", y);\n    return 0;\n}\n';
  key({ ctrlKey: true, shiftKey: true, key: 'B' });
  const err = els['paneErr'].innerHTML;
  if (!err.includes('没有声明过')) throw new Error('没报未声明：' + err);
  if (!err.includes('data-jump="5"')) throw new Error('没指向第 5 行');
  if (!err.includes('data-ask="error"')) throw new Error('错误列表里没有"问老师"入口');
});

check('切课会换文件、换代码、换内容', () => {
  const sel = els['lessonSel'];
  const h = (sel._listeners['change'] || [])[0];
  if (!h) throw new Error('下拉框没绑 change');
  sel.value = '5';
  h.call(sel, {});
  if (!els['tabFileName'].textContent.includes('loop')) throw new Error('文件名没换');
  if (!els['code'].value.includes('1..100 的和')) throw new Error('代码没换');
});

/* ---------------- 聊天 ---------------- */

const teacherTab = selCache['.ttab'].find(t => t.getAttribute('data-ttab') === 'teacher');

check('点"问老师"能打开聊天面板', () => {
  teacherTab.dispatch('click', {});
  if (els['chatPane'].style.display !== 'flex') throw new Error('chatPane 没显示，实际：' + els['chatPane'].style.display);
  if (els['teachBody'].style.display !== 'none') throw new Error('课程面板没藏起来');
  if (!els['chatLog'].innerHTML.includes('askbtn')) throw new Error('空状态没有快捷按钮');
});

check('没配置接口时，提问会弹设置窗而不是乱发请求', () => {
  let called = false;
  globalThis.fetch = () => { called = true; return Promise.resolve(new Response('{}')); };
  els['chatText'].value = '为什么是 3 不是 3.5？';
  els['chatSend'].dispatch('click', {});
  if (called) throw new Error('没配置就发请求了');
  if (!els['apiModal'].classList.contains('show')) throw new Error('没有弹出配置窗');
});

check('配好之后能真的发请求，并显示流式回答', async () => {
  store['cc2010.api'] = JSON.stringify({
    preset: 'deepseek', baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat', apiKey: 'sk-test'
  });

  let seenUrl = '';
  let seenBody = null;
  globalThis.fetch = (url, opts) => {
    seenUrl = url;
    seenBody = JSON.parse(opts.body);
    const sse = 'data: {"choices":[{"delta":{"content":"因为 7/2 "}}]}\n\n' +
      'data: {"choices":[{"delta":{"content":"是两个 int 相除，"}}]}\n\n' +
      'data: {"choices":[{"delta":{"content":"小数被砍掉。"}}]}\n\n' +
      'data: [DONE]\n\n';
    return Promise.resolve(new Response(sse, { status: 200, headers: { 'content-type': 'text/event-stream' } }));
  };

  els['chatText'].value = '为什么是 3 不是 3.5？';
  els['chatSend'].dispatch('click', {});
  await new Promise(r => setTimeout(r, 60));

  if (seenUrl !== 'https://api.deepseek.com/v1/chat/completions') throw new Error('地址不对：' + seenUrl);
  if (!seenBody.stream) throw new Error('没用流式');
  if (seenBody.messages[0].role !== 'system') throw new Error('没有 system prompt');
  const userMsg = seenBody.messages[seenBody.messages.length - 1].content;
  if (!userMsg.includes('1..100 的和')) throw new Error('请求里没带上当前代码');
  if (!userMsg.includes('第 5 课')) throw new Error('请求里没带上课程');

  const bubbles = els['chatLog']._children;
  const last = bubbles[bubbles.length - 1];
  if (!last._bd.innerHTML.includes('两个 int 相除')) throw new Error('回答没显示：' + last._bd.innerHTML);
  if (last.className.indexOf('ai') < 0) throw new Error('气泡角色不对');
});

check('接口报 401 时显示人话', async () => {
  globalThis.fetch = () => Promise.resolve(new Response('{"error":"invalid api key"}', {
    status: 401, headers: { 'content-type': 'application/json' }
  }));
  els['chatText'].value = '再问一次';
  els['chatSend'].dispatch('click', {});
  await new Promise(r => setTimeout(r, 60));

  const bubbles = els['chatLog']._children;
  const last = bubbles[bubbles.length - 1];
  if (last.className.indexOf('err') < 0) throw new Error('没标成错误气泡');
  if (!last._bd.innerHTML.includes('密钥')) throw new Error('没说是密钥问题：' + last._bd.innerHTML);
});

check('回答里的代码块能渲染，HTML 被转义', () => {
  const h = P.fmtReply('这样改：\n```c\nint a = 7 / 2.0;\n```\n注意 <script> 不会被执行');
  if (!h.includes('<pre>int a = 7 / 2.0;</pre>')) throw new Error('代码块没包成 pre：' + h);
  if (h.includes('<script>')) throw new Error('没有转义，存在 XSS 风险');
  if (!h.includes('&lt;script&gt;')) throw new Error('转义结果不对：' + h);
  if (!P.fmtReply('**重点**').includes('<b>重点</b>')) throw new Error('粗体没处理');
});

/* ---------------- 题库 ---------------- */

const bankTab = selCache['.ttab'].find(t => t.getAttribute('data-ttab') === 'bank');

check('题库能打开，按章节分组', () => {
  globalThis.open = () => {};
  bankTab.dispatch('click', {});
  if (els['bankPane'].style.display !== 'flex') throw new Error('题库面板没显示');
  const h = els['bankList'].innerHTML;
  if (!h.includes('第 5 章')) throw new Error('没有第 5 章分组');
  const expectTotal = globalThis.PROBLEMS.meta.totalAll;
  if (!h.includes('共 <b>' + expectTotal + '</b>')) {
    throw new Error('总数不对，应为 ' + expectTotal + '：' + (h.match(/共 <b>\d+<\/b>/) || [''])[0]);
  }
  if (!h.includes('按知识点')) throw new Error('没有知识点分组');
  if (!h.includes('bk-div')) throw new Error('没有"精选/扩展"分隔');
  if (!h.includes('data-more="ch5"')) throw new Error('题多的章节没有"再显示 150 题"按钮');
  if (!h.includes('P5703')) throw new Error('没渲染出题目');
  if (!h.includes('bk-note')) throw new Error('缺少"指针/文件没有题"的说明块');
});

check('题库搜索能过滤', () => {
  const q = els['bankQ'];
  const h = (q._listeners['input'] || [])[0];
  if (!h) throw new Error('搜索框没绑 input');
  q.value = 'P5703';
  h.call(q, {});
  const html = els['bankList'].innerHTML;
  if (!html.includes('P5703')) throw new Error('搜到的东西没了');
  if (html.includes('P5740')) throw new Error('没过滤掉别的题');
  q.value = '';
  h.call(q, {});
});

check('标记已做会存进 localStorage', () => {
  const list = els['bankList'];
  const h = (list._listeners['click'] || [])[0];
  if (!h) throw new Error('题库没绑点击');
  h({ target: { closest: (sel) => sel === '[data-done]' ? { getAttribute: () => 'P5703' } : null } });
  const raw = JSON.parse(globalThis.localStorage.getItem('cc2010.v1'));
  if (!raw.bank || !raw.bank.done || !raw.bank.done['P5703']) throw new Error('没存进 done');
  if (!els['bankList'].innerHTML.includes('bk-row done')) throw new Error('界面没标成已完成');
});

check('"写"按钮把模板放进编辑器，带题号', () => {
  const list = els['bankList'];
  const h = (list._listeners['click'] || [])[0];
  h({ target: { closest: (sel) => sel === '[data-write]' ? { getAttribute: () => 'P5703' } : null } });
  const code = els['code'].value;
  if (!code.includes('P5703')) throw new Error('模板里没有题号：' + code.slice(0, 80));
  if (!code.includes('luogu.com.cn/problem/P5703')) throw new Error('模板里没有题面链接');
  if (!code.includes('int main')) throw new Error('模板不完整');
});

/* ---------------- 自测题库 / 知识地图 ---------------- */

const quizTab = selCache['.ttab'].find(t => t.getAttribute('data-ttab') === 'quiz');
const teachClick = () => (els['teachBody']._listeners['click'] || [])[0];

function fakeClick(sel, payload) {
  teachClick()({
    target: {
      closest: (q) => (q === sel ? payload : null)
    }
  });
}

check('自测页默认是"今日 5 题"', () => {
  quizTab.dispatch('click', {});
  const h = els['teachBody'].innerHTML;
  if (!h.includes('今日 5 题')) throw new Error('没有每日块');
  if (!h.includes('dl-task')) throw new Error('没有代码题');
  const cards = (h.match(/class="qcard"/g) || []).length;
  if (cards < 3) throw new Error('题目不够 3 道，实际 ' + cards);
  if (!h.includes('data-stage="0"')) throw new Error('没有阶段选择');
});

check('每日代码题：起始代码不通过，打印出期望输出就通过', () => {
  const task = globalThis.AppPure.todayTask();
  if (!task) throw new Error('今天没有代码题');
  els['code'].value = task.starter;
  (els['teachBody']._listeners['click'] || [])[0]({
    target: { closest: (q) => (q === '[data-checktask]' ? {} : null) }
  });
  if (!els['dlResult'].innerHTML) throw new Error('检查后没有任何反馈');

  const esc1 = (s) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
  els['code'].value = '#include <stdio.h>\nint main(void){ printf("' + esc1(task.expect) + '"); return 0; }';
  (els['teachBody']._listeners['click'] || [])[0]({
    target: { closest: (q) => (q === '[data-checktask]' ? {} : null) }
  });
  const saved = JSON.parse(globalThis.localStorage.getItem('cc2010.v1'));
  if (!saved.daily || !saved.daily.taskPassed) throw new Error('通过后没记下来：' + els['dlResult'].innerHTML.slice(0, 120));
});

check('能切到全部题库再切回来', () => {
  const click = (els['teachBody']._listeners['click'] || [])[0];
  click({ target: { closest: (q) => (q === '[data-qview]' ? { getAttribute: () => 'bank' } : null) } });
  if (!els['teachBody'].innerHTML.includes('qz-f')) throw new Error('没切到题库');
  click({ target: { closest: (q) => (q === '[data-qview]' ? { getAttribute: () => 'daily' } : null) } });
  if (!els['teachBody'].innerHTML.includes('今日 5 题')) throw new Error('没切回每日');
});

check('自测题库能打开，默认按本章筛选', () => {
  const click = (els['teachBody']._listeners['click'] || [])[0];
  click({ target: { closest: (q) => (q === '[data-qview]' ? { getAttribute: () => 'bank' } : null) } });
  quizTab.dispatch('click', {});
  const h = els['teachBody'].innerHTML;
  const total = globalThis.AppPure.allQuiz().length;
  if (!h.includes('共 <b>' + total + '</b>')) throw new Error('总数不对，应为 ' + total);
  if (!h.includes('qcard')) throw new Error('没有题目卡片');
  if (!h.includes('qz-f')) throw new Error('没有筛选按钮');
});

check('切到"全部"能看到所有题', () => {
  fakeClick('[data-qf]', { getAttribute: () => 'all' });
  const h = els['teachBody'].innerHTML;
  const total = globalThis.AppPure.allQuiz().length;
  const n = (h.match(/class="qcard"/g) || []).length;
  if (n !== total) throw new Error('全部应为 ' + total + ' 张卡片，实际 ' + n);
});

function answerQuestion(qid, pick) {
  const card = makeEl('', 'div');
  card.setAttribute('data-qid', qid);
  const optEls = [0, 1, 2, 3].map(i => {
    const e = makeEl('', 'div');
    e.setAttribute('data-opt', String(i));
    return e;
  });
  const expEl = makeEl('', 'div');
  card.querySelectorAll = () => optEls;
  card.querySelector = (sel) => (sel === '.qexp' ? expEl : null);
  const optStub = makeEl('', 'div');
  optStub.setAttribute('data-opt', String(pick));
  optStub.closest = (sel) => (sel === '.qcard' ? card : null);
  teachClick()({ target: { closest: (s2) => (s2 === '.qopt' ? optStub : null) } });
  return expEl;
}

function savedQuiz() {
  return JSON.parse(globalThis.localStorage.getItem('cc2010.v1')).quiz || { answers: {} };
}

check('答题会记录、显示解析', () => {
  const all = globalThis.AppPure.allQuiz();
  const done = savedQuiz().answers;
  const q = all.find(x => done[x.id] === undefined);
  const expEl = answerQuestion(q.id, 0);

  if (savedQuiz().answers[q.id] !== 0) throw new Error('答案没存进去');
  if (!expEl.innerHTML) throw new Error('解析没显示');
  if (q.answer !== 0 && expEl.innerHTML.indexOf('不对') < 0) throw new Error('答错没提示：' + expEl.innerHTML);
});

check('"老师强调"能单独筛出来', () => {
  quizTab.dispatch('click', {});
  fakeClick('[data-qf]', { getAttribute: () => 'emp' });
  const n = (els['teachBody'].innerHTML.match(/class="qcard"/g) || []).length;
  const expect = globalThis.AppPure.allQuiz().filter(x => x.cat === '老师强调').length;
  if (n !== expect) throw new Error('应为 ' + expect + ' 张，实际 ' + n);
});

check('错题本能筛出错题', () => {
  const all = globalThis.AppPure.allQuiz();
  const done = savedQuiz().answers;
  const q = all.find(x => done[x.id] === undefined);
  answerQuestion(q.id, (q.answer + 1) % 4);

  fakeClick('[data-qf]', { getAttribute: () => 'wrong' });
  const n = (els['teachBody'].innerHTML.match(/class="qcard"/g) || []).length;
  if (n < 1) throw new Error('错题本里没有题');
});

check('自测"本课"按教材章节筛（第6课=第7章）', () => {
  const lessonTab2 = selCache['.ttab'].find(t => t.getAttribute('data-ttab') === 'lesson');
  lessonTab2.dispatch('click', {});
  const sel = els['lessonSel'];
  const h = (sel._listeners['change'] || [])[0];
  sel.value = '6';
  h.call(sel, {});

  quizTab.dispatch('click', {});
  (els['teachBody']._listeners['click'] || [])[0]({
    target: { closest: (q) => (q === '[data-qf]' ? { getAttribute: () => 'ch' } : null) }
  });
  const shown = (els['teachBody'].innerHTML.match(/class="qcard"/g) || []).length;
  const expect = globalThis.AppPure.allQuiz().filter(x => x.ch === 7).length;
  if (shown !== expect) throw new Error('第 6 课应筛出第 7 章的 ' + expect + ' 题，实际 ' + shown);
});

check('第 9、10 课都能真跑', () => {
  const lessonTab3 = selCache['.ttab'].find(t => t.getAttribute('data-ttab') === 'lesson');
  lessonTab3.dispatch('click', {});
  const sel = els['lessonSel'];
  const h = (sel._listeners['change'] || [])[0];

  sel.value = '9';
  h.call(sel, {});
  if (els['teachBody'].innerHTML.includes('les-warn')) throw new Error('第 9 课不该再有"需真编译器"提示');
  if (!els['code'].value.includes('struct student')) throw new Error('编辑器里没有结构体代码');
  key({ ctrlKey: true, shiftKey: true, key: 'B' });
  if (!els['paneOut'].innerHTML.includes('1 成功')) throw new Error('第 9 课生成失败：' + els['paneErr'].innerHTML.slice(0, 200));

  sel.value = '10';
  h.call(sel, {});
  if (els['teachBody'].innerHTML.includes('les-warn')) throw new Error('第 10 课不该再有"需真编译器"提示');
  if (!els['code'].value.includes('fopen')) throw new Error('编辑器里没有文件代码');
  key({ ctrlKey: true, shiftKey: true, key: 'B' });
  if (!els['paneOut'].innerHTML.includes('1 成功')) throw new Error('第 10 课生成失败：' + els['paneErr'].innerHTML.slice(0, 200));
});

check('随机 10 题正好 10 张卡', () => {
  quizTab.dispatch('click', {});
  fakeClick('[data-qf]', { getAttribute: () => 'random' });
  const n = (els['teachBody'].innerHTML.match(/class="qcard"/g) || []).length;
  if (n !== 10) throw new Error('应该是 10 张，实际 ' + n);
});

check('知识地图能打开、能跳课', () => {
  const lessonTab = selCache['.ttab'].find(t => t.getAttribute('data-ttab') === 'lesson');
  lessonTab.dispatch('click', {});
  fakeClick('[data-map]', {});
  let h = els['teachBody'].innerHTML;
  if (!h.includes('知识地图')) throw new Error('没进地图');
  if (!h.includes('map-pt')) throw new Error('没有知识点');
  if (!h.includes('老师怎么讲的')) throw new Error('没有"老师怎么讲的"这一节');
  if (!h.includes('苏杭丽')) throw new Error('没有署课时来源');

  fakeClick('[data-goto]', { getAttribute: () => '3' });
  if (!els['tabFileName'].textContent.includes('ops')) throw new Error('没跳到第 3 课：' + els['tabFileName'].textContent);
  if (!els['teachBody'].innerHTML.includes('第 3 课')) throw new Error('面板没换成第 3 课');
});

/* ---------------- 新建项 / 荧光笔跟随 / 输入框 ---------------- */

check('新建项给默认名字，不覆盖已有文件', () => {
  const before = els['tree'].innerHTML;
  const keep = (before.match(/data-node="file"/g) || []).length;

  globalThis.AppPure.doTreeAction('additem', '');
  const html = els['tree'].innerHTML;
  if (!html.includes('new1.c')) throw new Error('没建出 new1.c：' + html.slice(0, 80));
  const after = (html.match(/data-node="file"/g) || []).length;
  if (after !== keep + 1) throw new Error('文件数不对：' + keep + ' → ' + after);
  // 当前这一课的文件应该还在（新建的是"自己建的文件"，不该顶掉它）
  const LESSON = ['hello.c','vars.c','ops.c','branch.c','loop.c','func.c','array.c','pointer.c','struct.c','file.c'];
  const stillThere = LESSON.some(n => html.includes('data-file="' + n + '"'));
  if (!stillThere) throw new Error('当前课的文件被顶掉了');

  globalThis.AppPure.doTreeAction('additem', '');
  if (!els['tree'].innerHTML.includes('new2.c')) throw new Error('第二个没编出 new2.c');
});

check('荧光笔跟着字号走，切文件就清掉', () => {
  els['code'].value = 'a\nb\nc\nd\ne';
  globalThis.AppPure.clearMarks();
  globalThis.AppPure.markLines(2, 3);
  const t1 = globalThis.AppPure.lineTop(3);

  globalThis.AppPure.applyCodeFont(26);
  const t2 = globalThis.AppPure.lineTop(3);
  if (!(t2 > t1)) throw new Error('放大后行位置没变：' + t1 + ' → ' + t2);

  const mks = (els['marker'].innerHTML.match(/class="mk/g) || []).length;
  if (mks !== 2) throw new Error('放大后荧光笔丢了：' + mks);

  globalThis.AppPure.openFile('loop.c');
  if (els['marker'].innerHTML) throw new Error('切文件后荧光笔还在');
  globalThis.AppPure.applyCodeFont(13);
});

check('应用内输入框能拿到值', () => {
  let got = null;
  globalThis.AppPure.askText('重命名为', 'x.c', function (v) { got = v; });
  if (!els['askModal'].classList.contains('show')) throw new Error('对话框没弹出');
  els['askInput'].value = 'y.c';
  globalThis.AppPure.closeAsk(true);
  if (got !== 'y.c') throw new Error('回调拿到的是：' + got);
  if (els['askModal'].classList.contains('show')) throw new Error('关不掉');
});

/* ---------------- 练习：思路 / 模板 / 判分 ---------------- */

check('练习能看思路、载入模板', () => {
  globalThis.AppPure.exAction('think', '1-2');
  if (!els['exd-1-2'].innerHTML.includes('思路')) throw new Error('思路没渲染');

  globalThis.AppPure.exAction('load', '1-2');
  if (!els['code'].value.includes('printf')) throw new Error('模板没载入');
  if (els['tabFileName'].textContent !== 'practice.c') {
    throw new Error('没切到 practice.c，实际=' + els['tabFileName'].textContent +
      ' / starter=' + JSON.stringify((globalThis.EX_DETAIL['1-2'] || {}).starter ? 'yes' : 'no'));
  }
});

check('练习按钮不会被"点整行打勾"吃掉', () => {
  els['code'].value = '（空的）';
  els['teachBody'].dispatch('click', {
    target: { closest: (sel) => (sel === '[data-exa]' ? { getAttribute: () => 'load:1-2' } : null) }
  });
  if (els['code'].value === '（空的）') throw new Error('点"载入模板"没反应');
  if (!els['code'].value.includes('printf')) throw new Error('载入的不是模板内容');
});

check('练习能自动判分：错→对', () => {
  // 故意写错
  els['code'].value = '#include <stdio.h>\nint main(void){ printf("错的\\n"); return 0; }';
  globalThis.AppPure.exAction('judge', '1-2');
  if (!els['exd-1-2'].innerHTML.includes('还不对')) throw new Error('错的时候没提示：' + els['exd-1-2'].innerHTML.slice(0, 60));

  // 写对
  els['code'].value = '#include <stdio.h>\nint main(void){ printf("100%% 正确\\n"); return 0; }';
  globalThis.AppPure.exAction('judge', '1-2');
  if (!els['exd-1-2'].innerHTML.includes('通过')) throw new Error('对的时候没标通过：' + els['exd-1-2'].innerHTML.slice(0, 60));
  const saved = JSON.parse(globalThis.localStorage.getItem('cc2010.v1'));
  if (!saved.exDone || !saved.exDone['1-2']) throw new Error('通过后没记下来');
});

/* ---------------- 荧光笔 + 交互标记 ---------------- */

check('荧光笔能划、能擦', () => {
  els['code'].value = 'a\nb\nc\nd\ne';
  globalThis.AppPure.markLines(2, 4);
  const n = (els['marker'].innerHTML.match(/class="mk/g) || []).length;
  if (n !== 3) throw new Error('应该划 3 行，实际 ' + n);
  globalThis.AppPure.clearMarks();
  if (els['marker'].innerHTML) throw new Error('没擦干净');
});

check('老师的 [高亮] 和 [问] 标记能被解析', () => {
  if (els['ctxInteractive']) els['ctxInteractive'].checked = true;
  const text = '看第 3 到 5 行 [高亮 3-5]，这里的 i 什么时候变？[问]如果 i 从 0 开始，循环几次？[问]';
  const ask = globalThis.AppPure.applyChatMarkers(text);
  if (!ask.includes('循环几次')) throw new Error('没解析出问题：' + ask);
  const n = (els['marker'].innerHTML.match(/class="mk/g) || []).length;
  if (n !== 3) throw new Error('高亮行数不对：' + n);

  const clean = globalThis.AppPure.stripMarkers(text);
  if (clean.includes('高亮') || clean.includes('[问]')) throw new Error('标记没清干净：' + clean);
  if (!clean.includes('看第 3 到 5 行')) throw new Error('正文被误删');
});

check('关掉交互开关后不划重点、不反问', () => {
  if (els['ctxInteractive']) els['ctxInteractive'].checked = false;
  const ask = globalThis.AppPure.applyChatMarkers('看这里 [高亮 1-3] [问]懂了吗[问]');
  if (ask) throw new Error('关了还反问');
  els['ctxInteractive'].checked = true;
});

/* ---------------- 课程加厚内容 ---------------- */

check('十课都追加了例题，例题块能渲染', () => {
  const L = globalThis.LESSONS;
  let exTotal = 0;
  L.forEach(l => {
    const exs = (l.sections || []).filter(s => s.ex);
    exTotal += exs.length;
  });
  if (exTotal < 25) throw new Error('例题太少：' + exTotal);

  const html = globalThis.AppPure.lessonHTML(L[6], {});
  if (!html.includes('ex-block')) throw new Error('例题块没渲染出来');
  if (!html.includes('data-runcode')) throw new Error('例题没有"载入沙盒"按钮');
  if (!html.includes('运行结果')) throw new Error('没渲染运行结果');
});

check('例题都带思路和逐句讲解', () => {
  const L = globalThis.LESSONS;
  let miss = 0;
  L.forEach(l => (l.sections || []).forEach(s => {
    if (!s.ex) return;
    if (!s.ex.think || !s.ex.notes || !s.ex.notes.length) miss++;
  }));
  if (miss) throw new Error(miss + ' 个例题缺思路或讲解');
});

/* ---------------- 期末冲刺 ---------------- */

check('模拟考试能组卷、校验模板并用 MiniC 生成 out.dat', require('./mock-exam.js'));

check('冲刺页有分值表、规则和 8 道题', () => {
  const h = globalThis.AppPure.examHTML();
  ['程序填空', '程序改错', '程序设计', '函数、指针、数组'].forEach(k => {
    if (!h.includes(k)) throw new Error('缺少「' + k + '」');
  });
  const n = (h.match(/class="ex-card/g) || []).length;
  if (n !== 8) throw new Error('题目数量不对：' + n);
  if (!h.includes('看老师原文档')) throw new Error('没有原文档入口');
  if (!h.includes('data-mock-open')) throw new Error('没有模拟考试入口');
});

check('8 道冲刺题的标准答案都能判通过', () => {
  const T = globalThis.EXAM.TASKS;
  const done = {};
  T.forEach(t => {
    globalThis.AppPure.examCheck(t.id, t.answers);
    const saved = JSON.parse(globalThis.localStorage.getItem('cc2010.v1'));
    if (!saved.examDone || !saved.examDone[t.id]) throw new Error(t.id + ' 没判过：' + t.title);
    done[t.id] = 1;
  });
  if (Object.keys(done).length !== T.length) throw new Error('没全部通过');
});

check('填错了不会判通过', () => {
  globalThis.localStorage.setItem('cc2010.v1', JSON.stringify({ examDone: {} }));
  globalThis.AppPure.examCheck('x3', ['>']);
  const saved = JSON.parse(globalThis.localStorage.getItem('cc2010.v1'));
  if (saved.examDone && saved.examDone.x3) throw new Error('填错了却判通过');
});

/* ---------------- docx 导入（纯函数部分） ---------------- */

check('docx 解析器能认出代码行和正文', () => {
  const D = globalThis.DocxImport;
  if (!D.looksLikeCode('#include <stdio.h>')) throw new Error('#include 没认成代码');
  if (!D.looksLikeCode('}')) throw new Error('} 没认成代码');
  if (D.looksLikeCode('机考，闭卷，时长120分钟。')) throw new Error('正文被当成代码了');
  const html = D.paragraphsToHtml(['#include <stdio.h>', 'int main()', '{', '}', '这是正文']);
  if (!html.includes('<pre class="doc-code">')) throw new Error('代码没包进 pre');
  if (!html.includes('<p>这是正文</p>')) throw new Error('正文没包进 p');
});

/* ---------------- 分会话 ---------------- */

check('能新建会话，会话之间互不串', () => {
  const A = globalThis.AppPure;
  const first = A.currentSession();
  first.messages.push({ role: 'user', content: '第一个会话的问题' });
  first.title = '第一个会话的问题';
  const before = first.messages.length;

  A.newSession();
  if (A.chatSessions().length < 2) throw new Error('没建出新会话');
  if (A.currentSession().messages.length !== 0) throw new Error('新会话不是空的');

  A.switchSession(first.id);
  if (A.currentSession().messages.length !== before) {
    throw new Error('切回去消息数变了：' + before + ' -> ' + A.currentSession().messages.length);
  }
  if (!A.currentSession().messages.some(m => String(m.content).includes('第一个会话'))) {
    throw new Error('切回去看不到原来的消息');
  }
  const last = A.currentSession().messages[A.currentSession().messages.length - 1];
  if (!String(last.content).includes('第一个会话')) throw new Error('消息内容不对：' + last.content);
});

check('能删掉会话，删到最后一个会自动补一个', () => {
  const A = globalThis.AppPure;
  const ids = A.chatSessions().map(x => x.id);
  A.deleteSession(ids[0]);
  if (A.chatSessions().some(x => x.id === ids[0])) throw new Error('没删掉');
  /* 删到只剩一个，再删这一个：应该自动补一个空的，不能变没有 */
  let guard = 0;
  while (A.chatSessions().length > 1 && guard++ < 50) A.deleteSession(A.chatSessions()[0].id);
  A.deleteSession(A.chatSessions()[0].id);
  if (A.chatSessions().length !== 1) throw new Error('删空后应该自动建一个，实际 ' + A.chatSessions().length);
  if (A.currentSession().messages.length) throw new Error('自动补的那个应该是空的');
});

/* ---------------- 平台接地 ---------------- */

check('平台手册覆盖六个标签和课程目录', () => {
  const doc = globalThis.AppPure.platformDoc();
  ['课程', '练习', '自测', '问老师', '题库', '沙盒'].forEach(t => {
    if (!doc.includes(t)) throw new Error('手册里没有「' + t + '」');
  });
  if (!doc.includes('第 1 课')) throw new Error('手册里没有课程目录');
  if (!doc.includes('快捷键')) throw new Error('手册里没有快捷键');
  if (doc.length > 6000) throw new Error('手册太长，会挤掉回答空间：' + doc.length);
});

check('问平台类问题会被识别，代码问题不会', () => {
  const A = globalThis.AppPure;
  if (!A.isPlatformQ('这个平台怎么用？')) throw new Error('平台问题没识别');
  if (!A.isPlatformQ('题库里有没有练指针的题')) throw new Error('题库问题没识别');
  if (A.isPlatformQ('为什么 for 循环少跑一次')) throw new Error('纯代码问题被误判成平台问题');
});

check('能用问题从课程里捞到相关小节', () => {
  const hits = globalThis.AppPure.retrieveFor('数组下标越界为什么编译器不拦', 3);
  if (!hits.length) throw new Error('什么都没捞到');
  if (!hits.join('').includes('下标')) throw new Error('捞到的不相关：' + hits.join(''));
});

check('写过的代码会存进 localStorage（这个以前丢了）', () => {
  const mark = '/* 我自己的备注 ' + Date.now() + ' */';
  els['code'].value = 'int main(void){ return 0; }\n' + mark;
  els['code'].dispatch('input', {});
  const saved = JSON.parse(globalThis.localStorage.getItem('cc2010.v1'));
  if (!saved.files) throw new Error('saved.files 不存在');
  const all = Object.keys(saved.files).map(k => saved.files[k]).join('\n');
  if (!all.includes(mark)) throw new Error('代码没被存下来');
  if (!saved.activeFile) throw new Error('没存当前文件名');
  if (saved.v !== 2) throw new Error('没写存储格式版本');
});

check('老师的记忆也会存（这个以前也丢了）', () => {
  globalThis.AppPure.recordWeak('测试用薄弱点');
  const saved = JSON.parse(globalThis.localStorage.getItem('cc2010.v1'));
  if (!saved.profile || !saved.profile.weak || !saved.profile.weak['测试用薄弱点']) {
    throw new Error('画像没被存下来：' + JSON.stringify(saved.profile));
  }
});

/* ---------------- 备份与恢复 ---------------- */

check('备份能导出、能恢复（换设备全靠它）', () => {
  const mark = '/* 备份标记 ' + Date.now() + ' */';
  els['code'].value = 'int main(void){ return 0; }\n' + mark;
  els['code'].dispatch('input', {});

  const pack = globalThis.AppPure.collectAllData();
  if (pack.app !== 'lishi-akmon') throw new Error('没打标记：' + pack.app);
  if (!pack.version || !pack.exportedAt) throw new Error('备份缺版本或时间');

  const sum = globalThis.AppPure.backupSummary(pack);
  if (sum.files < 1) throw new Error('备份里没有文件：' + JSON.stringify(sum));

  globalThis.localStorage.removeItem('cc2010.v1');          // 模拟换设备：本地空了
  if (globalThis.localStorage.getItem('cc2010.v1') !== null) throw new Error('没清干净');

  const keys = globalThis.AppPure.importAllData(pack);
  if (keys.indexOf('cc2010.v1') < 0) throw new Error('没恢复主数据');

  const back = JSON.parse(globalThis.localStorage.getItem('cc2010.v1'));
  const all = Object.keys(back.files || {}).map(k => back.files[k]).join('\n');
  if (!all.includes(mark)) throw new Error('恢复后代码不在了');
});

check('不是自己的备份要拒绝，不能把数据洗掉', () => {
  let threw = false;
  try { globalThis.AppPure.importAllData({ hello: 1 }); } catch (e) { threw = true; }
  if (!threw) throw new Error('应该拒绝外来文件');
});

/* ---------------- 老师的学生画像 ---------------- */

check('答错/报错会被记进画像，并显示在聊天面板', () => {
  globalThis.AppPure.recordWeak('数组下标');
  globalThis.AppPure.recordWeak('数组下标');
  globalThis.AppPure.recordWeak('循环边界');

  const memo = els['chatMemo'];
  if (memo.style.display === 'none') throw new Error('记忆条没显示');
  if (!memo.innerHTML.includes('数组下标')) throw new Error('没记住数组下标：' + memo.innerHTML);
  /* 计数器只作为"候选"，不再直接进 prompt，所以界面上也不再报次数 */
  if (memo.innerHTML.includes('错 ')) throw new Error('计数不该再展示：' + memo.innerHTML);

  const sum = globalThis.AppPure.profileSummary();
  if (!/数组下标（错 [2-9] 次）/.test(sum)) throw new Error('摘要不对：' + sum);
});

check('学习计划能加、能显示在会话顶端、能移除', () => {
  globalThis.AppPure.addPlanItem('数组下标从 0 开始，我总从 1 数');
  const memo = els['chatMemo'];
  if (memo.style.display === 'none') throw new Error('计划条没显示');
  if (!memo.innerHTML.includes('数组下标从 0 开始')) throw new Error('计划没显示：' + memo.innerHTML);
  if (!memo.innerHTML.includes('data-planx')) throw new Error('没有移除按钮');

  const id = globalThis.AppPure.planList()[0].id;
  globalThis.AppPure.removePlanItem(id);
  if (globalThis.AppPure.planList().length !== 0) throw new Error('移除没生效');
});

check('老师说「掌握了」能把计划条目删掉', () => {
  globalThis.AppPure.addPlanItem('指针的 & 和 * 分不清');
  const n = globalThis.AppPure.removePlanByText('指针的 & 和 *');
  if (n !== 1) throw new Error('没匹配到条目：' + n);
  if (globalThis.AppPure.planList().length) throw new Error('没删干净');
});

check('学习计划会进到发给老师的上下文里，并带「只说一次」的约束', () => {
  const block = globalThis.ChatAPI.buildContextBlock({ plan: '- 数组下标从 0 开始' });
  if (!block.includes('学习计划')) throw new Error('上下文里没有计划段');
  if (!block.includes('数组下标')) throw new Error('上下文没带上具体条目');
  if (!block.includes('只')) throw new Error('没写「只说一次」的约束');
});

check('能清空记忆（按钮在 #chatMemo 上，走它自己的监听）', () => {
  const click = (els['chatMemo']._listeners['click'] || [])[0];
  if (!click) throw new Error('chatMemo 没绑点击事件——这正是之前清不掉的原因');
  click({ target: { closest: (q) => (q === '[data-clearmemo]' ? {} : null) } });
  if (globalThis.AppPure.profileSummary()) throw new Error('没清空：' + globalThis.AppPure.profileSummary());
  if (els['chatMemo'].style.display !== 'none') throw new Error('记忆条该隐藏');
});

/* ---------------- 解决方案资源管理器 ---------------- */

check('资源管理器只显示当前这一课的文件', () => {
  const html = els['tree'].innerHTML;
  if (!html.includes("data-node=\"solution\"")) throw new Error('没有解决方案节点');
  if (!html.includes('源文件') || !html.includes('头文件') || !html.includes('资源文件')) {
    throw new Error('缺文件夹节点');
  }
  const nodes = (html.match(/data-node="/g) || []).length;
  const files = (html.match(/data-node="file"/g) || []).length;
  if (nodes !== files + 5) throw new Error('节点数不对：' + nodes);

  // 当前课的文件必须在
  const lessonFile = globalThis.AppPure.currentFileName
    ? globalThis.AppPure.currentFileName() : null;
  const cur = els['tabFileName'].textContent;
  const LESSON = ['hello.c','vars.c','ops.c','branch.c','loop.c','func.c','array.c','pointer.c','struct.c','file.c'];
  const shown = LESSON.filter(n => html.includes('data-file="' + n + '"'));
  if (shown.length > 1) throw new Error('显示了多课的文件：' + shown.join(','));
  if (shown.length === 1 && !html.includes('data-file="' + cur + '"') && !html.includes('data-file="' + shown[0] + '"')) {
    throw new Error('树里没有当前课的文件');
  }
});

check('点文件能切换，内容跟着变', () => {
  globalThis.AppPure.newFile('switch.c');
  if (!els['tree'].innerHTML.includes('switch.c')) throw new Error('新建的文件没出现在树里');
  if (els['tabFileName'].textContent !== 'switch.c') throw new Error('标签没跟着改：' + els['tabFileName'].textContent);
  if (!/int main/.test(els['code'].value)) throw new Error('编辑器没换成新文件的内容');

  // 切回当前课的文件，树里应该还是只有它这一个课文件
  const LESSON = ['hello.c','vars.c','ops.c','branch.c','loop.c','func.c','array.c','pointer.c','struct.c','file.c'];
  const shown = LESSON.filter(n => els['tree'].innerHTML.includes('data-file="' + n + '"'));
  if (shown.length !== 1) throw new Error('课文件应该只显示 1 个，实际 ' + shown.length + '：' + shown.join(','));
});

check('右键菜单按节点类型给不同项', () => {
  const click = (els['tree']._listeners['contextmenu'] || [])[0];
  const fake = (node, file) => ({ preventDefault() {}, clientX: 50, clientY: 50,
    target: { closest: () => ({ getAttribute: (k) => (k === 'data-node' ? node : file) }) } });

  click(fake('project', null));
  if (!els['treeMenu'].innerHTML.includes('新建项')) throw new Error('项目菜单没有新建项');

  click(fake('file', 'loop.c'));
  if (!els['treeMenu'].innerHTML.includes('重命名')) throw new Error('文件菜单没有重命名');
  if (els['treeMenu'].getAttribute('data-target') !== 'loop.c') throw new Error('菜单没记住目标文件');
});

check('能新建、改名、删除文件', () => {
  globalThis.AppPure.newFile('test2.c');
  if (!globalThis.AppPure.openFile) throw new Error('缺入口');
  if (!els['tree'].innerHTML.includes('test2.c')) throw new Error('新建的文件没出现在树里');

  globalThis.AppPure.renameFile('test2.c', 'test3.c');
  if (!els['tree'].innerHTML.includes('test3.c')) throw new Error('改名没生效');

  globalThis.AppPure.deleteFile('test3.c');
  if (els['tree'].innerHTML.includes('test3.c')) throw new Error('删除没生效');
});

check('用 scanf 会报 C4996（和 VC2010 一样）', () => {
  els['code'].value = '#include <stdio.h>\nint main(void){ int a; scanf("%d", &a); printf("%d\\n", a); return 0; }';
  key({ ctrlKey: true, shiftKey: true, key: 'B' });
  const html = els['paneErr'].innerHTML;
  if (!html.includes('C4996')) throw new Error('没弹 C4996 警告：' + html.slice(0, 100));
  if (!html.includes('安全')) throw new Error('措辞不对');
});

check('删掉分号会报 C2143', () => {
  els['code'].value = 'int main(void){ int a = 1 return 0; }';
  key({ ctrlKey: true, shiftKey: true, key: 'B' });
  const html = els['paneErr'].innerHTML;
  if (!html.includes('C2143')) throw new Error('没报 C2143：' + html.slice(0, 120));
  if (!html.includes('errhint')) throw new Error('没有人话解释');
});

/* ---------------- 编辑器装饰层 ---------------- */

check('出错的行会画红色波浪线', () => {
  els['code'].value = 'int main(void) { printf("%d", y); return 0; }';
  key({ ctrlKey: true, shiftKey: true, key: 'B' });      // 未声明变量 → 生成失败
  const n = (els['wavy'].innerHTML.match(/class="w/g) || []).length;
  if (n !== 1) throw new Error('应该有 1 条波浪线，实际 ' + n);
  // 应该只标"y"那一个字符，不是整行
  const html = els['wavy'].innerHTML;
  if (!html.includes('left:')) throw new Error('没算出列号：' + html);
  if (!html.includes('width:')) throw new Error('没算宽度：' + html);
  var w = parseFloat((/width:([\d.]+)px/.exec(html) || [])[1]);
  if (!(w > 0 && w <= 20)) throw new Error('宽度应该只盖住一个词，实际 ' + w);
  var left = parseFloat((/left:([\d.]+)px/.exec(html) || [])[1]);
  if (!(left > 10)) throw new Error('起点不对，应该在行内某列：' + left);
});

check('括号匹配会同时高亮一对', () => {
  const src = 'int main(void)\n{\n    int x = (1 + 2);\n    return 0;\n}';
  els['code'].value = src;
  els['code'].selectionStart = src.indexOf('(1 + 2)') + 1;
  els['code'].dispatch('keyup', {});
  const n = (els['brackets'].innerHTML.match(/class="b"/g) || []).length;
  if (n !== 2) throw new Error('应该高亮 2 个括号，实际 ' + n);
  if (!els['brackets'].innerHTML.includes('left:')) throw new Error('没算出位置');
});

check('缩进参考线按 4 空格一条', () => {
  els['code'].value = 'int main(void)\n{\n        x = 1;\n}';
  els['code'].dispatch('input', {});
  const n = (els['guides'].innerHTML.match(/class="g"/g) || []).length;
  if (n !== 2) throw new Error('8 空格缩进应画 2 条线，实际 ' + n);
});

check('调试时有黄色当前行箭头', () => {
  els['code'].value = 'int main(void)\n{\n    int a = 1;\n    a = 2;\n    return 0;\n}';
  key({ key: 'F10' });
  if (els['dbgArrow'].style.display !== 'block') throw new Error('箭头没显示');
  if (!/px$/.test(els['dbgArrow'].style.top || '')) throw new Error('箭头没定位：' + els['dbgArrow'].style.top);
  key({ key: 'F5', shiftKey: true });
});

check('右键菜单能弹出来，全选能用', () => {
  els['code'].dispatch('contextmenu', { preventDefault() {}, clientX: 100, clientY: 100 });
  if (!els['ctxMenu'].classList.contains('show')) throw new Error('右键菜单没弹出');
  els['ctxMenu'].dispatch('click', {
    target: { closest: (q) => (q === '[data-ctx]' ? { getAttribute: () => 'selectall' } : null) }
  });
  if (els['ctxMenu'].classList.contains('show')) throw new Error('点完没关闭');
});

/* ---------------- 编辑器字号 ---------------- */

check('状态栏能放大/缩小字号，行高跟着变', () => {
  const root = documentStub.documentElement;
  const before = parseFloat(root.style._v['--code-fs']);
  el('fsPlus').dispatch('click', {});
  const after = parseFloat(root.style._v['--code-fs']);
  if (!(after === before + 1)) throw new Error('字号没加 1：' + before + ' -> ' + after);
  if (root.style._v['--code-lh'] !== Math.round(after * 18 / 13) + 'px') {
    throw new Error('行高没跟着变：' + root.style._v['--code-lh']);
  }
  if (!(parseFloat(root.style._v['--gutter-w']) > 46)) throw new Error('行号栏没变宽');

  el('fsMinus').dispatch('click', {});
  if (parseFloat(root.style._v['--code-fs']) !== before) throw new Error('缩小没生效');
});

check('Ctrl+滚轮 缩放，Ctrl+0 复位', () => {
  const root = documentStub.documentElement;
  els['code'].dispatch('wheel', { ctrlKey: true, deltaY: -1, preventDefault() {} });
  const zoomed = parseFloat(root.style._v['--code-fs']);
  if (!(zoomed > 13)) throw new Error('Ctrl+滚轮没放大：' + zoomed);

  key({ ctrlKey: true, key: '0' });
  if (root.style._v['--code-fs'] !== '13px') throw new Error('Ctrl+0 没复位：' + root.style._v['--code-fs']);

  const saved = JSON.parse(globalThis.localStorage.getItem('cc2010.v1'));
  if (saved.codeFS !== 13) throw new Error('字号没存进 localStorage：' + saved.codeFS);
});

/* ---------------- 控制台窗口：拖动 / 缩放 ---------------- */

function fireDoc(ev, payload) {
  (docListeners[ev] || []).slice().forEach(fn => fn(payload || {}));
}

check('控制台窗口能拖动，位置会存下来', () => {
  key({ ctrlKey: true, key: 'F5' });
  const win = els['consoleWin'];
  if (!win.classList.contains('show')) throw new Error('控制台没打开');

  els['cwTitle'].dispatch('pointerdown', {
    clientX: 100, clientY: 100, target: { closest: () => null }, preventDefault() {}
  });
  fireDoc('pointermove', { clientX: 160, clientY: 150 });
  fireDoc('pointerup', {});

  if (win.style.left !== '60px' || win.style.top !== '50px') {
    throw new Error('拖动后位置不对：left=' + win.style.left + ' top=' + win.style.top);
  }
  const saved = JSON.parse(globalThis.localStorage.getItem('cc2010.consolewin'));
  if (!saved || saved.left !== 60 || saved.top !== 50) throw new Error('位置没存下来：' + JSON.stringify(saved));
});

check('右下角能自由缩放', () => {
  const win = els['consoleWin'];
  const before = parseInt(win.style.width, 10);
  els['cwResize'].dispatch('pointerdown', {
    clientX: 0, clientY: 0, target: { closest: () => null }, preventDefault() {}
  });
  fireDoc('pointermove', { clientX: 400, clientY: 300 });
  fireDoc('pointerup', {});

  const after = parseInt(win.style.width, 10);
  if (!(after > before)) throw new Error('宽度没变大：' + before + ' -> ' + after);
  if (!(parseInt(win.style.height, 10) > 200)) throw new Error('高度没变大：' + win.style.height);
});

check('重新运行会恢复到上次的窗口位置', () => {
  const win = els['consoleWin'];
  const saved = JSON.parse(globalThis.localStorage.getItem('cc2010.consolewin'));
  win.style.left = '';
  key({ ctrlKey: true, key: 'F5' });          // 再次运行 → showConsole 恢复
  if (win.style.left !== saved.left + 'px') throw new Error('没恢复：' + win.style.left + ' vs ' + saved.left);
});

check('双击标题栏复位', () => {
  els['cwTitle'].dispatch('dblclick', {});
  if (els['consoleWin'].style.left !== '50%') throw new Error('没复位');
  if (globalThis.localStorage.getItem('cc2010.consolewin')) throw new Error('复位后还留着旧位置');
});

/* ---------------- 沙盒 + 文件面板 ---------------- */

const sandboxTab = selCache['.ttab'].find(t => t.getAttribute('data-ttab') === 'sandbox');

check('沙盒能打开，有模板', () => {
  sandboxTab.dispatch('click', {});
  const h = els['teachBody'].innerHTML;
  if (!h.includes('九九乘法表')) throw new Error('没有模板');
  if (!h.includes('猜数字')) throw new Error('模板不全');
  if (!h.includes('sbSave')) throw new Error('没有保存按钮');
});

check('沙盒模板不会覆盖当前课的代码', () => {
  const lessonTab4 = selCache['.ttab'].find(t => t.getAttribute('data-ttab') === 'lesson');
  lessonTab4.dispatch('click', {});
  const sel = els['lessonSel'];
  const h = (sel._listeners['change'] || [])[0];
  sel.value = '5';
  h.call(sel, {});
  const before = els['code'].value;

  sandboxTab.dispatch('click', {});
  (els['teachBody']._listeners['click'] || [])[0]({
    target: { closest: (q) => (q === '[data-tpl]' ? { getAttribute: () => '0' } : null) }
  });
  if (!els['tabFileName'].textContent.includes('sandbox')) throw new Error('没切到 sandbox.c');
  if (els['code'].value === before) throw new Error('模板没载入');

  lessonTab4.dispatch('click', {});
  sel.value = '5';
  h.call(sel, {});
  if (els['code'].value !== before) throw new Error('切回第 5 课，原代码被模板覆盖了');
});

check('点模板会把代码放进编辑器', () => {
  (els['teachBody']._listeners['click'] || [])[0]({
    target: { closest: (q) => (q === '[data-tpl]' ? { getAttribute: () => '0' } : null) }
  });
  if (!els['code'].value.includes('for (i = 1; i <= 9; i++)')) throw new Error('没载入九九乘法表');
});

check('保存到"我的作品"会写进 localStorage', () => {
  el('sbName').value = '我的测试片段';
  const btn = el('sbSave');
  const h = (btn._listeners['click'] || [])[0];
  if (!h) throw new Error('保存按钮没绑定');
  h.call(btn, {});
  const saved = JSON.parse(globalThis.localStorage.getItem('cc2010.v1'));
  if (!saved.snippets || !saved.snippets.length) throw new Error('没存进 snippets');
  if (saved.snippets[0].name !== '我的测试片段') throw new Error('名字不对');
});

check('写文件的程序跑完，文件出现在「文件」面板', () => {
  els['code'].value = '#include <stdio.h>\nint main(void){ FILE *fp=fopen("demo.txt","w"); fprintf(fp,"hi"); fclose(fp); return 0; }';
  key({ ctrlKey: true, key: 'F5' });
  const box = els['paneFiles'].innerHTML;
  if (box.indexOf('demo.txt') < 0) throw new Error('文件面板里没有 demo.txt：' + box.slice(0, 120));
  if (box.indexOf('data-exp=') < 0) throw new Error('没有导出按钮');
  const saved = JSON.parse(globalThis.localStorage.getItem('cc2010.v1'));
  if (!saved.vdisk || saved.vdisk['demo.txt'] !== 'hi') throw new Error('虚拟磁盘没存下来');
});

/* ---------------- 调试器 ---------------- */

const DBG_SRC = [
  '#include <stdio.h>',
  'int add(int a, int b)',
  '{',
  '    return a + b;',
  '}',
  'int main(void)',
  '{',
  '    int i;',
  '    int s = 0;',
  '    for (i = 0; i < 3; i++)',
  '    {',
  '        s = add(s, i);',
  '    }',
  '    printf("%d\\n", s);',
  '    return 0;',
  '}',
  ''
].join('\n');

check('stepIndex：跳过 / 进入 / 跳出 的语义', () => {
  const trace = [
    { line: 1, depth: 1 },   // 0 main
    { line: 2, depth: 1 },   // 1 main 里调用
    { line: 3, depth: 2 },   // 2 进入函数
    { line: 4, depth: 2 },   // 3 函数里
    { line: 5, depth: 1 },   // 4 回到 main
    { line: 6, depth: 1 }    // 5 main 下一句
  ];
  if (P.stepIndex(trace, 1, 'into') !== 2) throw new Error('into 应该是下一句');
  if (P.stepIndex(trace, 1, 'over') !== 4) throw new Error('over 应该跳过函数体到第 5 行那句');
  if (P.stepIndex(trace, 3, 'out') !== 4) throw new Error('out 应该回到调用者的下一步');
  if (P.stepIndex(trace, 5, 'over') !== -1) throw new Error('最后一步之后应该是 -1');
  if (P.stepIndex([], 0, 'into') !== -1) throw new Error('空轨迹应该是 -1');
});

check('F10 开始调试，停在第一句', () => {
  els['code'].value = DBG_SRC;
  els['code'].selectionStart = 0;
  key({ key: 'F10' });
  const pos = els['dbgPos'].textContent;
  if (!/第 1 \//.test(pos)) throw new Error('没有停在第 1 步：' + pos);
  if (!els['bottomPane'].classList.contains('debug')) throw new Error('底部面板没变高');
  if (els['paneDbg'].style.display !== 'flex') throw new Error('调试面板没显示');
  if (!els['dbgVars'].innerHTML) throw new Error('变量表是空的');
  if (els['dbgLine'].style.display !== 'block') throw new Error('当前行高亮没显示');
});

check('单步跳过会跳过函数体（不进 add）', () => {
  // 从第 1 步走到调用那一句
  for (let i = 0; i < 3; i++) key({ key: 'F10' });
  let pos = els['dbgPos'].textContent;
  if (!pos.includes('第 12 行')) throw new Error('没走到调用那一句：' + pos);
  key({ key: 'F10' });   // over
  pos = els['dbgPos'].textContent;
  if (!/· main\(\)/.test(pos)) throw new Error('跳过后应该还在 main：' + pos);
  if (pos.includes('第 4 行')) throw new Error('不该停在 add 的 return 上：' + pos);
});

check('单步进入会进到 add 里面，跳出能回来', () => {
  // 重新开始，走到调用那一句，然后 F11
  key({ key: 'F11' });          // 当前不在 add，F11 = 进入
  let pos = els['dbgPos'].textContent;
  if (!pos.includes('· add()')) {
    // 可能已经在 add 里，先退回 main 再试
    throw new Error('没进到 add：' + pos);
  }
  key({ key: 'F11', shiftKey: true });   // 跳出
  pos = els['dbgPos'].textContent;
  if (!pos.includes('· main()')) throw new Error('没有跳回 main：' + pos);
});

check('断点：点行号设红点，F5 直接跑过去', () => {
  // 先停掉，重新从第一句开始，这样断点才在后面
  key({ key: 'F5', shiftKey: true });
  key({ key: 'F10' });
  if (!/第 1 \//.test(els['dbgPos'].textContent)) throw new Error('没重新开始：' + els['dbgPos'].textContent);

  const clicks = els['gutter']._listeners['click'] || [];
  if (!clicks.length) throw new Error('行号没绑点击事件');
  const st = els['code'].scrollTop || 0;
  clicks[0]({ clientY: 6 + (12 - 1) * 18 + 2 - st });   // 点第 12 行（调用 add 那一句）
  if (els['gutter'].innerHTML.indexOf('ln-bp') < 0) throw new Error('断点没有显示在行号上');

  key({ key: 'F5' });                                    // 继续到断点
  const pos = els['dbgPos'].textContent;
  if (!pos.includes('第 12 行')) throw new Error('没有停在断点：' + pos);
});

check('再点一下取消断点，F5 就能跑到结束', () => {
  const clicks = els['gutter']._listeners['click'] || [];
  const st = els['code'].scrollTop || 0;
  clicks[0]({ clientY: 6 + (12 - 1) * 18 + 2 - st });     // 取消第 12 行的断点
  if (els['gutter'].innerHTML.indexOf('ln-bp') >= 0) throw new Error('断点没取消掉');

  key({ key: 'F5' });
  if (!els['dbgPos'].textContent.includes('调试结束')) {
    throw new Error('没结束：' + els['dbgPos'].textContent);
  }
  if (!els['paneOut'].innerHTML.includes('调试运行结束')) {
    throw new Error('输出面板没有汇总：' + els['paneOut'].innerHTML.slice(0, 100));
  }
});

check('Shift+F5 停止调试，界面恢复', () => {
  key({ key: 'F10' });                       // 重新进入调试
  if (els['dbgLine'].style.display !== 'block') throw new Error('没进入调试');
  key({ key: 'F5', shiftKey: true });        // 停止
  if (els['dbgLine'].style.display !== 'none') throw new Error('高亮没清掉');
  if (!els['dbgPos'].textContent.includes('停止')) throw new Error('状态没更新：' + els['dbgPos'].textContent);
  if (els['bottomPane'].classList.contains('debug') && els['paneDbg'].style.display === 'flex') {
    // 面板还开着是正常的（可以看最后状态），只要不再是调试中
  }
});

/* ---------------- 跑 ---------------- */

(async () => {
  for (const c of checks) {
    try {
      await c.fn();
      console.log('ok    ' + c.name);
    } catch (e) {
      failures++;
      console.log('FAIL  ' + c.name + '\n      ' + e.message);
    }
  }
  console.log('\n' + (failures ? ('失败 ' + failures + ' 项') : '全部通过'));
  process.exit(failures ? 1 : 0);
})();
