function download(name, txt) {
    let a = document.createElement('a'), url = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' }));
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
}

function reset() {
    try {
        localStorage.removeItem(key);
    }
    catch { }
    old = null;
    activeTasks = activatePrograms(null, false);
    S = fresh();
    expired = false;
    big = false;
    sel = '';
    output = '';
    closeBox();
    render();
}
// Keep only scores and duration across attempts, never names, seat numbers or code.
const historyKey = 'cc2010.mock.history.v1';

function pastAttempts() {
    try {
        const list = JSON.parse(localStorage.getItem(historyKey));
        return Array.isArray(list) ? list.slice(0, 20) : [];
    }
    catch {
        return [];
    }
}

function rememberAttempt() {
    const summary = {
        stop: S.stop, random: S.paper === 'random', wrong: S.paper === 'wrong',
        seconds: Math.floor((S.stop - S.start) / 1000),
        score: bank.filter((q, i) => S.answer[i] === q[2] && !(S.dont || []).includes(i)).length,
        programs: [40, 41, 42].filter(done).length
    };
    try {
        localStorage.setItem(historyKey, JSON.stringify([summary, ...pastAttempts()].slice(0, 20)));
    }
    catch {
        toast('浏览器未保存历史摘要，请导出本次记录。');
    }
}

function historyBox() {
    const list = pastAttempts();
    const rows = list.map(x => `<tr>
    <td>${esc(new Date(+x.stop).toLocaleString('zh-CN'))}</td>
    <td>${x.wrong ? '错题' : x.random ? '随机' : '固定'}</td><td>${esc(timeFmt(+x.seconds))}</td>
    <td>${+x.score}/40</td><td>${+x.programs}/3</td></tr>`);
    box('本机历史记录', (list.length ?
        '<p>仅保留最近 20 场的摘要。程序题统计完成数。</p><table class="summary"><tr><th>交卷时间</th><th>卷型</th><th>用时</th><th>选择题</th><th>程序题</th></tr>' +
            rows.join('') + '</table>' : '<p>还没有交卷记录。</p>') +
        row(btn('清空历史摘要', 'clearHistory()', '', !list.length), pri('返回', 'closeBox()')), 650);
}

function clearHistory() {
    ask('清空历史摘要', '仅删除本机历次考试的分数和用时摘要，当前答卷会保留。', "localStorage.removeItem(historyKey);historyBox()");
}

function wrongAnswers() {
    return bank.flatMap((q, i) => {
        if (!q[4]) return [];
        const marked = (S.dont || []).includes(i);
        const got = S.answer[i];
        if (marked) return [{ id: q[4], choice: -1, dont: true }];
        if (got != null && got !== q[2]) {
            // 错题卷打乱选项后，按内容还原自测题库的选项下标。
            const source = examPool().find(item => item.id === q[4]);
            const choice = source ? source.options.indexOf(q[1][got]) : got;
            if (choice >= 0) return [{ id: q[4], choice }];
        }
        return [];
    });
}

function reviewAction() {
    if (parent === window || !wrongAnswers().length)
        return '';
    return btn('加入砺石错题本', 'reviewWrong()');
}

function reviewWrong() {
    ask('加入自测错题本', '仅加入题库中尚未在自测作答的错题，保留已有答案。加入后回到砺石的自测页。', 'sendWrong()');
}

function sendWrong() {
    const origin = location.protocol === 'file:' ? '*' : location.origin;
    parent.postMessage({ type: 'akmon:review-wrong', answers: wrongAnswers() }, origin);
    closeBox();
}

function taskHint(t) {
    if (activeTasks[t]) return activeTasks[t].hint;
    const wrong = S.paper === 'wrong';
    return [
        wrong ? '从 3 开始试除，计数初值为 0，不统计素数 2。' : '从 3 开始试除，初值 1 代表素数 2。内层循环正常结束时 j 等于 i。',
        '每轮先累加，再筛选' + (wrong ? '除以 5 余 3' : '除以 4 余 2') + '的部分和，最后把当前项增加 5。',
        '奇数项为正，偶数项为负，共 ' + (wrong ? '2n' : 'n') + ' 对。使用 1.0 避免整数除法，运行后检查 out.dat。'
    ][t];
}
function report() {
    const dont = S.dont || [];
    let score = bank.filter((q, i) => q[2] === S.answer[i] && !dont.includes(i)).length;
    let checks = names.map((_, t) => done(t + 40) ? assess(t, S.code[t], S.out) : '未作答');
    let qs = bank.map(([q, a, right, why, id, tags], i) => {
        const marked = dont.includes(i);
        let got = S.answer[i], ok = right === got && !marked;
        const verdict = ok ? '✓' : marked ? '不会' : got == null ? '未答' : '✗';
        return `<details class="item" data-ok="${ok}"><summary><b class="${ok ? 'correct' : 'red'}">${verdict}</b>　${i + 1}. ${esc(q.split('\n')[0])} ${S.mark.includes(i) ? '　⚑' : ''}${(tags || []).slice(0, 3).map(t => '<span class="tag">' + esc(t) + '</span>').join('')}</summary><pre>${esc(q)}\n${esc(a.map((v, j) => choices[j] + '. ' + v).join('\n'))}</pre>你的答案 <b>${choices[got] || '未答'}</b>${marked ? '（标记不会）' : ''}　正确答案 <b class="correct">${choices[right]}</b><p>${esc(why)}</p></details>`;
    }).join('');
    const lost = tagStats(bank, S.answer, dont);
    const progLost = names.map((_, t) => {
        const m = /样例通过 (\d+) \/ (\d+)/.exec(checks[t] || '');
        return done(40 + t) && !(m && m[1] === m[2]) ? titles[t + 1] : '';
    }).filter(Boolean);
    const lostHTML = (lost.length || progLost.length)
        ? '<div class="lostbox"><b>本次失分点</b><div class="tags">' +
          lost.slice(0, 16).map(x => '<span class="tag lost-tag">' + esc(x.tag) + ' ×' + x.n + '</span>').join('') +
          progLost.map(x => '<span class="tag lost-tag">' + esc(x) + ' ×1</span>').join('') +
          '</div><p class="muted">按做错、标记「不会」和未作答的题统计。</p></div>'
        : '<div class="lostbox"><b>本次失分点</b><p class="muted">全对，没有失分点。</p></div>';
    return `<article class="report"><h2>模拟结束　·　练习复盘</h2><p>已完成交卷、退出系统和退出登录。正式考试请保持电脑开机，听从监考老师安排。</p><div class="info">${S.auto ? '到时收卷' : '主动交卷'}　用时 ${timeFmt(Math.floor((S.stop - S.start) / 1000))}　·　选择题 <b>${score} / 40 分</b>　·　程序题完成 ${[40, 41, 42].filter(done).length} / 3</div>${lostHTML}<div class="bar">${btn('历史记录', 'historyBox()')}${reviewAction()}${btn('导出练习记录', 'exportReport()')}${btn('再练一次', "ask('重新练习','这会替换本场答卷，历史摘要仍会保留。请先按需导出。','reset()')")}${btn('清除本场记录', "ask('清除记录','将清除本次练习数据并返回初始页。','reset()')")}</div><h3>程序题　<span class="muted">仅检查部分样例，不折算学校主观题得分</span></h3>
 ${names.map((name, t) => `<div class="sub"><b>${t + 41}　${titles[t + 1]}（${[18, 18, 24][t]} 分）</b>　${esc(checks[t])}</div><p>${desc[t]}</p><p>${esc(taskHint(t))}</p><details><summary>查看我的代码与参考写法</summary>我的代码<pre>${esc(S.code[t])}</pre>${btn('下载我的 ' + name + '.c', `download('${name}.c',S.code[${t}])`)}<p>参考写法</p><pre>${highlight(solution[t])}</pre>${t === 2 && S.out ? '<p>out.dat</p><pre>' + esc(S.out.join('\n')) + '</pre>' : ''}</details>`).join('')}
 <h3>选择题解析　<label class="muted"><input type="checkbox" onchange="document.querySelectorAll('.item[data-ok=true]').forEach(e=>e.hidden=this.checked)"> 只看错题和未答题</label></h3>${qs}
 <p class="muted">非官方离线练习。题目来自砺石自测和自编模拟题，含参数变式。MiniC 支持 C 语言的子集，样例结果只供复习参考。</p></article>`;
}

function exportReport() {
    let text = 'C 语言机考模拟练习记录\n用时 ' + timeFmt(Math.floor((S.stop - S.start) / 1000)) + '\n选择题 ' + bank.filter((q, i) => S.answer[i] === q[2]).length + ' / 40\n';
    bank.forEach(([q, a, r, why], i) => text += '\n' + (i + 1) + '. ' + q + '\n' + a.map((v, j) => choices[j] + '. ' + v).join('\n') + '\n作答 ' + (choices[S.answer[i]] || '未答') + '　答案 ' + choices[r] + '　' + why + '\n');
    names.forEach((n, t) => text += '\n' + (41 + t) + ' ' + titles[t + 1] + ' ' + (activeTasks[t]?.title || '') + '　' + (done(40 + t) ? assess(t, S.code[t], S.out) : '未作答') + '\n解析　' + taskHint(t) + '\n我的代码\n' + S.code[t] + '\n参考代码\n' + solution[t] + '\n');
    download('C语言模拟练习记录.txt', '\uFEFF' + text + '\nout.dat\n' + (S.out || ['缺失']).join('\n'));
}
render();
