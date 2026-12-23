/* Run from dom-smoke or directly with node test/mock-exam.js. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('node:assert/strict');

function testMock() {
  const env = vm.createContext({ window: {}, MiniC: require('../interp.js') });
  for (const file of ['quiz.js', 'mock/items.js', 'mock/knowledge.js', 'mock/paper.js', 'mock/programs.js', 'mock/runtime.js']) {
    const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    vm.runInContext(source, env, { filename: file });
  }
  const { drawQuestions, compile, evaluate, assess, solution, initial, bank, inputs, tagStats, buildWrongPaper, shuffleOptions } =
    vm.runInContext('({drawQuestions,compile,evaluate,assess,solution,initial,bank,inputs,tagStats,buildWrongPaper,shuffleOptions})', env);
  const { examPool, randomPaper, programPools, activatePrograms, examSections } =
    vm.runInContext('({examPool,randomPaper,programPools,activatePrograms,examSections})', env);
  const pool = examPool();
  const random = drawQuestions(pool, () => 0.25);
  assert.equal(new Set(random.map(q => q[4])).size, 40);
  assert.equal(random.slice(16,34).filter(q => {
    const source = pool.find(item => item.id === q[4]);
    return ['指针','数组','函数'].includes(source.cat) ||
      ['q219','q220','q222','q223','q225'].includes(source.id);
  }).length, 18);
  for (const paper of [bank, random]) {
    assert.equal(paper.length, 40);
    for (const [question, options, answer, why] of paper) {
      assert.equal(options.length, 4);
      assert.ok(question && options[answer] && why);
    }
  }
  assert.throws(() => compile(0, initial[0]), /下划线/);
  assert.throws(() => compile(1, solution[1] + '\n'), /增加或删除/);
  assert.throws(() => compile(2, solution[2].replace('main', 'other')), /fun/);
  solution.forEach((s,t) => compile(t,s));
  assert.equal(evaluate(0, solution[0], 30).text, 'count=10');
  assert.equal(evaluate(1, solution[1], 20).text.replace(/\s+/g, ' '), '42 126 366 570 1010 count=5');
  const r = evaluate(2, solution[2], 8);
  assert.equal(r.text, 's=0.662872');
  assert.equal(r.results.length, inputs.length);
  assert.match(assess(2, solution[2], r.results), /10 \/ 10/);
  assert.match(assess(2, solution[2], null), /未生成/);
  assert.match(assess(2, solution[2], inputs.map(() => '0')), /0 \/ 10/);

  /* ---- 新：tag、错题卷、失分点 ---- */
  assert.ok(pool.every(q => Array.isArray(q.tags) && q.tags.length), '每道题库题都要有 tag');
  assert.ok(bank.every(q => Array.isArray(q[5]) && q[5].length), '固定卷每题也要有 tag');
  assert.ok(random.every(q => Array.isArray(q[5]) && q[5].length), '随机卷要带上 tag');

  const wrongQ = pool.find(q => q.id === 'q011');
  const book = { choices: { q011: { id: 'q011', q: wrongQ.q, options: wrongQ.options, answer: wrongQ.answer, why: wrongQ.explain, tags: wrongQ.tags, count: 2 } }, programs: {} };
  const wp = buildWrongPaper(book, pool, () => 0.42);
  assert.equal(wp.length, 40);
  assert.equal(wp[0][4], 'q011', '错题要排在最前面');
  assert.equal(wp[0][1][wp[0][2]], wrongQ.options[wrongQ.answer], '打乱选项后正确答案仍指向原答案');
  assert.equal(new Set(wp.map(q => q[4] || q[0])).size, 40, '错题卷不应重复出同一道题');

  const shuffled = shuffleOptions([wrongQ.q, wrongQ.options, wrongQ.answer, wrongQ.explain, wrongQ.id, wrongQ.tags], () => 0.9);
  assert.equal(shuffled[1][shuffled[2]], wrongQ.options[wrongQ.answer]);

  const stats = tagStats(
    [['a', ['a', 'b', 'c', 'd'], 0, '', 'x1', ['整数除法', '数组']],
     ['b', ['a', 'b', 'c', 'd'], 0, '', 'x2', ['数组']],
     ['c', ['a', 'b', 'c', 'd'], 0, '', 'x3', ['数组', '循环']]],
    [1, 0, 2],
    []
  );
  assert.equal(stats[0].tag, '数组');
  assert.equal(stats[0].n, 2, '两道做错的题里 数组 出现两次');
  assert.ok(stats.some(x => x.tag === '整数除法' && x.n === 1));
  assert.ok(stats.some(x => x.tag === '循环' && x.n === 1), 'c 也做错了');

  const onlyRight = tagStats([['b', ['a', 'b', 'c', 'd'], 0, '', 'x2', ['数组']]], [0], []);
  assert.equal(onlyRight.length, 0, '做对的不算失分点');
  const stats2 = tagStats([['a', ['a', 'b', 'c', 'd'], 0, '', 'x1', ['数组']]], [0], [0]);
  assert.equal(stats2[0].n, 1, '标记不会也算失分');

  // 在宿主解释器内逐题运行，避免用同一套公式重复计算来证明答案。
  assert.equal(new Set(pool.map(x => x.id)).size, pool.length);
  assert.equal(new Set(pool.map(x => x.q)).size, pool.length);
  assert.ok(pool.length >= 400);
  for (const q of pool) {
    assert.ok(q.tags.every(tag => env.window.MOCK_KNOWLEDGE[tag]), q.id);
    assert.equal(new Set(q.options).size, 4, q.id);
    assert.ok(q.explain && q.options[q.answer], q.id);
    if (!q.snippet) continue;
    const actual = env.MiniC.run('#include <stdio.h>\n' + q.snippet);
    assert.ok(actual.ok, q.id);
    assert.equal(actual.out.trim(), q.options[q.answer], q.id);
  }
  const storage = new Map();
  env.localStorage = { getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v) };
  const seenPrograms = programPools.map(() => new Set());
  let prev = new Set();
  for (let round = 0; round < 20; round++) {
    const paper = randomPaper(() => 0.32);
    const ids = paper.questions.map(q => q[4]);
    const rows = ids.map(id => pool.find(q => q.id === id));
    assert.equal(new Set(rows.map(q => q.family || q.id)).size, 40);
    assert.ok(ids.every(id => !prev.has(id)), '连续两场不重复原题');
    prev = new Set(ids);
    let off = 0;
    for (const [count,cats,extra] of examSections) {
      assert.ok(rows.slice(off, off+count).every(q => cats.includes(q.cat) || extra.includes(+q.id.slice(1))));
      off += count;
    }
    if (round < 10) paper.programIds.forEach((id,t) => seenPrograms[t].add(id));
    const before = activatePrograms(paper.programIds, false);
    const after = activatePrograms(JSON.parse(JSON.stringify(paper.programIds)), false);
    assert.equal(JSON.stringify(before), JSON.stringify(after));
  }
  for (const seen of seenPrograms) assert.equal(seen.size,10);
  for (const [t,tasks] of programPools.entries()) {
    for (const task of tasks) {
      activatePrograms(programPools.map((p,i) => i === t ? task.id : p[0].id), false);
      compile(t,task.solved);
      if (t === 2) {
        const result = evaluate(t,task.solved,8);
        result.results.forEach((x,i) =>
          assert.ok(Math.abs(+x-task.expected(inputs[i])) <= 0.00000051, task.id));
        assert.match(assess(t,task.solved,result.results), /10 \/ 10/);
        continue;
      }
      const samples = t ? [5,7,8,12,20,37,49] : [3,4,9,19,30,50,97,500];
      for (const n of samples) {
        const e = task.expected(n);
        const want = t ? e.map(x => x+' ').join('') + 'count='+e.length : 'count='+e;
        assert.equal(evaluate(t,task.solved,n).text.replace(/\s+/g,' '), want, task.id);
      }
      if (!t) {
        assert.throws(() => compile(t,task.src), /下划线/);
        continue;
      }
      compile(t,task.src);
      const lines = task.solved.split('\n');
      let changes = 0;
      task.src.split('\n').forEach((line,i) => {
        if (line === lines[i]) return;
        changes++;
        const missed = lines.slice();
        missed[i] = line;
        assert.match(assess(t,missed.join('\n')), /样例通过 [0-5] \/ 6/, task.id);
      });
      assert.equal(changes, 3);
    }
  }
  activatePrograms(null, false);
  /* ---- 错题卷的程序题变体 ---- */
  const variant = vm.runInContext('(useVariant(true), ({ initial: initial.slice(), solution: solution.slice(), desc: desc.slice() }))', env);
  assert.notEqual(variant.solution[0], solution[0]);
  variant.solution.forEach((sol, t) => compile(t, sol));
  assert.equal(evaluate(0, variant.solution[0], 10).text, 'count=3');
  assert.equal(evaluate(1, variant.solution[1], 20).text.replace(/\s+/g, ' '), '3 93 308 648 count=4');
  assert.equal(evaluate(2, variant.solution[2], 8).text, 's=0.677766');
  assert.ok(variant.desc[0].includes('[3, n]'));
  vm.runInContext('useVariant(false)', env);
  testCandidate(env);
}

// Run the UI scripts with a minimal local DOM and synthetic data only.
function testCandidate(env) {
  const fields = {};
  const field = id => fields[id] ||= { value: '', focus() {}, select() {} };
  const run = code => vm.runInContext(code, env);
  env.document = { querySelector: field, addEventListener() {} };
  env.window.addEventListener = env.window.scrollTo = env.setInterval = env.clearTimeout = () => {};
  for (const file of ['main.js','candidate.js','report.js']) {
    const source = fs.readFileSync(path.join(__dirname, '../mock', file), 'utf8');
    vm.runInContext(source, env, { filename: file });
  }
  const ticket = '0001234567890123', doc = '00000020000101123x';
  assert.equal(run('maskDocument("000000000000001")'), '000********0001');
  assert.equal(run('maskDocument("")'), '未填写');
  field('#id').value = ticket;
  run('editCandidate()');
  field('#ticket').value = ticket;
  field('#fullName').value = '<b>演示</b>';
  field('#documentNo').value = '123';
  run('saveCandidate()');
  assert.equal(run('candidate'), null);
  field('#documentNo').value = doc;
  run('saveCandidate()');
  field('#id').value = '11005';
  run('nextID()');
  assert.equal(run('S.page'), 'login');
  field('#id').value = ticket;
  run('closeBox(); nextID()');
  assert.equal(run('S.page'), 'confirm');
  const html = field('#app').innerHTML;
  assert.ok(html.includes(ticket) && html.includes('&lt;b&gt;演示&lt;/b&gt;'));
  assert.ok(html.includes('000***********123X') && !html.includes(doc.toUpperCase()));
  run('confirmCandidate(); store()');
  assert.equal(run('candidate.documentNo'), undefined);
  assert.equal(run('candidate.photo'), undefined);
  assert.equal(run('S.id'), ticket);
  const saved = run('localStorage.getItem(key)');
  for (const privateValue of [ticket,doc.toUpperCase(),'演示']) assert.ok(!saved.includes(privateValue));
  assert.equal(JSON.parse(saved).id,'11005');
  run("let exportText; download = (filename, txt) => { exportText = txt; }; exportReport()");
  for (const value of [ticket,doc.toUpperCase(),'演示']) assert.ok(!run('exportText').includes(value));
  run("go('back')");
  assert.equal(run('candidate'), null);
  assert.equal(run('S.id'), '');
}
module.exports = testMock;
if (require.main === module) {
  testMock();
  console.log('模拟考试通过');
}
