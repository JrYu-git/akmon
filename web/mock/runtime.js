/* Each attempt fixes the selected questions and owns its MiniC virtual disk. */
'use strict';

function drawQuestions(pool, random = Math.random) {
  const groups = [
    [6, '程序结构', '数据类型与运算', '输入输出'],
    [10, '分支结构', '循环结构'],
    [18, '函数', '数组', '指针'],
    [3, '字符串'],
    [3, '结构体', '文件']
  ];
  const picked = [];
  for (const [count, ...categories] of groups) {
    const candidates = pool.filter(q => categories.includes(q.cat));
    if (candidates.length < count) throw Error('自测题库数量不足，请选择固定卷。');
    for (let i = 0; i < count; i++) {
      const j = i + Math.floor(random() * (candidates.length - i));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      const q = candidates[i];
      picked.push([q.q, q.options, q.answer, q.explain, q.id, q.tags || []]);
    }
  }
  return picked;
}

function compile(t, src) {
  checkTemplate(t, src);
  if (t === 0 && /___\d___/.test(src)) throw Error('请先替换所有带编号的下划线。');
  const parsed = MiniC.parseOnly(src);
  if (!parsed.ok) {
    const err = parsed.error || parsed.nameErrors[0];
    throw Error(`第 ${err.line} 行　${err.cError || err.text || err.message || '编译失败'}`);
  }
}

function runProgram(t, src, n) {
  const result = MiniC.run(src, {
    input: String(n) + '\n',
    files: t === 2 ? { 'in.dat': inputs.join('\n') + '\n' } : {}
  });
  if (!result.ok) throw Error(`第 ${result.error.line} 行　${result.error.cError}`);
  if (result.exitCode !== 0) throw Error('程序返回值 ' + result.exitCode);
  return result;
}

function evaluate(t, src, n) {
  const r = runProgram(t, src, n);
  let results = null;
  if (t === 2) {
    const out = r.files.find(f => f.name === 'out.dat');
    results = out && out.content.trim().split(/\s+/);
    if (!results || results.length !== inputs.length || results.some(v => !Number.isFinite(Number(v)))) {
      throw Error('out.dat 缺失或内容不完整，请检查 fun 返回值。');
    }
  }
  return { text: r.out.replace(/^Input n:\s*/, '').trimEnd(), results };
}

function assess(t, src, out) {
  try {
    if (t === 2 && !out) return '未生成 out.dat，无法核对结果。';
    const tests = [[3, 4, 9, 19, 50, 97], [5, 7, 12, 20, 37, 49], inputs][t];
    let count = 0;
    if (t === 2) {
      const expected = evaluate(t, solution[t], 8).results;
      count = expected.filter((v, i) => Math.abs(+out[i] - +v) < 0.000001).length;
    } else {
      compile(t, src);
      for (const n of tests) {
        if (runProgram(t, src, n).out === runProgram(t, solution[t], n).out) count++;
      }
    }
    return `样例通过 ${count} / ${tests.length}。`;
  } catch (err) {
    return '未通过检查。' + err.message;
  }
}



/* ---------- 错题卷：从错题本攒卷，换汤不换药 ---------- */

/* 错题本里选择题最少要攒这么多，才能组错题卷 */
const WRONG_MIN = 10;

function shuffleArray(a, random = Math.random) {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/* 同题换选项顺序：题目和正确答案都不变，只是 ABCD 的位置变了 */
function shuffleOptions(item, random = Math.random) {
  const perm = shuffleArray([0, 1, 2, 3], random);
  return [item[0], perm.map(i => item[1][i]), perm.indexOf(item[2]), item[3], item[4], item[5] || []];
}

/*
 * 组一张 40 道选择题的错题卷：
 *   1. 错题本里的题先全部放进来（选项打乱）
 *   2. 不够 40 道，就用「和错题有共同 tag 的题库题」补齐
 *   3. 还不够，就随便补
 */
function buildWrongPaper(book, pool, random = Math.random) {
  const items = Object.values(book.choices || {})
    .map(e => [e.q, e.options, e.answer, e.why, e.id || null, e.tags || []]);
  const weak = new Set();
  items.forEach(it => (it[5] || []).forEach(t => weak.add(t)));

  const seen = new Set();
  const seenQ = new Set();
  const picked = [];

  for (const it of shuffleArray(items, random)) {
    if (picked.length >= 40) break;
    const key = it[4] || ('h:' + it[0]);
    if (seen.has(key) || seenQ.has(it[0])) continue;
    seen.add(key); seenQ.add(it[0]);
    picked.push(shuffleOptions(it, random));
  }

  const rest = (pool || []).map(q => [q.q, q.options, q.answer, q.explain, q.id, q.tags || []])
    .filter(it => !seen.has(it[4]) && !seenQ.has(it[0]));
  const related = shuffleArray(rest.filter(it => (it[5] || []).some(t => weak.has(t))), random);
  const others = shuffleArray(rest.filter(it => !(it[5] || []).some(t => weak.has(t))), random);

  for (const it of related.concat(others)) {
    if (picked.length >= 40) break;
    if (seenQ.has(it[0])) continue;
    seenQ.add(it[0]);
    picked.push(shuffleOptions(it, random));
  }
  return picked;
}

/* 本次失分点：把做错、不会、没答的题按 tag 数一遍 */
function tagStats(paper, answer, dont) {
  const counts = {};
  paper.forEach((q, i) => {
    const marked = (dont || []).includes(i);
    const got = answer[i];
    const lost = marked || got == null || got !== q[2];
    if (!lost) return;
    (q[5] || []).forEach(t => { counts[t] = (counts[t] || 0) + 1; });
  });
  return Object.keys(counts).map(t => ({ tag: t, n: counts[t] }))
    .sort((a, b) => b.n - a.n || (a.tag < b.tag ? -1 : 1));
}
