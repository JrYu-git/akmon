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
      picked.push([q.q, q.options, q.answer, q.explain, q.id]);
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

