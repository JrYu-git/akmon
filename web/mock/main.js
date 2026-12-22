'use strict';
const $ = s => document.querySelector(s), root = $('#app'), dlg = $('#modal'), key = 'cc2010.mock.v1';
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const btn = (title, fn, cls = '', dis = false, attr = '') => `<button type="button" class="${cls}" onclick="${fn}" ${dis ? 'disabled' : ''} ${attr}>${title}</button>`;
const pri = (title, fn, dis = false, attr = '') => btn(title, fn, 'primary', dis, attr);
const row = (...a) => `<div class="actions">${a.join('')}</div>`;
const choices = ['A', 'B', 'C', 'D'], range = n => Array.from({ length: n }, (_, i) => i), fresh = () => ({ page: 'login', paper: 'random', id: '', mins: 120, answer: Array(40).fill(null), mark: [], code: [...initial], out: null, mc: 0, idx: 0, tab: 0, view: 'exam', opened: -1, draft: '', source: false, expanded: false, sln: false, changed: [null, null, null], });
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
    return bg(`<section class="card"><div class="ribbon">考生登录</div><div class="login">${crt}<form onsubmit="event.preventDefault();nextID()"><label for="id">准考证号：</label><input autocomplete="off" required inputmode="numeric" id="id" maxlength="12" placeholder="请输入模拟号码" value="${returning ? '' : esc(S.id)}"><small>${returning ? '本场模拟已交卷，请点右下角退出。' : '可用演示号 11005，请勿填真实学号。'}</small><br><button class="primary">下一步</button></form></div><div class="strip">${btn('历史记录', 'historyBox()', 'link')}<span>${returning ? '还差最后一步　点击右下角电源图标 ↘' : resume ? '本机有上次模拟记录' : '模拟练习　·　记录仅保存在本机'}</span>${resume ? btn(old.page === 'report' ? '查看上次复盘' : '继续上次模拟', 'resumeExam()', 'link') : btn('使用说明', 'help()', 'link')}</div></section>${btn('<span>退出</span> <svg width="29" height="29" viewBox="0 0 32 32" style="vertical-align:-2px" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M10 6a12 12 0 1 0 12 0M16 2v13"/></svg>', 'power()', 'power', false, 'aria-label="退出"')}`);
}

function power() { ask('考试系统 · 登录提示', '是否退出登录系统？', S.page === 'back' ? "go('report')" : "closeBox();root.innerHTML=bg('<div class=finish>已退出模拟系统<br><button class=primary onclick=render()>重新登录</button></div>')", '是(Y)', '否(N)'); }

function resumeExam() {
    S = old;
    old = null;
    expired = false;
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

function guide() { return panel('C 语言程序设计', `<div class="guide"><div class="scores">${[0, 2, 1, 3].map(i => `<div><span>${'一二三四'[i]}、${titles[i]}</span><span>${[40, 18, 18, 24][i]}分</span></div>`).join('')}</div><div class="paper-mode"><label>选择题组卷　<select id="paper" onchange="S.paper=this.value"><option value="random">砺石题库随机卷</option><option value="fixed">固定练习卷</option></select></label><small>两种模式均含相同的 3 道程序题</small></div><div class="notice"><strong class="red">⚠ 考试须知</strong><ol><li>闭卷考试。所有作答均须保存在考生文件夹中。</li><li>选择题只能进入一次，退出后不能再次进入。用鼠标答题，不单独计时。</li><li>双击 .sln 打开工程。填空和修改题不得增删行或删除注释。</li><li>程序设计题只填写 fun 函数体，须运行并生成结果文件。</li><li>先保存并关闭所有 VS 窗口，再交卷、退出系统，最后退出登录。</li><li>正式考试听从监考老师指令。异常请举手，不要自行关机。</li></ol></div><div class="row spread timing"><label>考试总时间　<select id="minutes" onchange="S.mins=+this.value;$('#left').textContent=this.value+' 分钟'">${[120, 70, 15, 5].map(n => `<option value="${n}" ${n === S.mins ? 'selected' : ''}>${n} 分钟</option>`).join('')}</select></label><span>剩余时间　<b id="left" class="red">${S.mins} 分钟</b></span></div><p class="muted">120 分钟为完整模拟，15 或 5 分钟可快速练习流程。</p></div>`, row('<label><input type="checkbox" onchange="$(\'#start\').disabled=!this.checked"> 已阅读</label>', pri('开始考试', 'start()', true, 'id="start"'), btn('？', 'help()'))); }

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
        S.questions = S.paper === 'random' ? drawQuestions(window.QUIZ || []) :
            fixedPaper.map(([q, a, r, why]) => [q, a.split('|'), r, why]);
    }
    catch (e) {
        message('组卷失败', esc(e.message));
        return;
    }
    setPaper();
    old = null;
    S.start = Date.now();
    S.end = S.start + 60000 * S.mins;
    expired = false;
    go('desk');
    if (!cache)
        toast('本浏览器不允许本地存储，请勿刷新或关闭页面。');
}

function help() { message('模拟练习说明', `<p>使用演示号 <b>11005</b>，核对考生信息，勾选“已阅读”后开考。全程在本地运行，不连接学校。</p><div class="sub">如何做题</div><p>可以先做程序题。点“考生文件夹”，双击对应 .sln，在左侧展开“源文件”，双击 .c。按 Ctrl+S 保存，Ctrl+F5 运行，输入 n 后回车。关闭 VS 后点任务栏“考试系统”返回。</p><p>选择题区域只接受鼠标或触摸操作。绿色表示已作答，红色点线表示标记。退出选择题后不能再次作答。</p><div class="sub">如何结束</div><p>右上角交卷 → 确定 → 勾选确认 → 继续交卷 → 退出系统 → 右下角退出 → 是。完整退出后可查看解析。模拟到时锁定答卷，保留已保存的内容。</p><p class="muted">题目用于练习。程序通过砺石 MiniC 运行，支持 C 语言的子集。各次运行使用独立的虚拟磁盘。进度按浏览器和文件路径保存。${cache ? '' : '当前无法持久保存。'}</p>`); }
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

function done(i) { return i < 40 ? S.answer[i] != null : i === 42 ? !!S.out : S.code[i - 40] !== initial[i - 40]; }

function nums(list, fn, active = -1) { return list.map(i => btn(i + 1, fn + '(' + i + ')', 'num' + (done(i) ? ' done' : '') + (S.mark.includes(i) ? ' flag' : '') + (i === active ? ' on' : ''))).join(''); }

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
    return `<section class="window exam col ${big ? 'big' : ''}"><div class="tabs">${titles.map((n, j) => btn(['▤ ', '✎ ', '▣ ', '▰ '][j] + n, `change(${j})`, i === j ? 'on' : '', locked && j !== 0)).join('')}<span class="grow"></span>${btn('−', "view('min')", 'ctl', locked, 'title="最小化"')}${btn('□', 'big=!big;render()', 'ctl', false, 'title="切换窗口大小"')}</div>${i === 0 ? choice() : `<div class="tools">${nav}${btn('⚒ 工具箱', 'toolsBox()')}${btn('📂 考生文件夹', "view('folder')")}<span class="grow"></span>${btn('查看原始素材', `sourceView(${t})`)}</div><div class="question scroll grow"><b class="num">${40 + i}</b>　　${desc[t]}<table class="materials"><tr><th>☰ 素材列表</th></tr>${['.c', '.sln', '.suo', '.vcxproj', '.vcxproj.filters'].map(e => `<tr><td>${names[t] + e}</td></tr>`).join('')}${t === 2 ? '<tr><td>in.dat</td></tr>' : ''}</table></div><div class="foot">${nums([40, 41, 42], 'jump', i + 39)}<span class="grow"></span>${nav}</div>`}</section>`;
}

function choice() {
    if (S.mc !== 1)
        return `<div class="welcome scroll grow">${S.mc === 2 ? '<b>选择题已退出，不能再次进入。</b><p>请继续完成程序填空、程序修改或程序设计。</p>' : '<p>点击下方【开始作答】按钮，启动选择题考试程序，按照题目要求作答试题。</p>' + pri('开始作答', 'enterChoice()') + '<p>作答选择题时键盘被封锁，使用键盘无效，考生须使用鼠标答题。</p><p>选择题部分只能进入一次，退出后不能再次进入。</p><p>选择题部分不单独计时。</p>'}</div>`;
    let i = S.idx, q = bank[i];
    return `<div class="tools">第 ${i + 1} 题 / 40　单项选择题（每题 1 分）<span class="grow"></span>${btn(S.mark.includes(i) ? '取消标记' : '标记本题', 'flag()')}${btn('退出选择题', 'leaveChoice()')}</div><div class="choice grow scroll"><pre>${esc(q[0])}</pre>${q[1].map((a, j) => btn(choices[j] + '.　' + esc(a), `choose(${j})`, 'opt' + (S.answer[i] === j ? ' on' : ''))).join('')}</div><div class="foot">${btn('← 上一题', 'jump(' + (i - 1) + ')', '', i === 0)}<span class="grow">已答 ${S.answer.filter(x => x != null).length} / 40</span>${btn('下一题 →', 'jump(' + (i + 1) + ')', '', i === 39)}</div><div class="scroll" style="padding:0 8px;max-height:36%"><div class="nums">${nums(range(40), 'jump', i)}</div></div>`;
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

function flag() {
    let i = S.idx;
    S.mark = S.mark.includes(i) ? S.mark.filter(n => n !== i) : [...S.mark, i];
    render();
}

function leaveChoice() { ask('退出选择题', `还有 ${S.answer.filter(x => x == null).length} 道选择题未作答。退出后不能再次进入。确认退出吗？`, 'S.mc=2;change(1)', '确认退出'); }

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
    box('作答进度', `<div class="row spread" style="flex-wrap:wrap"><b>总题量 43　已作答 ${43 - missing}　未作答 ${missing}　标记 ${S.mark.length}</b><small>🟢 已作答　⚪ 未作答　<span class="red">┅ 标记</span></small></div><div class="sub">▤　选择题</div><div class="nums">${nums(range(40), 'jump')}</div>${names.map((name, t) => `<div class="sub">${titles[t + 1]}　${name}.sln</div>${nums([40 + t], 'jump')}　${done(40 + t) ? (t === 2 ? '已生成 out.dat' : '已保存修改') : (t === 2 ? '缺少 out.dat' : '未作答')}`).join('')}<p class="muted">绿色仅代表有作答记录，不表示正确。</p>${send ? `<div class="warn">${missing ? '有' + missing + '个试题未作答，' : ''}确认交卷？</div>${row(pri('确定', 'checkSend()'), pri('取消', 'closeBox()'))}` : row(pri('返回', 'closeBox()'))}`, 760);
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
    rememberAttempt();
    S.opened = -1;
    S.draft = '';
    S.mc = 2;
    go('finish');
}
