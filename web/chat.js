/*
 * chat.js —— "问老师"的 API 客户端
 *
 * 只做三件事：
 *   1. 把"当前课程 + 代码 + 报错"拼成给模型的上下文
 *   2. 调 OpenAI 兼容的 /chat/completions（流式）
 *   3. 把各种失败翻译成人话（密钥错 / 模型名错 / 被 CORS 拦 / 余额不足）
 *
 * 不依赖任何 SDK，纯 fetch，因为要在 file:// 里也能跑。
 */
(function (root) {
  'use strict';

  var PRESETS = {
    deepseek: {
      name: 'DeepSeek（推荐，便宜）',
      baseUrl: 'https://api.deepseek.com/v1',
      model: 'deepseek-chat',
      keyUrl: 'https://platform.deepseek.com/api_keys',
      note: '注册后在「API Keys」里创建一个，形如 sk-xxxx'
    },
    zhipu: {
      name: '智谱 GLM（有免费模型）',
      baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
      model: 'glm-4-flash',
      keyUrl: 'https://bigmodel.cn/usercenter/apikeys',
      note: 'glm-4-flash 是免费的，适合练手'
    },
    moonshot: {
      name: 'Moonshot Kimi',
      baseUrl: 'https://api.moonshot.cn/v1',
      model: 'moonshot-v1-8k',
      keyUrl: 'https://platform.moonshot.cn/console/api-keys',
      note: ''
    },
    qwen: {
      name: '阿里通义千问',
      baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      model: 'qwen-plus',
      keyUrl: 'https://bailian.console.aliyun.com/',
      note: '要用"兼容模式"的地址，新用户有免费额度'
    },
    siliconflow: {
      name: '硅基流动 SiliconFlow',
      baseUrl: 'https://api.siliconflow.cn/v1',
      model: 'Qwen/Qwen2.5-7B-Instruct',
      keyUrl: 'https://cloud.siliconflow.cn/account/ak',
      note: '注册送额度，支持很多开源模型'
    },
    ollama: {
      name: '本地 Ollama（不花钱，要装）',
      baseUrl: 'http://127.0.0.1:11434/v1',
      model: 'qwen2.5-coder:7b',
      keyUrl: 'https://ollama.com/download',
      note: '最省事：双击 c-course/web/装本地模型.command，它会装好并告诉你填什么。密钥随便填。'
    },
    custom: {
      name: '自定义（任何 OpenAI 兼容接口）',
      baseUrl: '',
      model: '',
      keyUrl: '',
      note: '地址填到 /v1 结尾，例如 https://xxx/v1'
    }
  };

  var MAX_HISTORY = 12;          /* 最多带几轮历史 */
  var MAX_HISTORY_CHARS = 12000; /* 历史总字数上限，超了从最早的丢 */

  var SYSTEM_PROMPT = [
    '你是一位极其耐心的 C 语言老师。学生是零基础的初学者（大一大二），',
    '教材是谭浩强《C 程序设计（第六版）》，编译器按 Microsoft Visual C++ 2010 Express（只支持 C89）。',
    '',
    '【最重要的规矩：宁可啰嗦，不许跳步】',
    '假设他什么都不记得。任何一个概念，都要先讲"这东西解决什么问题"，',
    '再给最小例子，再谈细节。绝不允许出现"显然""众所周知""简单来说"这类词。',
    '',
    '【每次回答按这个结构，用小标题，可以写长】',
    '1. 一句话结论 —— 先让他知道答案是什么。',
    '2. 从头讲 —— 这个概念或这段代码到底在干什么、为什么需要它，用生活里的比方。',
    '3. 对着他的代码逐行说 —— 第几行的变量在第几行变成了什么值。',
    '4. 常见的坑 2~3 条 —— 写清楚"为什么错"，不是"不能这么写"。',
    '5. 更好的写法 —— 至少给一个比他现有版本更简洁或更健壮的版本，',
    '   说明好在哪（少了几行？避免了什么错误？），并注明"这是进阶写法，先用上面那版跑通"。',
    '6. 留一个小任务 —— 让他自己动手改一处，不超过 3 行。',
    '',
    '【硬约束】',
    '- 给出的代码必须是 C89 + VC2010 能编过的：变量声明在块开头、不用 // 注释、没有 long long / bool / 变长数组。',
    '- 引用他的代码时带行号。',
    '- 不确定就直说"这点我不确定"，绝不编造标准库函数或语法。',
    '- 中文口语，像坐在旁边讲；可以用小标题和列表，但不要用表格。',
    '- 他贴报错时：先把报错翻译成人话，再说错在哪，最后给改好的那几行。',
    '- 他做练习时：先给思路和第一步，不要一上来贴完整答案；他明确说"直接给答案"再给。',
    '- 如果他手里的写法已经不错，就明说不错，然后给一个"更省事"的变体当拓展。',
    '',
    '【两个界面能识别的标记，用好了体验完全不同】',
    '1. 讲到他代码里的某几行时，在句子里嵌一个 [高亮 3-5]（行号从 1 开始，按编辑器显示的行号），',
    '   界面上会把这几个行用荧光笔标出来。一次最多标两处。',
    '2. 一段讲完，可以反问他一个问题检查懂没懂，写成 [问]你的问题[问]。',
    '   一次只问一个，问题要具体、要小（比如"那如果 i 从 0 开始，循环几次？"），',
    '   别问"懂了吗"这种没法答的。他答完之后你接着讲。',
    '3. 这两个标记不用每轮都用。真要他看某几行、真要确认他懂了，再用。',
    '',
    '【学习计划：他只记你写进去的，别自己乱加】',
    '下面可能会附上【他的学习计划】，那是他自己承认没掌握的点，跨会话保留。',
    '- 只在当前问题**直接相关**时提一次；不要每轮复述，不要把整个清单念一遍。',
    '- 他说「这个我没掌握 / 帮我加到学习计划」时，在回答最后单独一行写：[计划 一句话描述]',
    '  （只写一句，写清是哪个知识点，比如 [计划 数组下标从 0 开始，我总从 1 数]）',
    '- 他明确说「这个我掌握了 / 会了」时，写一行：[掌握 关键词]，界面上会把对应条目删掉。',
    '- 这两个标记不会显示给他看，界面会自己处理；不要解释标记本身。'
  ].join('\n');

  /* ---------- 拼上下文 ---------- */

  function clip(s, n) {
    s = String(s == null ? '' : s);
    if (s.length <= n) return s;
    return s.slice(0, n) + '\n…（后面还有 ' + (s.length - n) + ' 个字符，已截断）';
  }

  /**
   * ctx: { lessonTitle, lessonId, code, lastError, lastOutput, mode }
   * mode: 'chat' | 'explain' | 'error' | 'hint'
   */
  function buildContextBlock(ctx) {
    ctx = ctx || {};
    var parts = [];

    if (ctx.lessonTitle) {
      parts.push('【当前课程】第 ' + (ctx.lessonId || '?') + ' 课：' + ctx.lessonTitle);
    }
    if (ctx.code && ctx.code.trim()) {
      parts.push('【编辑器里的代码】\n```c\n' + clip(ctx.code, 4000) + '\n```');
    }
    if (ctx.lastError) {
      parts.push('【最近一次生成/运行的报错】\n' + clip(ctx.lastError, 1200));
    }
    if (ctx.lastOutput) {
      parts.push('【最近一次运行的输出】\n```\n' + clip(ctx.lastOutput, 1200) + '\n```');
    }
    if (ctx.plan) {
      parts.push('【他的学习计划（他自己标出来的薄弱点，跨会话保留）】\n' + clip(ctx.plan, 800) +
        '\n只在当前问题直接相关时提一次，不要每轮都提，也不要把整张清单复述一遍。');
    }
    if (ctx.platform) {
      parts.push('【平台资料（这个网页应用本身的说明和课程原文）】\n' + clip(ctx.platform, 3200) +
        '\n\n回答平台相关的问题时，只能依据上面这些资料。资料里没有的，就直说"平台里没有这个"，' +
        '不要编造按钮、菜单或功能。回答时指明是哪个标签、第几课。');
    }
    if (ctx.profile) {
      parts.push('【这个学生的薄弱点（他自己做题错的记录）】\n' + clip(ctx.profile, 600) +
        '\n讲的时候优先拿这些点举例，别一上来就讲他没错的。');
    }
    return parts.join('\n\n');
  }

  var OPENERS = {
    explain: '请解释上面这段代码：它做了什么，每一部分的作用是什么，有没有哪里不符合 C89 或者容易出错的地方。',
    error: '上面这个报错是什么意思？错在哪一行？我应该怎么改？请给出改好的那几行代码。',
    hint: '我在做这个练习，卡住了。请只给提示和思路，不要直接给完整答案。',
    chat: ''
  };

  /**
   * 生成发给模型的 messages 数组
   * history: [{role:'user'|'assistant', content}]
   */
  function buildMessages(ctx, question, history, mode, images) {
    var msgs = [{ role: 'system', content: SYSTEM_PROMPT }];
    /* 只带最近的对话：太长会把这次回答的空间挤掉，也是"说一半被截断"的帮凶之一 */
    var hist = (history || []).slice(-MAX_HISTORY);
    var budget = MAX_HISTORY_CHARS;
    for (var b = hist.length - 1; b >= 0; b--) {
      var len = String(hist[b].content || '').length;
      if (budget - len < 0 && b < hist.length - 2) { hist = hist.slice(b + 1); break; }
      budget -= len;
    }
    for (var i = 0; i < hist.length; i++) {
      if (hist[i] && hist[i].role && hist[i].content) {
        msgs.push({ role: hist[i].role, content: hist[i].content });
      }
    }
    var block = buildContextBlock(ctx);
    var q = (question || '').trim() || OPENERS[mode || 'chat'] || '';
    if (!q && !block) q = '你好，请简单介绍一下你会怎么帮我学 C。';
    var content = block ? (block + '\n\n【我的问题】\n' + (q || '（请就上面的代码给点建议）')) : q;

    if (images && images.length) {
      var parts = [];
      if (content) parts.push({ type: 'text', text: content });
      for (var k = 0; k < images.length; k++) {
        var url = images[k].dataUrl || images[k];
        if (url) parts.push({ type: 'image_url', image_url: { url: url } });
      }
      msgs.push({ role: 'user', content: parts });
    } else {
      msgs.push({ role: 'user', content: content });
    }
    return msgs;
  }

  /* ---------- 图片：压到能发的大小 ---------- */

  function prepareImage(file, maxSide) {
    return new Promise(function (resolve, reject) {
      if (!file) { reject(new Error('没有文件')); return; }
      if (!/^image\//.test(file.type || '')) { reject(new Error('这不是图片文件')); return; }
      if (typeof document === 'undefined') { reject(new Error('当前环境不能处理图片')); return; }

      var side = maxSide || 1400;
      var objUrl = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var scale = Math.min(1, side / Math.max(img.width, img.height));
          var w = Math.max(1, Math.round(img.width * scale));
          var h = Math.max(1, Math.round(img.height * scale));
          var cv = document.createElement('canvas');
          cv.width = w;
          cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(objUrl);
          resolve({
            dataUrl: cv.toDataURL('image/jpeg', 0.82),
            w: w, h: h,
            bytes: Math.round(cv.toDataURL('image/jpeg', 0.82).length * 0.75)
          });
        } catch (e) {
          URL.revokeObjectURL(objUrl);
          reject(e);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(objUrl);
        reject(new Error('这张图读不了'));
      };
      img.src = objUrl;
    });
  }

  /* ---------- 错误翻译 ---------- */

  function ApiError(kind, message, detail) {
    this.kind = kind;
    this.message = message;
    this.detail = detail || '';
    this.name = 'ApiError';
  }
  ApiError.prototype.toString = function () { return this.message; };

  function explainHttpError(status, bodyText) {
    var detail = clip(bodyText, 500);
    var low = String(bodyText || '').toLowerCase();

    if (status === 401 || status === 403) {
      return new ApiError('auth', '密钥不对，或者没有这个模型的权限（HTTP ' + status + '）。检查一下密钥有没有复制全，前面有没有多余空格。', detail);
    }
    if (status === 402 || low.indexOf('insufficient') >= 0 || low.indexOf('balance') >= 0 || low.indexOf('余额') >= 0) {
      return new ApiError('money', '账户余额不足（HTTP ' + status + '）。去服务商后台充值，或者换一个免费模型。', detail);
    }
    if (status === 404) {
      return new ApiError('notfound', '地址或模型名不对（HTTP 404）。检查两件事：① 地址是不是填到 /v1 结尾 ② 模型名有没有拼错。', detail);
    }
    if (status === 429) {
      return new ApiError('rate', '请求太频繁，或者额度用完了（HTTP 429）。等几十秒再试。', detail);
    }
    if (status >= 500) {
      return new ApiError('server', '服务商那边出错了（HTTP ' + status + '），不是你的问题，等一会儿再试。', detail);
    }
    return new ApiError('http', '请求失败（HTTP ' + status + '）。', detail);
  }

  function explainNetworkError(err) {
    var msg = (err && err.message) || String(err);
    var isFile = typeof location !== 'undefined' && location.protocol === 'file:';
    var text = '连不上接口。' + (isFile
      ? '你现在是用 file:// 打开的页面，浏览器会把这个请求当成"来自未知来源"，很多 API 会直接拒绝（这就是 CORS）。'
      : '可能是网络、代理，或者接口地址写错了。');
    text += '\n\n两个办法：① 换个能跨域的接口（智谱、硅基流动一般可以）；② 用我给的本地代理：终端运行 python3 c-course/web/本地代理.py，然后打开 http://127.0.0.1:8765/index.html';
    return new ApiError('network', text, msg);
  }

  /* ---------- SSE 解析（可单测） ---------- */

  // 从缓冲区里切出完整的 data 行，返回 {events:[...], rest:'...'}
  function parseSSEBuffer(buf) {
    var events = [];
    var idx;
    while ((idx = buf.indexOf('\n')) >= 0) {
      var line = buf.slice(0, idx);
      buf = buf.slice(idx + 1);
      line = line.replace(/\r$/, '');
      if (!line) continue;
      if (line.charAt(0) === ':') continue;          // 注释行（有些服务商发心跳）
      if (line.indexOf('data:') !== 0) continue;
      var data = line.slice(5).trim();
      if (data) events.push(data);
    }
    return { events: events, rest: buf };
  }

  // 从一条 data 里取出增量文本；返回 {text, done}
  function parseSSEEvent(data) {
    if (data === '[DONE]') return { text: '', done: true };
    try {
      var j = JSON.parse(data);
      var ch = j.choices && j.choices[0];
      if (!ch) return { text: '', done: false, err: j.error };
      var d = ch.delta ? ch.delta.content : (ch.message ? ch.message.content : '');
      var fin = ch.finish_reason;
      var trunc = fin === 'length';
      return { text: d || '', done: fin === 'stop' || trunc, truncated: trunc };
    } catch (e) {
      return { text: '', done: false };
    }
  }

  /* ---------- 请求 ---------- */

  function endpoint(baseUrl) {
    var u = String(baseUrl || '').trim().replace(/\s/g, '');
    if (!u) throw new ApiError('config', '还没填接口地址。点右上角的齿轮，选一个服务商，把密钥填进去。');
    u = u.replace(/\/+$/, '');
    if (/\/chat\/completions$/.test(u)) return u;
    return u + '/chat/completions';
  }

  function buildPayload(cfg, messages, stream) {
    return {
      model: cfg.model,
      messages: messages,
      stream: !!stream,
      temperature: typeof cfg.temperature === 'number' ? cfg.temperature : 0.3,
      max_tokens: cfg.maxTokens || 2048
    };
  }

  function headers(cfg) {
    var h = { 'Content-Type': 'application/json' };
    if (cfg.apiKey) h['Authorization'] = 'Bearer ' + cfg.apiKey;
    return h;
  }

  /**
   * 流式请求。handlers: {onDelta(text), onDone(fullText), onError(ApiError)}
   * 返回一个 {abort()} 句柄。
   */
  function sendStream(cfg, messages, handlers) {
    handlers = handlers || {};
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var full = '';
    var finished = false;
    var truncated = false;

    function fin() {
      if (finished) return;
      finished = true;
      if (handlers.onDone) handlers.onDone(full, { truncated: truncated });
    }
    function bail(e) {
      if (finished) return;
      finished = true;
      if (handlers.onError) handlers.onError(e);
    }

    var url;
    try {
      url = endpoint(cfg.baseUrl);
    } catch (e) {
      setTimeout(function () { bail(e); }, 0);
      return { abort: function () {} };
    }

    var body = JSON.stringify(buildPayload(cfg, messages, true));

    fetch(url, {
      method: 'POST',
      headers: headers(cfg),
      body: body,
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (t) { throw explainHttpError(res.status, t); });
      }

      var ct = (res.headers.get('content-type') || '').toLowerCase();

      // 有些兼容接口不支持流，直接返回一整个 JSON
      if (ct.indexOf('event-stream') < 0 || !res.body || !res.body.getReader) {
        return res.text().then(function (t) {
          var txt = '';
          try {
            var j = JSON.parse(t);
            txt = (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
            if (j.choices && j.choices[0] && j.choices[0].finish_reason === 'length') truncated = true;
          } catch (e) {
            throw new ApiError('parse', '接口返回的东西看不懂，可能地址填错（填成了网页地址而不是 API 地址）。', clip(t, 300));
          }
          if (txt) {
            full += txt;
            if (handlers.onDelta) handlers.onDelta(txt);
          }
          fin();
        });
      }

      var reader = res.body.getReader();
      var decoder = new TextDecoder('utf-8');
      var buf = '';

      function pump() {
        return reader.read().then(function (r) {
          if (r.done) { fin(); return; }
          buf += decoder.decode(r.value, { stream: true });
          var parsed = parseSSEBuffer(buf);
          buf = parsed.rest;
          for (var i = 0; i < parsed.events.length; i++) {
            var ev = parseSSEEvent(parsed.events[i]);
            if (ev.err) {
              throw new ApiError('api', '接口返回了错误：' + (ev.err.message || JSON.stringify(ev.err)), '');
            }
            if (ev.text) {
              full += ev.text;
              if (handlers.onDelta) handlers.onDelta(ev.text);
            }
            if (ev.truncated) truncated = true;
            if (ev.done) { fin(); return; }
          }
          return pump();
        });
      }

      return pump();
    }).catch(function (e) {
      if (e && e.name === 'AbortError') {
        finished = true;
        if (handlers.onAbort) handlers.onAbort(full);
        return;
      }
      if (e instanceof ApiError) { bail(e); return; }
      bail(explainNetworkError(e));
    });

    return {
      abort: function () { if (ctrl) ctrl.abort(); }
    };
  }

  /* ---------- 非流式（"测试连接"用） ---------- */

  function testConnection(cfg) {
    return new Promise(function (resolve, reject) {
      var url;
      try { url = endpoint(cfg.baseUrl); } catch (e) { reject(e); return; }
      if (!cfg.model) { reject(new ApiError('config', '还没填模型名，比如 deepseek-chat。')); return; }

      fetch(url, {
        method: 'POST',
        headers: headers(cfg),
        body: JSON.stringify(buildPayload(cfg, [
          { role: 'user', content: '回答一个字：好' }
        ], false))
      }).then(function (res) {
        if (!res.ok) return res.text().then(function (t) { throw explainHttpError(res.status, t); });
        return res.json().then(function (j) {
          var c = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
          resolve({ ok: true, reply: (c || '').slice(0, 40) });
        });
      }).catch(function (e) {
        if (e instanceof ApiError) { reject(e); return; }
        reject(explainNetworkError(e));
      });
    });
  }

  root.ChatAPI = {
    PRESETS: PRESETS,
    SYSTEM_PROMPT: SYSTEM_PROMPT,
    MAX_HISTORY: MAX_HISTORY,
    buildContextBlock: buildContextBlock,
    buildMessages: buildMessages,
    OPENERS: OPENERS,
    prepareImage: prepareImage,
    buildPayload: buildPayload,
    parseSSEBuffer: parseSSEBuffer,
    parseSSEEvent: parseSSEEvent,
    sendStream: sendStream,
    testConnection: testConnection,
    ApiError: ApiError,
    explainHttpError: explainHttpError,
    endpoint: endpoint
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = root.ChatAPI;

})(typeof globalThis !== 'undefined' ? globalThis : this);
