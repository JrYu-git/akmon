/* 在浏览器里直接读 .docx（就是个 zip + 一段 XML）。
   不联网、不上传，文件不进仓库——谁有文件谁自己导入。
   Node 里也能跑（只用 DecompressionStream + 正则，不依赖 DOMParser）。 */
(function (root) {
  'use strict';

  function u16(b, i) { return b[i] | (b[i + 1] << 8); }
  function u32(b, i) { return (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0; }

  /* 从中央目录里读出每个文件的位置和压缩方式 */
  function readEntries(buf) {
    var b = new Uint8Array(buf);
    var eocd = -1;
    for (var i = b.length - 22; i >= 0 && i > b.length - 66000; i--) {
      if (b[i] === 0x50 && b[i + 1] === 0x4b && b[i + 2] === 0x05 && b[i + 3] === 0x06) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('这不像一个 docx（找不到 zip 结尾）');
    var n = u16(b, eocd + 10);
    var off = u32(b, eocd + 16);
    var out = {};
    for (var k = 0; k < n; k++) {
      if (u32(b, off) !== 0x02014b50) break;
      var method = u16(b, off + 10);
      var csize = u32(b, off + 20);
      var nameLen = u16(b, off + 28);
      var extraLen = u16(b, off + 30);
      var commentLen = u16(b, off + 32);
      var lo = u32(b, off + 42);
      var name = '';
      for (var j = 0; j < nameLen; j++) name += String.fromCharCode(b[off + 46 + j]);
      // 本地头里还有自己的 name/extra 长度，数据起点要从那里算
      var lNameLen = u16(b, lo + 26);
      var lExtraLen = u16(b, lo + 28);
      var start = lo + 30 + lNameLen + lExtraLen;
      out[name] = { method: method, start: start, size: csize };
      off += 46 + nameLen + extraLen + commentLen;
    }
    return { bytes: b, entries: out };
  }

  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('这个浏览器不支持解压（DecompressionStream）。换新版 Edge / Chrome / Safari 试试。');
    }
    var ds = new DecompressionStream('deflate-raw');
    var stream = new Blob([bytes]).stream().pipeThrough(ds);
    var ab = await new Response(stream).arrayBuffer();
    return new Uint8Array(ab);
  }

  async function readFile(buf, want) {
    var z = readEntries(buf);
    var e = z.entries[want];
    if (!e) throw new Error('docx 里没找到 ' + want);
    var slice = z.bytes.subarray(e.start, e.start + e.size);
    if (e.method === 0) return slice;
    if (e.method === 8) return await inflateRaw(slice);
    throw new Error('不认识的压缩方式：' + e.method);
  }

  function decodeXml(s) {
    return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (m, d) { return String.fromCharCode(parseInt(d, 10)); })
      .replace(/&amp;/g, '&');
  }

  /* 从 word/document.xml 里取出段落文本 */
  function xmlToParagraphs(xml) {
    var paras = [];
    var re = /<w:p[ >][\s\S]*?<\/w:p>/g;
    var m;
    while ((m = re.exec(xml))) {
      var one = m[0];
      var text = '';
      var tre = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
      var t;
      while ((t = tre.exec(one))) text += decodeXml(t[1]);
      if (!/<w:t/.test(one)) text = '';          // 空段落
      text = text.replace(/\u00a0/g, ' ');
      if (text.trim()) paras.push(text);
    }
    return paras;
  }

  /* 判断一行像不像代码（和 Python 生成器里的规则保持一致） */
  function looksLikeCode(line) {
    var s = String(line).trim();
    if (!s) return false;
    if (/^(#|\/\*|\*|\/\/)/.test(s)) return true;
    var core = s.replace(/\/\/.*$/, '').trim();
    if (/^(int|void|char|double|float|long|short|for|if|else|while|do|return|main|struct|printf|scanf|strcpy|strlen)\b/.test(core)) return true;
    if (core === '{' || core === '}') return true;
    return /[{};]$/.test(core);
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* 段落 → 可显示的 HTML（代码连成 <pre>） */
  function paragraphsToHtml(paras) {
    var out = [], buf = [];
    function flush() {
      if (buf.length) { out.push('<pre class="doc-code">' + esc(buf.join('\n')) + '</pre>'); buf = []; }
    }
    for (var i = 0; i < paras.length; i++) {
      if (looksLikeCode(paras[i])) buf.push(paras[i]);
      else { flush(); out.push('<p>' + esc(paras[i]) + '</p>'); }
    }
    flush();
    return out.join('\n');
  }

  /* 对外：ArrayBuffer → { title, source, html, paragraphs } */
  async function toDoc(arrayBuffer, sourceName) {
    var xmlBytes = await readFile(arrayBuffer, 'word/document.xml');
    var xml = new TextDecoder('utf-8').decode(xmlBytes);
    var paras = xmlToParagraphs(xml);
    return {
      title: (paras[0] || '导入的文档').slice(0, 40),
      source: sourceName || '导入的 .docx',
      html: paragraphsToHtml(paras),
      paragraphs: paras
    };
  }

  root.DocxImport = { toDoc: toDoc, paragraphsToHtml: paragraphsToHtml, xmlToParagraphs: xmlToParagraphs, looksLikeCode: looksLikeCode };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.DocxImport;
})(typeof globalThis !== 'undefined' ? globalThis : this);
