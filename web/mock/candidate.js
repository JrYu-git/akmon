/* Only keep the candidate in the current frame. Never put the form or photo in S. */
'use strict';

let candidate = null;
let draftPhoto = null;
let editFrom = 'login';
let revealTimer;

function forgetCandidate() {
    clearTimeout(revealTimer);
    candidate = draftPhoto = null;
    S.id = '';
}

function nameOf() {
    return candidate ? esc(candidate.name) : '模拟考生';
}

function loginFields(returning) {
    const hint = returning ? '本场模拟已交卷，请点右下角退出。' :
        candidate ? '资料已预填，请核对准考证号。' : '可使用演示号 11005，或预填个人资料。';
    return `<form autocomplete="off" onsubmit="event.preventDefault();nextID()">
        <label for="id">准考证号：</label>
        <input autocomplete="off" required inputmode="numeric" id="id" maxlength="20"
            placeholder="请输入准考证号" value="${returning ? '' : esc(S.id)}">
        <small>${hint}</small>
        <div class="login-actions"><button class="primary">下一步</button>
        ${returning ? '' : btn(candidate ? '修改考生信息' : '预填考生信息', 'editCandidate()', 'link')}
        ${!returning && candidate ? btn('清除', 'clearCandidate()', 'link') : ''}</div></form>`;
}

function clearCandidate() {
    ask('清除考生信息', '清除本次预填的准考证号、姓名、身份证号和照片？已保存的答卷不受影响。',
        "forgetCandidate();closeBox();S.page='login';render()", '清除');
}

function editCandidate() {
    editFrom = S.page;
    const ticket = $('#id')?.value.trim() || S.id;
    if (!candidate) S.id = ticket;
    const info = candidate || { name: '', documentNo: '', ticket };
    draftPhoto = info.photo ? { ...info.photo } : null;
    S.page = 'profile';
    root.innerHTML = panel('预填考生信息', `
        <form id="candidateForm" autocomplete="off" onsubmit="event.preventDefault();saveCandidate()">
        <div class="profile-intro">仅供本次模拟使用。建议使用虚构资料，身份证号和照片可留空。</div>
        <div class="candidate-layout">
          <div class="photo-editor">
            ${photoFrame()}
            <input id="photoFile" type="file" accept="image/jpeg,image/png,image/webp" hidden onchange="loadPortrait(this)">
            <div class="photo-buttons">${btn('选择照片', "document.getElementById('photoFile').click()", '', false, 'id="choosePhoto"')}
              ${btn('移除', 'draftPhoto=null;showPortrait()', 'link', false, 'id="removePhoto"')}</div>
            <small id="photoHelp">JPG / PNG / WebP · 10 MB 内</small>
          </div>
          <div class="candidate-fields">
            <label for="ticket">准考证号</label>
            <input id="ticket" required maxlength="20" inputmode="numeric" autocomplete="off" placeholder="1 至 20 位数字" value="${esc(info.ticket)}">
            <label for="fullName">考生姓名</label>
            <input id="fullName" required maxlength="32" placeholder="请输入姓名" autocomplete="off" value="${esc(info.name)}">
            <label for="documentNo">身份证号 <small>选填</small></label>
            <input id="documentNo" maxlength="24" spellcheck="false" autocapitalize="characters" autocomplete="off"
                placeholder="15 或 18 位，末位可为 X" value="${esc(info.documentNo)}">
            <small>确认页默认隐藏中间号码，仅检查格式。</small>
          </div>
        </div>
        <div id="cropTools" hidden>${[['zoom','缩放',100,250],['x','左右',0,100],['y','上下',0,100]].map(([key,label,min,max]) =>
            `<label>${label}<input type="range" min="${min}" max="${max}" id="crop-${key}" oninput="draftPhoto.${key}=+this.value;showPortrait()"></label>`).join('')}</div>
        <div role="alert" id="profileError" class="red"></div>
        <div class="profile-privacy">资料仅在当前页面使用，不上传，不写入答卷。刷新后以模拟身份续考。</div>
        </form>`,
        row(btn('取消', 'cancelCandidate()'), '<button form="candidateForm" class="primary" id="useCandidate">保存并返回</button>'));
    showPortrait();
    $('#ticket').focus();
    window.scrollTo(0,0);
}

function photoFrame() {
    return `<div class="id-photo"><div class="avatar" aria-label="默认头像" role="img"></div>
        <canvas id="portrait" width="360" height="450" hidden role="img" aria-label="考生证件照"></canvas></div>`;
}

function showPortrait() {
    const editing = S.page === 'profile';
    const photo = editing ? draftPhoto : candidate?.photo;
    const canvas = $('#portrait');
    canvas.hidden = !photo;
    $('.id-photo .avatar').hidden = !!photo;
    if (editing) {
        $('#removePhoto').hidden = $('#cropTools').hidden = !photo;
        $('#choosePhoto').textContent = photo ? '更换照片' : '选择照片';
        if (photo) for (const key of ['zoom','x','y']) $('#crop-'+key).value = photo[key];
    }
    if (!photo) return;
    const { source, zoom, x, y } = photo;
    const scale = Math.max(canvas.width / source.width, canvas.height / source.height) * zoom / 100;
    const w = source.width * scale, h = source.height * scale;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(source, (canvas.width-w)*x/100, (canvas.height-h)*y/100, w,h);
}

async function loadPortrait(input) {
    const file = input.files[0];
    if (!file) return;
    input.value = '';
    const error = $('#profileError');
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 10*1024*1024) {
        error.textContent = '请选择不超过 10 MB 的 JPG、PNG 或 WebP 照片。';
        return;
    }
    error.textContent = '';
    const save = $('#useCandidate'), choose = $('#choosePhoto'), remove = $('#removePhoto');
    save.disabled = choose.disabled = remove.disabled = true;
    choose.textContent = '读取中…';
    let bitmap;
    try {
        bitmap = await createImageBitmap(file);
        if (!input.isConnected) return;
        // Keep only resized pixels in memory, not the original file or its metadata.
        const source = document.createElement('canvas');
        const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
        source.width = Math.max(1, Math.round(bitmap.width*ratio));
        source.height = Math.max(1, Math.round(bitmap.height*ratio));
        source.getContext('2d').drawImage(bitmap,0,0,source.width,source.height);
        draftPhoto = { source, zoom: 100, x: 50, y: 50 };
    } catch {
        error.textContent = '照片读取失败，请换一张可正常打开的照片。';
    } finally {
        bitmap?.close();
        save.disabled = choose.disabled = remove.disabled = false;
        if (input.isConnected) showPortrait();
    }
}

function cancelCandidate() {
    draftPhoto = null;
    S.page = editFrom;
    render();
}

function saveCandidate() {
    if ($('#useCandidate').disabled) return;
    const ticket = $('#ticket').value.trim();
    const name = $('#fullName').value.trim();
    const documentNo = $('#documentNo').value.replace(/\s/g,'').toUpperCase();
    function invalid(id, message) {
        $('#profileError').textContent = message;
        $(id).focus();
    }
    if (!/^\d{1,20}$/.test(ticket)) return invalid('#ticket', '准考证号须为 1 至 20 位数字。');
    if (!name) return invalid('#fullName', '请输入考生姓名。');
    if (documentNo && !/^(?:\d{15}|\d{17}[0-9X])$/.test(documentNo))
        return invalid('#documentNo', '身份证号应为 15 位数字或 18 位号码，末位可为 X。也可以留空。');
    candidate = { ticket, name, documentNo, photo: draftPhoto };
    S.id = ticket;
    cancelCandidate();
    if (S.page === 'login') $('#id').select();
}

function maskDocument(number) {
    return number ? number.slice(0,3) + '*'.repeat(number.length-7) + number.slice(-4) : '未填写';
}

function toggleDocument(show) {
    clearTimeout(revealTimer);
    const field = $('#documentDisplay');
    if (!field || !candidate?.documentNo) return;
    field.textContent = show ? candidate.documentNo : maskDocument(candidate.documentNo);
    $('#revealDocument').textContent = show ? '隐藏' : '查看';
    $('#revealDocument').setAttribute('aria-pressed', String(show));
    if (show) revealTimer = setTimeout(() => toggleDocument(false), 10000);
}
window.addEventListener('blur', () => toggleDocument(false));
document.addEventListener('visibilitychange', () => {
    if (document.hidden) toggleDocument(false);
});

function confirmPage() {
    const doc = candidate?.documentNo;
    return panel('考生信息确认', `
        <div class="candidate-subject"><strong>C 语言程序设计</strong><span>上机考试　·　离线模拟</span></div>
        <div class="candidate-layout verify-info">
          ${photoFrame()}
          <dl class="verify-fields">
            <div><dt>准考证号</dt><dd class="verify-no">${esc(S.id)}</dd></div>
            <div><dt>考生姓名</dt><dd>${nameOf()}</dd></div>
            <div><dt>身份证号</dt><dd class="verify-document"><span id="documentDisplay">${candidate ? maskDocument(doc) : '模拟证件'}</span>
              ${doc ? btn('查看', "toggleDocument(this.getAttribute('aria-pressed')!=='true')", 'link', false, 'id="revealDocument" aria-pressed="false" aria-controls="documentDisplay"') : ''}</dd></div>
          </dl>
        </div>
        <div class="verify-note">请核对${candidate?.photo ? '照片和' : ''}考生信息，确认后进入考试须知。</div>`,
        row(btn('重输准考证号', "S.page='login';render()"), btn(candidate ? '修改信息' : '预填考生信息', 'editCandidate()'),
            pri('确认', 'confirmCandidate()')));
}

function confirmCandidate() {
    // The desk and hand-in receipt only need the name and ticket.
    clearTimeout(revealTimer);
    if (candidate) candidate = { name: candidate.name, ticket: candidate.ticket };
    S.page='guide';
    render();
}

// The course keeps this frame alive. Clear unfinished registration when leaving it.
window.addEventListener('message', event => {
    if (event.source !== parent || event.data?.type !== 'akmon:hide-mock') return;
    if (!['login', 'profile', 'confirm', 'guide'].includes(S.page)) return;
    if (S.page === 'guide' && !candidate) return;
    forgetCandidate();
    closeBox();
    S.page = 'login';
    render();
});
