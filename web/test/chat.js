/* chat.js 的测试：纯逻辑 + 用本地假服务器跑真实的 HTTP/SSE 路径。
   node test/chat.js */
const http = require('http');
const Chat = require('../chat.js');

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('ok    ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra ? '\n      ' + extra : '')); }
}

/* ---------------- 纯逻辑 ---------------- */

ok('endpoint 补 /chat/completions', Chat.endpoint('https://api.deepseek.com/v1') === 'https://api.deepseek.com/v1/chat/completions');
ok('endpoint 已经完整就不动', Chat.endpoint('https://x/v1/chat/completions') === 'https://x/v1/chat/completions');
ok('endpoint 去掉尾部斜杠', Chat.endpoint('https://x/v1///') === 'https://x/v1/chat/completions');
ok('空地址会报配置错误', (() => {
  try { Chat.endpoint(''); return false; } catch (e) { return e.kind === 'config'; }
})());

const msgs = Chat.buildMessages(
  { lessonId: 3, lessonTitle: '表达式、运算符、优先级', code: 'int a = 7 / 2;', lastError: '第 5 行: 没有声明过' },
  '为什么是 3 不是 3.5？', [], 'chat'
);
ok('messages 第一条是 system', msgs[0].role === 'system' && msgs[0].content.includes('C89'));
ok('最后一条是 user 且带问题', msgs[msgs.length - 1].role === 'user' && msgs[msgs.length - 1].content.includes('为什么是 3'));
ok('上下文里有课程名', msgs[msgs.length - 1].content.includes('第 3 课'));
ok('上下文里有代码块', msgs[msgs.length - 1].content.includes('```c'));
ok('上下文里有报错', msgs[msgs.length - 1].content.includes('没有声明过'));

const noCtx = Chat.buildMessages({}, '', [], 'error');
ok('没有代码也能生成消息（用预设问句）', noCtx[noCtx.length - 1].content.includes('报错是什么意思'));

const big = Chat.buildMessages({ code: 'x'.repeat(9000) }, '问', [], 'chat');
ok('超长代码会被截断并注明', big[big.length - 1].content.includes('已截断'));

const withImg = Chat.buildMessages({ code: 'int a;' }, '这报错啥意思', [], 'chat',
  [{ dataUrl: 'data:image/jpeg;base64,AAAA' }, { dataUrl: 'data:image/png;base64,BBBB' }]);
const lastMsg = withImg[withImg.length - 1];
ok('带图时 content 变成部件数组', Array.isArray(lastMsg.content) && lastMsg.content.length === 3,
  JSON.stringify(lastMsg.content).slice(0, 80));
ok('图片用 image_url 格式', lastMsg.content[1].type === 'image_url' &&
  lastMsg.content[1].image_url.url.indexOf('data:image/jpeg') === 0);
ok('文字部分仍在最前面', lastMsg.content[0].type === 'text' && lastMsg.content[0].text.indexOf('报错') >= 0);

ok('历史只保留最近 ' + Chat.MAX_HISTORY + ' 条',
  Chat.buildMessages({}, 'q', new Array(30).fill({ role: 'user', content: 'a' }), 'chat').length === 1 + Chat.MAX_HISTORY + 1);

/* SSE 解析 */
const a = Chat.parseSSEBuffer('data: {"x":1}\n\ndata: {"x":2}\ndata: 半');
ok('SSE 切分：只吐出完整的行', a.events.length === 2 && a.rest === 'data: 半');
ok('SSE 心跳/注释行被忽略', Chat.parseSSEBuffer(': ping\ndata: hi\n').events.length === 1);
ok('[DONE] 能识别', Chat.parseSSEEvent('[DONE]').done === true);
ok('delta 内容能取出', Chat.parseSSEEvent('{"choices":[{"delta":{"content":"你"}}]}').text === '你');
ok('坏 JSON 不会炸', Chat.parseSSEEvent('{坏').text === '');
ok('finish_reason=stop 视为结束', Chat.parseSSEEvent('{"choices":[{"delta":{},"finish_reason":"stop"}]}').done === true);
ok('finish_reason=length 也结束，但标成截断', (() => {
  const e = Chat.parseSSEEvent('{"choices":[{"delta":{},"finish_reason":"length"}]}');
  return e.done === true && e.truncated === true;
})());
ok('正常结束不带截断标记', Chat.parseSSEEvent('{"choices":[{"delta":{},"finish_reason":"stop"}]}').truncated === false);
ok('max_tokens 默认给到 2048', Chat.buildPayload({ model: 'm' }, [], true).max_tokens === 2048);
ok('历史最多带 12 条', (() => {
  const hist = [];
  for (let i = 0; i < 30; i++) hist.push({ role: i % 2 ? 'assistant' : 'user', content: 'x' + i });
  const m = Chat.buildMessages({}, '问题', hist, 'chat');
  // system + 最多 12 条历史 + 当前问题
  return m.length <= 1 + Chat.MAX_HISTORY + 1;
})());

/* 错误翻译 */
ok('401 → 密钥问题', Chat.explainHttpError(401, '').kind === 'auth');
ok('402 → 余额问题', Chat.explainHttpError(402, '').kind === 'money');
ok('404 → 地址/模型名', Chat.explainHttpError(404, '').kind === 'notfound');
ok('429 → 限流', Chat.explainHttpError(429, '').kind === 'rate');
ok('500 → 服务商问题', Chat.explainHttpError(500, '').kind === 'server');
ok('余额字样也能识别', Chat.explainHttpError(400, '{"error":"Insufficient Balance"}').kind === 'money');

/* ---------------- 假服务器 ---------------- */

const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', c => body += c);
  req.on('end', () => {
    const path = req.url;

    if (path === '/v1/chat/completions') {
      const payload = JSON.parse(body || '{}');

      if (payload.stream) {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
        // 故意把一行 JSON 切成两段写，测试跨 chunk 拼接
        const parts = [
          'data: {"choices":[{"delta":{"content":"两个"}}]}\n\n',
          'data: {"choices":[{"delta":{"content":" int "}}]}\n\ndata: {"choices":[{"delta":{"con',
          'tent":"相除，结果还是 int。"}}]}\n\n',
          'data: [DONE]\n\n'
        ];
        let i = 0;
        (function next() {
          if (i >= parts.length) { res.end(); return; }
          res.write(parts[i++]);
          setTimeout(next, 8);
        })();
        return;
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message: { content: '好' } }] }));
      return;
    }

    if (path === '/bad/chat/completions') { res.writeHead(401); res.end('{"error":"invalid api key"}'); return; }
    if (path === '/notfound/chat/completions') { res.writeHead(404); res.end('{}'); return; }
    if (path === '/hang/chat/completions') { /* 永远不回 */ return; }
    if (path === '/plain/chat/completions') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message: { content: '这是非流式的回答' } }] }));
      return;
    }
    res.writeHead(500); res.end('boom');
  });
});

function listen() {
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server.address().port)));
}

function runStream(cfg, messages) {
  return new Promise((resolve) => {
    const deltas = [];
    Chat.sendStream(cfg, messages, {
      onDelta: t => deltas.push(t),
      onDone: full => resolve({ kind: 'done', deltas, full }),
      onError: e => resolve({ kind: 'error', err: e }),
      onAbort: full => resolve({ kind: 'abort', full })
    });
  });
}

(async () => {
  const port = await listen();
  const base = 'http://127.0.0.1:' + port;
  const cfg = { baseUrl: base + '/v1', model: 'test', apiKey: 'sk-test' };

  const r1 = await runStream(cfg, [{ role: 'user', content: 'x' }]);
  ok('流式：能收到完整回答', r1.kind === 'done' && r1.deltas.join('') === '两个 int 相除，结果还是 int。', JSON.stringify(r1));
  ok('流式：跨 chunk 的半行能正确拼接', r1.kind === 'done' && r1.deltas.length >= 2, JSON.stringify(r1.deltas));

  const r2 = await runStream({ baseUrl: base + '/bad', model: 'm' }, [{ role: 'user', content: 'x' }]);
  ok('403/401 走 onError 且带人话', r2.kind === 'error' && r2.err.kind === 'auth' && r2.err.message.includes('密钥'), JSON.stringify(r2));

  const r3 = await runStream({ baseUrl: base + '/notfound', model: 'm' }, [{ role: 'user', content: 'x' }]);
  ok('404 提示地址或模型名', r3.kind === 'error' && r3.err.kind === 'notfound');

  const r4 = await runStream({ baseUrl: base + '/plain', model: 'm' }, [{ role: 'user', content: 'x' }]);
  ok('不支持流的接口也能拿到答案', r4.kind === 'done' && r4.full === '这是非流式的回答', JSON.stringify(r4));

  const p = runStream({ baseUrl: base + '/hang', model: 'm' }, [{ role: 'user', content: 'x' }]);
  // 需要拿到 handle 才能 abort，这里直接用 sendStream 的返回值重来一次
  const ctrlPending = new Promise((resolve) => {
    const h = Chat.sendStream({ baseUrl: base + '/hang', model: 'm' }, [{ role: 'user', content: 'x' }], {
      onDone: () => resolve('done'),
      onAbort: () => resolve('abort'),
      onError: () => resolve('error')
    });
    setTimeout(() => h.abort(), 120);
  });
  const aborted = await ctrlPending;
  ok('能中途停止', aborted === 'abort', aborted);

  const t1 = await Chat.testConnection(cfg).then(r => r.ok).catch(e => e.message);
  ok('测试连接：成功', t1 === true, String(t1));

  const t2 = await Chat.testConnection({ baseUrl: base + '/bad', model: 'm' }).then(() => 'wrong').catch(e => e.kind);
  ok('测试连接：失败会给出原因', t2 === 'auth', String(t2));

  const t3 = await Chat.testConnection({ baseUrl: 'http://127.0.0.1:1/v1', model: 'm' }).then(() => 'wrong').catch(e => e.kind);
  ok('连不上会提示可能是 CORS/网络', t3 === 'network', String(t3));

  server.close();
  console.log('\n通过 ' + pass + ' / ' + (pass + fail));
  process.exit(fail ? 1 : 0);
})();
