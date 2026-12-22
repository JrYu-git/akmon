const files = () => ['_CbtSysFile', ...names, ...names.flatMap((n, i) => [n + '.c', n + '.sln', n + '.suo', ...(i === 0 ? ['in.dat'] : [])]), ...(S.out ? ['out.dat'] : [])];

function folder() {
    let date = new Date(S.start).toLocaleDateString('zh-CN');
    return `<section class="window explore col ${big ? 'big' : ''}"><div class="title"><span class="grow">考生文件夹　·　模拟资源管理器</span>${btn('−', "view('min')", 'ctl')}${btn('□', 'big=!big;render()', 'ctl')}${btn('×', "view('exam')", 'close')}</div><div class="row address">${btn('◀', "view('exam')")}<span>📁　计算机　▸　本地磁盘 (C:)　▸　C_EXAM　▸　${esc(S.id)}</span></div><div class="tools">${btn('打开', 'openFile(sel)')}${btn('查看试题', "view('exam')")}${btn('工具箱', 'toolsBox()')}<span class="grow"></span><small class="hideSm">双击文件，或选中后点“打开”</small></div><div style="display:flex;min-height:0" class="grow"><div class="side">⭐ 收藏夹<br>　⤓ 下载<br>　▣ 桌面<br><br>📚 库<br>　▤ 文档<br>　▧ 图片<br><br>🖥️ 计算机<br>　▰ 本地磁盘 (C:)<br>　▰ 本地磁盘 (D:)</div><div class="grow scroll"><div class="file filehead"><span>名称</span><span>修改日期</span><span>类型</span><span>大小</span></div>${files().map((f, i) => {
        let e = f.split('.')[1], t = names.indexOf(f.split('.')[0]), d = S.changed[t] || S.start;
        return `<button class="file ${sel === f ? 'sel' : ''}" onclick="selectFile(this,'${f}')" ondblclick="openFile('${f}')"><span><i class="ico ${e}">${({ sln: '∞', c: 'Ⓒ', suo: '◫', dat: '▤' })[e] || '📁'}</i>${f}</span><span>${date} ${new Date(d).toTimeString().slice(0, 5)}</span><span>${({ sln: 'Microsoft Visual Studio Solution', suo: 'Visual Studio Solution User Options', c: 'C Source', dat: 'DAT 文件' })[e] || '文件夹'}</span><span>${e ? (e === 'suo' ? '11 KB' : '1 KB') : ''}</span></button>`;
    }).join('')}</div></div><div class="strip"><span id="fileinfo">${files().length} 个对象　${sel}</span>双击 .sln 打开解决方案</div></section>`;
}

function selectFile(el, f) {
    $('.file.sel')?.classList.remove('sel');
    el.classList.add('sel');
    sel = f;
    $('#fileinfo').textContent = f;
}

function openFile(f) {
    if (!files().includes(f)) {
        toast('请先选择文件。');
        return;
    }
    let [n, e] = f.split('.'), t = names.indexOf(n);
    if (e === 'dat') {
        message(f, `<pre class="source">${esc((n === 'in' ? inputs : S.out).join('\n'))}</pre>`);
        return;
    }
    if (e !== 'sln' && e !== 'c') {
        message('打开提示', '这是工程的辅助文件或目录。请打开同名 .sln 解决方案。');
        return;
    }
    if (S.opened >= 0) {
        if (S.opened === t && S.sln === (e === 'sln')) {
            view('vs');
            return;
        }
        ask('切换工程', '当前 VS 窗口还未关闭。请先关闭，再打开新的文件。', "view('vs')", '返回 VS');
        return;
    }
    S.opened = t;
    S.source = e === 'c';
    S.sln = !S.source;
    S.expanded = false;
    S.draft = S.code[t];
    output = S.sln ? '已加载解决方案。请展开左侧“源文件”，双击 ' + n + '.c。' : '仅打开了源文件，不能运行。请关闭窗口后打开 ' + n + '.sln。';
    view('vs');
}

function dirty() { return S.opened >= 0 && S.code[S.opened] !== S.draft; }

function vs() {
    let t = S.opened, n = names[t], f = n + '.c';
    return `<section class="window vs col"><div class="title"><span class="grow">${S.sln ? n : f} - Microsoft Visual C++ 2010 学习版（模拟）</span>${btn('−', "view('folder')", 'ctl')}${btn('×', 'closeVS()', 'close', false, 'title="关闭 VS"')}</div>
 <div class="bar">${btn('文件(F)', 'fileMenu()')}${btn('▣ 保存', 'saveCode()', '', !S.source)}${btn('▶ 启动调试', 'runCode()', '', '', 'title="Ctrl + F5"')}<span class="hideSm">Debug　▾　 Win32　▾</span>${btn('查看题目', 'showQuestion()')}${btn('还原素材', 'restoreSrc()')}<span class="grow"></span>${btn('关闭 VS', 'closeVS()')}</div>
 <div class="idebody"><div class="tree"><div class="pane hideSm">解决方案资源管理器</div>${S.sln ? `<div class="hideSm">　解决方案 “${n}” (1 个项目)<br>　◢ <b>${n}</b><br>　　 ▸ 外部依赖项<br>　　 ▸ 📁 头文件</div>${btn((S.expanded ? '　　▾ 📂 ' : '　　▸ 📁 ') + '源文件', 'S.expanded=!S.expanded;render()')}${S.expanded ? `<button class="${S.source ? 'chosen' : ''}" onclick="if(matchMedia('(pointer:coarse)').matches)openSource()" ondblclick="openSource()">　　　 Ⓒ ${f}</button>` : ''}<div class="hideSm">　　 ▸ 📁 资源文件</div>` : '　杂项文件<br>　Ⓒ ' + f}</div>
 <div class="col" style="min-width:0">${S.source ? `<div class="tabfile" id="tabfile">${f}${dirty() ? ' *' : ''}</div><div class="row hideSm" style="background:#f2f3f4;padding:3px">　(全局范围)　<span class="grow"></span> ◈　fun(int n)　　　</div><div class="workarea"><pre id="paint" aria-hidden="true"></pre><textarea aria-label="C 源代码" id="code" spellcheck="false" wrap="off" autocapitalize="off" autocomplete="off" maxlength="14000"></textarea></div>` : '<div class="grow center" style="color:#e0eaff">展开“源文件”，双击 ' + f + ' 打开代码</div>'}
 <div class="output col"><div class="pane">输出　·　砺石 MiniC</div><pre id="out" class="scroll">${esc(output || 'Ctrl+S 保存　　Ctrl+F5 运行')}</pre></div></div></div></section>`;
}

function openSource() {
    S.source = true;
    output = ['替换 ___1___、___2___、___3___，不要增删行。', '仅修改三处 found 标记的下一行。', '只编辑 fun 函数体。保存并运行后生成 out.dat。'][S.opened];
    render();
    $('#code').focus({ preventScroll: true });
}

function highlight(code) {
    let re = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|___\d___|#\w+|\b(?:double|void|int|float|long|char|return|if|else|for|while|do|break|continue|static|const|short)\b/g;
    let p = 0, s = '';
    for (let m of code.matchAll(re)) {
        let a = m[0];
        s += esc(code.slice(p, m.index)) + `<span class="${a[0] === '/' ? 'com' : a[0] === '_' ? 'gap' : /['"]/.test(a[0]) ? 'str' : 'kw'}">${esc(a)}</span>`;
        p = m.index + a.length;
    }
    return s + esc(code.slice(p)) + '\n';
}

function editorInit() {
    let el = $('#code'), paint = $('#paint');
    el.value = S.draft;
    el.setSelectionRange(0, 0);
    el.scrollTop = 0;
    el.onscroll = () => {
        paint.scrollTop = el.scrollTop;
        paint.scrollLeft = el.scrollLeft;
    };
    el.oninput = () => {
        S.draft = el.value;
        paint.innerHTML = highlight(el.value);
        el.onscroll();
        $('#tabfile').textContent = names[S.opened] + '.c' + (dirty() ? ' *' : '');
        store();
    };
    el.onkeydown = e => { if (e.key === 'Tab') {
        e.preventDefault();
        el.setRangeText('    ', el.selectionStart, el.selectionEnd, 'end');
        el.oninput();
    } };
    el.oninput();
}

function stateOut(msg, bad = false) {
    output = msg;
    let o = $('#out');
    if (o) {
        o.textContent = msg;
        o.style.color = bad ? '#b31513' : '#153355';
        o.scrollTop = 0;
    }
}

function saveCode() {
    let t = S.opened;
    if (!S.source || t < 0)
        return false;
    try {
        checkTemplate(t, S.draft);
    }
    catch (e) {
        stateOut('保存失败　' + e.message, true);
        return false;
    }
    if (dirty()) {
        S.code[t] = S.draft;
        S.changed[t] = Date.now();
        if (t === 2)
            S.out = null;
    }
    store();
    $('#tabfile').textContent = names[t] + '.c';
    stateOut('已保存 ' + names[t] + '.c　' + (t === 2 && !S.out ? '请运行程序生成 out.dat。' : '') + (cache ? '' : '浏览器存储不可用，仅本次页面有效。'));
    return true;
}

function closeVS() {
    if (dirty()) {
        box('Microsoft Visual C++ 2010 学习版', `是否保存对以下各项的更改？<pre class="source">${names[S.opened]}.sln\n　${names[S.opened]}\n　　${names[S.opened]}.c</pre>` + row(btn('是(Y)', 'closeBox();if(saveCode())unloadVS()'), btn('否(N)', 'unloadVS()'), btn('取消', 'closeBox()')));
        return;
    }
    unloadVS();
}

function unloadVS() {
    S.opened = -1;
    S.source = false;
    S.draft = '';
    output = '';
    view('folder');
}

function fileMenu() { box('文件', row(btn('保存 Ctrl+S', 'closeBox();saveCode()', '', !S.source), btn('下载源代码', "closeBox();download(names[S.opened]+'.c',S.draft)"), btn('关闭 VS', 'closeBox();closeVS()'))); }

function sourceView(t) { box('原始素材 · ' + names[t] + '.c', `<pre class="source">${highlight(initial[t])}</pre>` + row(btn('下载原始 .c', `download(names[${t}]+'.c',initial[${t}])`), pri('返回', 'closeBox()')), 740); }

function showQuestion() { box('第 ' + (41 + S.opened) + ' 题　' + titles[S.opened + 1], desc[S.opened] + row(pri('返回编辑', 'closeBox()')), 640); }

function restoreSrc() { ask('还原素材', '将用原始素材替换当前编辑框。已保存版本会保留到下次保存。', 'S.draft=initial[S.opened];closeBox();render()'); }

function runCode() {
    if (!S.sln) {
        message('无法启动', '单独打开 .c 文件不能运行。请关闭当前窗口，再双击 ' + names[S.opened] + '.sln。');
        return;
    }
    if (!S.source) {
        stateOut('请先展开“源文件”，双击 .c 打开代码。', true);
        return;
    }
    if (!saveCode())
        return;
    let t = S.opened;
    try {
        compile(t, S.code[t]);
    }
    catch (e) {
        stateOut('生成失败　' + e.message + '\n请检查代码是否符合砺石 MiniC 支持的语法。', true);
        return;
    }
    box(names[t] + '.exe　·　模拟控制台', `<form onsubmit="event.preventDefault();executeCode()"><div class="console">Input n: <input type="number" step="1" id="n" aria-label="输入 n" min="${[3, 5, 2][t]}" max="${[500, 49, 100][t]}" required value="${[30, 20, 8][t]}"><br><br>输入整数后按 Enter（${['3~500', '5~49', '2~100'][t]}）</div><div class="actions"><button class="primary">运行</button>${btn('取消', 'closeBox()')}</div></form>`);
    $('#n').focus();
    $('#n').select();
}

function executeCode() {
    let n = +$('#n').value, t = S.opened;
    try {
        let r = evaluate(t, S.code[t], n);
        if (t === 2)
            S.out = r.results;
        store();
        let msg = 'Input n: ' + n + '\n' + r.text + '\n\n程序已正常退出，返回值 0。' + (t === 2 ? '\n已在模拟考生文件夹生成 out.dat。' : '');
        stateOut(msg);
        box(names[t] + '.exe　·　模拟控制台', `<pre class="console">${esc(msg)}</pre>运行结束不代表答案正确，完整退出后可核对样例。` + row(pri('关闭', 'closeBox()')));
    }
    catch (e) {
        closeBox();
        stateOut('运行失败　' + e.message + '\n本次没有生成新结果。', true);
    }
}

function toolsBox() {
    const t = S.tab - 1;
    box('工具箱', '<p>代码由砺石 MiniC 运行。模拟考场和日常练习使用独立的虚拟文件，不会替换编辑器里的程序。</p>' +
        '<p>双击 .sln 打开解决方案，再展开“源文件”。Ctrl+S 保存，Ctrl+F5 运行。Mac 也可用 ⌘+S 和 ⌘+Enter。</p>' +
        row(btn('下载已保存的 .c', 'downloadCode()', '', t < 0), btn('下载 out.dat', 'downloadResults()', '', !S.out), pri('返回', 'closeBox()')), 600);
}

function downloadCode() {
    const t = S.tab - 1;
    if (t >= 0)
        download(names[t] + '.c', S.code[t]);
}

function downloadResults() {
    if (S.out)
        download('out.dat', S.out.join('\n') + '\n');
}
document.addEventListener('keydown', e => {
    if (S.page !== 'desk')
        return;
    if (expired && e.key !== 'Enter' && e.key !== 'Tab' && e.key !== ' ') {
        return;
    }
    if (S.mc === 1 && !dlg.firstChild && !e.ctrlKey && !e.metaKey && !e.altKey && ['Enter', ' ', 'Tab', 'ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'a', 'b', 'c', 'd'].includes(e.key)) {
        e.preventDefault();
        return;
    }
    if (dlg.firstChild) {
        if (e.key === 'Escape' && !expired)
            closeBox();
        return;
    }
    if (S.view === 'vs' && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveCode();
    }
    if (S.view === 'vs' && (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter'))) {
        e.preventDefault();
        runCode();
    }
    if (S.view === 'folder' && e.key === 'Enter' && document.activeElement?.classList.contains('file')) {
        e.preventDefault();
        openFile(document.activeElement.querySelector('span').lastChild.textContent);
    }
});
document.addEventListener('pointerdown', e => {
    let bar = e.target.closest('.tabs'), win = bar?.parentElement;
    if (!bar || big || e.target.closest('button') || innerWidth <= 950)
        return;
    let x = e.clientX - win.offsetLeft, y = e.clientY - win.offsetTop;
    bar.setPointerCapture(e.pointerId);
    bar.onpointermove = m => {
        win.style.left = Math.max(0, Math.min(m.clientX - x, innerWidth - win.offsetWidth)) + 'px';
        win.style.top = Math.max(0, Math.min(m.clientY - y, win.parentElement.clientHeight - win.offsetHeight)) + 'px';
    };
    bar.onlostpointercapture = () => bar.onpointermove = null;
});
