'use strict';
const $ = s => document.querySelector(s), root = $('#app'), dlg = $('#modal'), key = 'cc2010.mock.v1';
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const btn = (title, fn, cls = '', dis = false, attr = '') => `<button type="button" class="${cls}" onclick="${fn}" ${dis ? 'disabled' : ''} ${attr}>${title}</button>`;
const pri = (title, fn, dis = false, attr = '') => btn(title, fn, 'primary', dis, attr);
const row = (...a) => `<div class="actions">${a.join('')}</div>`;
const choices = ['A', 'B', 'C', 'D'], range = n => Array.from({ length: n }, (_, i) => i), fresh = () => ({ page: 'login', paper: 'random', id: '', mins: 120, answer: Array(40).fill(null), dont: [], mark: [], code: [...initial], out: null, mc: 0, idx: 0, tab: 0, view: 'exam', opened: -1, draft: '', source: false, expanded: false, sln: false, changed: [null, null, null], });
let S = fresh(), old, cache = true, sel = '', output = '', big = false, toastTimer, expired = false;
try {
    old = JSON.parse(localStorage.getItem(key));
}
catch {
    cache = false;
}

function store() { try {
    localStorage.setItem(key, JSON.stringify(S));
}
catch {
    cache = false;
} }

/* ---------- 模考错题本 ---------- */
const wrongKey = 'cc2010.mock.wrong.v1';

function loadWrongBook() {
    try {
        const b = JSON.parse(localStorage.getItem(wrongKey));
        if (b && b.choices) { b.programs = b.programs || {}; return b; }
    }
    catch { }
    return { choices: {}, programs: {} };
}
function saveWrongBook(b) {
    try { localStorage.setItem(wrongKey, JSON.stringify(b)); }
    catch { toast('浏览器不允许本地存储，错题本没保存'); }
}
function wrongChoiceCount() { return Object.keys(loadWrongBook().choices).length; }
function canWrongPaper() { return wrongChoiceCount() >= WRONG_MIN; }
function hashQ(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 'h' + (h >>> 0).toString(36); }

/* 交卷时把「做错的 + 标记不会的」记进错题本 */
function recordWrong() {
    const b = loadWrongBook();
    bank.forEach((q, i) => {
        const marked = (S.dont || []).includes(i);
        const got = S.answer[i];
        const bad = marked || (got != null && got !== q[2]);
        if (!bad) return;
        const key = q[4] || hashQ(q[0]);
        const e = b.choices[key] || {
            id: q[4] || null, q: q[0], options: q[1], answer: q[2], why: q[3], tags: q[5] || [], count: 0
        };
        e.tags = q[5] || e.tags || [];
        e.count = (e.count || 0) + 1;
        e.last = S.stop || Date.now();
        b.choices[key] = e;
    });
    names.forEach((_, t) => {
        if (!done(40 + t)) return;
        let res = '';
        try { res = assess(t, S.code[t], S.out); } catch { res = ''; }
        const m = /样例通过 (\d+) \/ (\d+)/.exec(res);
        if (m && m[1] === m[2]) return;
        const k = String(t);
        b.programs[k] = b.programs[k] || { count: 0 };
        b.programs[k].count++;
        b.programs[k].last = Date.now();
    });
    saveWrongBook(b);
}

function toast(s) {
    clearTimeout(toastTimer);
    $('#toast').textContent = s;
    toastTimer = setTimeout(() => $('#toast').textContent = '', 3600);
}

function closeBox() {
    root.inert = false;
    dlg.innerHTML = '';
}

function box(title, html, w = 520, x = 'closeBox()') {
    root.inert = true;
    dlg.innerHTML = `<div class="overlay"><section role="dialog" aria-modal="true" class="dialog" style="--w:${w}px"><div class="title"><span class="grow">${title}</span>${x ? btn('×', x, 'close', false, 'aria-label="关闭对话框"') : ''}</div><div class="content">${html}</div></section></div>`;
}

function message(title, msg) { box(title, msg + row(pri('确定', 'closeBox()'))); }

function ask(title, msg, fn, yes = '确定', no = '取消') { box(title, msg + row(pri(yes, fn), btn(no, 'closeBox()'))); }

function go(page) {
    S.page = page;
    closeBox();
    store();
    render();
}
const brand = `<div class="brand"><i class="mark">C /</i><b>砺石 AKMON　 C语言考试系统</b><span class="hideSm">机考练习</span><small>离线模拟</small></div>`;

function bg(html) { return `<div class="bg"><div class="binary" aria-hidden="true">${'1001 101100 C 01010　01000 001 1011　010101 0011　'.repeat(19)}</div>${brand}${html}</div>`; }
const crt = `<svg viewBox="0 0 220 222" aria-hidden="true"><ellipse cx="110" cy="205" rx="90" ry="13" fill="#f2f4f6"/><path fill="#dceafa" d="M77 171h68l12 18q26 20-6 20H68q-30-3-3-20Z"/><path fill="#99b9d6" d="M72 211Q110 190 147 211Q110 203 72 211"/><ellipse cx="110" cy="182" rx="26" ry="8" fill="#bad2ed"/><path fill="#e2efff" d="M9 7Q110-4 211 7Q218 89 211 179Q110 186 9 179Q1 90 9 7"/><path stroke="#a8c3e1" stroke-width="4" fill="#b1cff3" d="M26 20Q110 15 194 20Q201 90 192 145Q111 159 26 145Q18 83 26 20Z"/><text x="40" y="50" font-family="monospace" font-size="22" font-weight="bold" fill="white">&gt;_</text><g fill="#e3f0fc" stroke="#adcae6" stroke-width="1.4"><circle cx="96" cy="166" r="4"/><circle cx="109" cy="166" r="4"/><circle cx="122" cy="166" r="4"/><circle cx="190" cy="166" r="5"/></g></svg>`;

function login() {
    let returning = S.page === 'back', resume = old && ['desk', 'finish', 'back', 'report'].includes(old.page);
    return bg(`<section class="card"><div class="ribbon">考生登录</div><div class="login">${crt}<form onsubmit="event.preventDefault();nextID()"><label for="id">准考证号：</label><input autocomplete="off" required inputmode="numeric" id="id" maxlength="12" placeholder="请输入模拟号码" value="${returning ? '' : esc(S.id)}"><small>${returning ? '本场模拟已交卷，请点右下角退出。' : '可用演示号 11005，请勿填真实学号。'}</small><br><button class="primary">下一步</button></form></div><div class="strip">${btn('历史记录', 'historyBox()', 'link')}${btn('错题本（' + wrongChoiceCount() + '）', 'wrongBookBox()', 'link')}<span>${returning ? '还差最后一步　点击右下角电源图标 ↘' : resume ? '本机有上次模拟记录' : '模拟练习　·　记录仅保存在本机'}</span>${resume ? btn(old.page === 'report' ? '查看上次复盘' : '继续上次模拟', 'resumeExam()', 'link') : btn('使用说明', 'help()', 'link')}</div></section>${btn('<span>退出</span> <svg width="29" height="29" viewBox="0 0 32 32" style="vertical-align:-2px" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M10 6a12 12 0 1 0 12 0M16 2v13"/></svg>', 'power()', 'power', false, 'aria-label="退出"')}`);
}

function power() { ask('考试系统 · 登录提示', '是否退出登录系统？', S.page === 'back' ? "go('report')" : "closeBox();root.innerHTML=bg('<div class=finish>已退出模拟系统<br><button class=primary onclick=render()>重新登录</button></div>')", '是(Y)', '否(N)'); }

function resumeExam() {
    try { activeTasks = activatePrograms(old.programIds, old.paper === 'wrong'); }
    catch (e) { message('续考失败', esc(e.message)); return; }
    S = old;
    old = null;
    expired = false;
    S.dont = S.dont || [];
    setPaper();
    render();
    tick();
}

function nextID() {
    if (S.page === 'back') {
        power();
        return;
    }
    let v = $('#id').value.trim();
    if (!/^\d{1,12}$/.test(v)) {
        message('登录提示', '请使用 1 至 12 位数字作为模拟准考证号。');
        return;
    }
    S.id = v;
    S.page = 'confirm';
    render();
}

function nameOf() { return '模拟考生'; }

function panel(title, txt, actions) { return bg(`<section class="card panel"><div class="inside"><h2 class="heading">${title}</h2>${txt}${actions}</div></section>`); }

function confirmPage() { return panel('考生信息确认', `<div class="row person"><div class="avatar"></div><div><div><span>准考证号：</span>${esc(S.id)}</div><div><span>考生姓名：</span>${nameOf()}</div><div><span>证 件 号：</span>${'模拟证件'}</div></div></div>`, row(pri('重输准考证号', "S.page='login';render()"), pri('确认', "S.page='guide';render()"))); }

function guide() { return panel('C 语言程序设计', `<div class="guide"><div class="scores">${[0, 2, 1, 3].map(i => `<div><span>${'一二三四'[i]}、${titles[i]}</span><span>${[40, 18, 18, 24][i]}分</span></div>`).join('')}</div><div class="paper-mode"><label>试卷类型　<select id="paper" onchange="S.paper=this.value"><option value="random"${S.paper === 'random' ? ' selected' : ''}>砺石题库随机卷</option><option value="fixed"${S.paper === 'fixed' ? ' selected' : ''}>固定练习卷</option><option value="wrong"${S.paper === 'wrong' ? ' selected' : ''}${canWrongPaper() ? '' : ' disabled'}>错题卷（${wrongChoiceCount()} 道错题）</option></select></label><small>随机卷从 ${examPool().length} 道选择题中抽 40 道，填空、改错、设计各抽 1 道</small></div><div class="notice"><strong class="red">⚠ 考试须知</strong><ol><li>闭卷考试。所有作答均须保存在考生文件夹中。</li><li>选择题只能进入一次，退出后不能再次进入。用鼠标答题，不单独计时。</li><li>双击 .sln 打开工程。填空和修改题不得增删行或删除注释。</li><li>程序设计题只填写 fun 函数体，须运行并生成结果文件。</li><li>先保存并关闭所有 VS 窗口，再交卷、退出系统，最后退出登录。</li><li>正式考试听从监考老师指令。异常请举手，不要自行关机。</li></ol></div><div class="row spread timing"><label>考试总时间　<select id="minutes" onchange="S.mins=+this.value;$('#left').textContent=this.value+' 分钟'">${[120, 70, 15, 5].map(n => `<option value="${n}" ${n === S.mins ? 'selected' : ''}>${n} 分钟</option>`).join('')}</select></label><span>剩余时间　<b id="left" class="red">${S.mins} 分钟</b></span></div><p class="muted">120 分钟为完整模拟，15 或 5 分钟可快速练习流程。</p></div>`, row('<label><input type="checkbox" onchange="$(\'#start\').disabled=!this.checked"> 已阅读</label>', pri('开始考试', 'start()', true, 'id="start"'), btn('？', 'help()'))); }

function start() {
    if (old && ['desk', 'finish', 'back', 'report'].includes(old.page)) {
        ask('开始新模拟', '新一场会替换本机的上次模拟记录。是否继续？', 'begin()');
        return;
    }
    begin();
}

function setPaper() {
    bank.splice(0, bank.length, ...S.questions);
}

function begin() {
    try {
        S.programIds = null;
        if (S.paper === 'wrong') {
            if (!canWrongPaper()) throw Error('错题本里还不到 ' + WRONG_MIN + ' 道错题，再攒几场。');
            S.questions = buildWrongPaper(loadWrongBook(), examPool());
        }
        else if (S.paper === 'random') Object.assign(S, randomPaper());
        else {
            S.questions = fixedPaper.map(([q, a, r, why], i) => [q, a.split('|'), r, why, null, fixedTags[i] || []]);
        }
        activeTasks = activatePrograms(S.programIds, S.paper === 'wrong');
    }
    catch (e) {
        message('组卷失败', esc(e.message));
        return;
    }
    setPaper();
    S.code = [...initial];
    S.out = null;
    S.dont = [];
    S.answer = Array(40).fill(null);
    old = null;
    S.start = Date.now();
    S.end = S.start + 60000 * S.mins;
    expired = false;
    go('desk');
    if (!cache)
        toast('本浏览器不允许本地存储，请勿刷新或关闭页面。');
}

function help() { message('模拟练习说明', `<p>使用演示号 <b>11005</b>，核对考生信息，勾选“已阅读”后开考。全程在本地运行，不连接学校。</p><p>随机卷按 6 道基础、10 道控制结构、18 道数组函数指针、3 道字符串、3 道结构体与文件组卷。同一张随机卷不重复同一模板，三类程序题各有 10 道，优先抽取本机尚未练过的题。固定练习卷每次相同。题目来自砺石自测和自编练习，含参数变式，非学校真题。</p><div class="sub">如何做题</div><p>可以先做程序题。点“考生文件夹”，双击对应 .sln，在左侧展开“源文件”，双击 .c。按 Ctrl+S 保存，Ctrl+F5 运行，输入 n 后回车。关闭 VS 后点任务栏“考试系统”返回。</p><p>选择题区域只接受鼠标或触摸操作。绿色表示已作答，红色点线表示标记。退出选择题后不能再次作答。</p><div class="sub">练习工具</div><p>选择题右上角有「知识点」（随时看相关概念，不给本题答案）和「这题不会」（标出来，交卷时算失分、也会进错题本，不用再蒙一个）。交卷后的复盘页有「本次失分点」，按知识点统计。登录页有「错题本」，攒够 10 道错题可以组「错题卷」：优先抽取最多 40 道错题、选项打乱，不够 40 道就用同知识点的题补齐，程序题换成变体（换汤不换药）。</p><div class="sub">如何结束</div><p>右上角交卷 → 确定 → 勾选确认 → 继续交卷 → 退出系统 → 右下角退出 → 是。完整退出后可查看解析。模拟到时锁定答卷，保留已保存的内容。</p><p class="muted">题目用于练习。程序通过砺石 MiniC 运行，支持 C 语言的子集。各次运行使用独立的虚拟磁盘。进度按浏览器和文件路径保存。${cache ? '' : '当前无法持久保存。'}</p>`); }
const remain = () => Math.max(0, Math.ceil((S.end - Date.now()) / 1000)), timeFmt = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');

function tick() {
    if (S.page !== 'desk')
        return;
    let n = remain(), el = $('.clock');
    if (el) {
        el.textContent = timeFmt(n);
        if (n <= 300)
            el.style.color = '#ffda68';
    }
    if (!n && !expired) {
        expired = true;
        closeBox();
        box('考试时间到', '已停止作答。模拟系统按已保存的内容收卷，未保存的代码不计入本次结果。' + row(pri('确认交卷', 'finish(true)')), 450, '');
    }
}
setInterval(tick, 500);

function render() {
    let pages = { login, confirm: confirmPage, guide, desk, back: login, report, finish: () => bg(`<section class="finish"><h1>交卷正常，考试结束</h1><div>准考证号：${esc(S.id)}</div><div>考生姓名：${nameOf()}</div>${row(pri('退出系统', "go('back')"))}<small style="color:#e0efff">模拟交卷成功。请继续退出登录系统。</small></section>`) };
    root.innerHTML = pages[S.page]();
    if (S.page === 'desk') {
        store();
        tick();
        if (S.view === 'vs' && S.source)
            editorInit();
    }
    if (S.page === 'login')
        $('#id').focus();
    window.scrollTo(0, 0);
}

function done(i) { return i < 40 ? (S.answer[i] != null || (S.dont || []).includes(i)) : i === 42 ? !!S.out : S.code[i - 40] !== initial[i - 40]; }

function nums(list, fn, active = -1) { return list.map(i => btn(i + 1, fn + '(' + i + ')', 'num' + (done(i) ? ' done' : '') + ((S.dont || []).includes(i) ? ' dont' : '') + (S.mark.includes(i) ? ' flag' : '') + (i === active ? ' on' : ''))).join(''); }

function desk() {
    let locked = S.mc === 1;
    return `<main class="desktop"><div class="top"><div class="school">砺石 AKMON C语言考试系统</div><span class="badge">♟</span><span>${nameOf()}　${esc(S.id)}</span><small>　离线模拟</small>${btn('▣ 试题', "view('exam')", '', locked)}${btn('☷ 进度', 'progress(false)')}${btn('？', 'help()')}<span class="clock">${timeFmt(remain())}</span>${btn('交卷', 'submit()', 'submit')}</div>
 <div class="deskicons">${btn('<b>🖥️</b>计算机', "view('folder')", '', locked)}${btn('<b>📁</b>考生文件夹', "view('folder')", '', locked)}${btn('<b>📝</b>考试系统', "view('exam')", '', locked)}</div>
 <div class="stage">${S.view === 'exam' ? exam() : S.view === 'folder' ? folder() : S.view === 'vs' ? vs() : ''}</div>
 <div class="task"><span class="orb">C</span>${btn('▤ 考试系统', "view('exam')", S.view === 'exam' ? 'on' : '', locked)}${btn('📁 考生文件夹', "view('folder')", S.view === 'folder' ? 'on' : '', locked)}${S.opened >= 0 ? btn('∞ ' + names[S.opened] + (dirty() ? ' *' : ''), "view('vs')", S.view === 'vs' ? 'on' : '', locked) : ''}<span class="grow"></span><small>${cache ? '本机模拟 · 不联网' : '临时模式 · 请勿刷新'}　</small>${btn('使用说明', 'help()')}</div></main>`;
}

function view(v) {
    if (S.mc === 1)
        return;
    closeBox();
    S.view = v;
    render();
}

function change(i) {
    if (S.mc === 1)
        return;
    closeBox();
    S.tab = i;
    S.view = 'exam';
    render();
}

function exam() {
    let i = S.tab, t = i - 1, locked = S.mc === 1;
    let nav = btn('← 上一题', `change(${i - 1})`, '', i <= 1) + btn('下一题 →', `change(${i + 1})`, '', i === 3);
    return `<section class="window exam col ${big ? 'big' : ''}"><div class="tabs">${titles.map((n, j) => btn(['▤ ', '✎ ', '▣ ', '▰ '][j] + n, `change(${j})`, i === j ? 'on' : '', locked && j !== 0)).join('')}<span class="grow"></span>${btn('−', "view('min')", 'ctl', locked, 'title="最小化"')}${btn('□', 'big=!big;render()', 'ctl', false, 'title="切换窗口大小"')}</div>${i === 0 ? choice() : `<div class="tools">${nav}${btn('⚒ 工具箱', 'toolsBox()')}${btn('📖 知识点', 'knowledgeBox()')}${btn('📂 考生文件夹', "view('folder')")}<span class="grow"></span>${btn('查看原始素材', `sourceView(${t})`)}</div><div class="question scroll grow"><b class="num">${40 + i}</b>　　${desc[t]}<table class="materials"><tr><th>☰ 素材列表</th></tr>${['.c', '.sln', '.suo', '.vcxproj', '.vcxproj.filters'].map(e => `<tr><td>${names[t] + e}</td></tr>`).join('')}${t === 2 ? '<tr><td>in.dat</td></tr>' : ''}</table></div><div class="foot">${nums([40, 41, 42], 'jump', i + 39)}<span class="grow"></span>${nav}</div>`}</section>`;
}

function choice() {
    if (S.mc !== 1)
        return `<div class="welcome scroll grow">${S.mc === 2 ? '<b>选择题已退出，不能再次进入。</b><p>请继续完成程序填空、程序修改或程序设计。</p>' : '<p>点击下方【开始作答】按钮，启动选择题考试程序，按照题目要求作答试题。</p>' + pri('开始作答', 'enterChoice()') + '<p>作答选择题时键盘被封锁，使用键盘无效，考生须使用鼠标答题。</p><p>选择题部分只能进入一次，退出后不能再次进入。</p><p>选择题部分不单独计时。</p>'}</div>`;
    let i = S.idx, q = bank[i];
    return `<div class="tools">第 ${i + 1} 题 / 40　单项选择题（每题 1 分）<span class="grow"></span>${btn('📖 知识点', 'knowledgeBox()')}${btn(S.mark.includes(i) ? '取消标记' : '标记本题', 'flag()')}${btn((S.dont || []).includes(i) ? '取消「不会」' : '这题不会', 'dontKnow()')}${btn('退出选择题', 'leaveChoice()')}</div><div class="choice grow scroll"><pre>${esc(q[0])}</pre>${(q[5] || []).length ? '<div class="qtags">' + q[5].map(t => '<span class="tag">' + esc(t) + '</span>').join('') + '</div>' : ''}${(S.dont || []).includes(i) ? '<div class="dontnote">已标记「这题不会」——交卷时算失分，也会进错题本。</div>' : ''}${q[1].map((a, j) => btn(choices[j] + '.　' + esc(a), `choose(${j})`, 'opt' + (S.answer[i] === j ? ' on' : ''))).join('')}</div><div class="foot">${btn('← 上一题', 'jump(' + (i - 1) + ')', '', i === 0)}<span class="grow">已答 ${range(40).filter(i => done(i)).length} / 40</span>${btn('下一题 →', 'jump(' + (i + 1) + ')', '', i === 39)}</div><div class="scroll" style="padding:0 8px;max-height:36%"><div class="nums">${nums(range(40), 'jump', i)}</div></div>`;
}

function enterChoice() {
    if (S.mc !== 0)
        return;
    ask('选择题考试', '进入后须一次完成本部分，退出后不能再进入。现在开始作答吗？', 'closeBox();S.mc=1;render()');
}

function choose(j) { if (S.mc === 1) {
    S.answer[S.idx] = j;
    render();
} }

function dontKnow() {
    if (S.mc !== 1)
        return;
    const i = S.idx;
    S.dont = (S.dont || []).includes(i) ? S.dont.filter(n => n !== i) : [...(S.dont || []), i];
    store();
    render();
}

/* 考试中实时看相关知识点（只给概念，不给本题答案） */
let activeTasks = [];
const progTags = [['函数', '循环', '数组', 'break', '指针'], ['函数', '循环', '数组', '取余', '参数传递'], ['函数', '循环', '浮点', '数组传参']];
function knowledgeBox() {
    let tags = [];
    if (S.tab === 0) { if (bank[S.idx]) tags = bank[S.idx][5] || []; }
    else tags = activeTasks[S.tab - 1]?.tags || progTags[S.tab - 1] || [];
    const K = window.MOCK_KNOWLEDGE || {};
    let h = '<p class="muted">和正在做的题相关的知识点。只看概念，不给答案。</p>';
    if (!tags.length) h += '<p>这道题暂时没有关联的知识点。</p>';
    else h += tags.map(t => '<div class="know"><b>' + esc(t) + '</b><p>' + (K[t] || '（这条知识点还没有卡片）') + '</p></div>').join('');
    box('相关知识点', h, 620);
}

function wrongBookBox() {
    const b = loadWrongBook();
    const list = Object.values(b.choices).sort((x, y) => (y.count || 0) - (x.count || 0) || (y.last || 0) - (x.last || 0));
    const rows = list.slice(0, 40).map(e => '<tr><td>' + (e.count || 1) + '×</td><td>' + esc(String(e.q).split('\n')[0].slice(0, 44)) +
        '</td><td>' + (e.tags || []).slice(0, 3).map(t => '<span class="tag">' + esc(t) + '</span>').join(' ') + '</td></tr>').join('');
    const prog = Object.keys(b.programs || {}).map(k => titles[+k + 1]).join('、');
    const need = Math.max(0, WRONG_MIN - list.length);
    const body =
        (list.length ? '<p>共 <b>' + list.length + '</b> 道选择题' + (prog ? '，程序题：' + esc(prog) : '') + '。错过的题会累加次数。</p><table class="summary"><tr><th>次数</th><th>题目</th><th>知识点</th></tr>' + rows + '</table>'
            : '<p>还没有错题。交一次卷、把做错或标记「不会」的题攒起来，就能做成错题卷。</p>') +
        (need ? '<p class="muted">再攒 ' + need + ' 道选择题就能组错题卷（现在 ' + list.length + ' / ' + WRONG_MIN + '）。</p>'
            : '<p class="muted">错题卷 = 优先抽取最多 40 道错题（选项打乱），不够 40 道就用同知识点的题补齐；程序题换成变体，换汤不换药。</p>') +
        row(pri('开始错题卷', 'startWrongPaper()', need > 0), btn('清空错题本', 'clearWrongBook()', '', !list.length && !prog), pri('返回', 'closeBox()'));
    box('模考错题本', body, 700);
}

function startWrongPaper() {
    closeBox();
    S.paper = 'wrong';
    S.page = 'guide';
    render();
}

function clearWrongBook() {
    ask('清空错题本', '会删掉攒下的所有错题记录，本场答卷不受影响。', 'localStorage.removeItem(wrongKey);wrongBookBox()');
}

function flag() {
    let i = S.idx;
    S.mark = S.mark.includes(i) ? S.mark.filter(n => n !== i) : [...S.mark, i];
    render();
}

function leaveChoice() { ask('退出选择题', `还有 ${range(40).filter(i => S.answer[i] == null && !(S.dont || []).includes(i)).length} 道选择题未作答。退出后不能再次进入。确认退出吗？`, 'S.mc=2;change(1)', '确认退出'); }

function jump(i) {
    closeBox();
    if (i < 40) {
        if (S.mc === 2) {
            toast('选择题已退出，不能再次进入。');
            return;
        }
        S.idx = i;
        S.tab = 0;
        S.view = 'exam';
        render();
    }
    else if (S.mc === 1)
        leaveChoice();
    else
        change(i - 39);
}

function progress(send) {
    let missing = range(43).filter(i => !done(i)).length;
    box('作答进度', `<div class="row spread" style="flex-wrap:wrap"><b>总题量 43　已作答 ${43 - missing}　未作答 ${missing}　标记 ${S.mark.length}　不会 ${(S.dont || []).length}</b><small>🟢 已作答　⚪ 未作答　<span class="red">┅ 标记</span></small></div><div class="sub">▤　选择题</div><div class="nums">${nums(range(40), 'jump')}</div>${names.map((name, t) => `<div class="sub">${titles[t + 1]}　${name}.sln</div>${nums([40 + t], 'jump')}　${done(40 + t) ? (t === 2 ? '已生成 out.dat' : '已保存修改') : (t === 2 ? '缺少 out.dat' : '未作答')}`).join('')}<p class="muted">绿色仅代表有作答记录，不表示正确。</p>${send ? `<div class="warn">${missing ? '有' + missing + '个试题未作答，' : ''}确认交卷？</div>${row(pri('确定', 'checkSend()'), pri('取消', 'closeBox()'))}` : row(pri('返回', 'closeBox()'))}`, 760);
}

function submit() {
    if (S.opened >= 0) {
        if (S.mc === 1) {
            leaveChoice();
            return;
        }
        ask('交卷前检查', '请先保存程序并关闭所有 VS 窗口，再点击交卷。', "view('vs')", '返回 VS');
        return;
    }
    progress(true);
}

function checkSend() {
    let missing = !S.out;
    box(missing ? '缺失文件' : '交卷确认', `<h3 class="${missing ? 'red' : 'correct'}">${missing ? '考生文件夹中缺少下列作答文件' : '已检测到程序设计题的结果文件'}</h3>${missing ? `<table class="summary"><tr><th>题号</th><th>缺少的作答文件名</th></tr><tr><td>43</td><td>C:\\C_EXAM\\${esc(S.id)}\\out.dat</td></tr></table><div class="sub">常见原因</div><p>程序编写错误、未运行或修改后未重新运行。</p><div class="sub">解决办法</div><p>请检查代码并运行，确认结果正确后重新交卷。也可选择继续交卷，缺失文件对应的考核点将无法得分。</p>` : '<p>请确认所有程序均已保存。继续交卷后不能再修改答案。</p>'}<div class="center" style="margin-top:18px"><label><input type="checkbox" onchange="$('#send').disabled=!this.checked"> 确认要继续交卷</label></div>${row(pri('继续交卷', 'finish(false)', true, 'id="send"'), ...(S.mc === 1 ? [] : [pri('打开考生文件夹', "view('folder')")]), pri('返回检查', 'closeBox()'))}`, 650);
}

function finish(auto) {
    S.stop = Math.min(Date.now(), S.end);
    S.auto = auto;
    recordWrong();
    rememberAttempt();
    S.opened = -1;
    S.draft = '';
    S.mc = 2;
    go('finish');
}
