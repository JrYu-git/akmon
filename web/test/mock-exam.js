/* Run from dom-smoke or directly with node test/mock-exam.js. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('node:assert/strict');

function testMock() {
  const env = vm.createContext({ window: {}, MiniC: require('../interp.js') });
  for (const file of ['quiz.js', 'mock/paper.js', 'mock/runtime.js']) {
    const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    vm.runInContext(source, env, { filename: file });
  }
  const { drawQuestions, compile, evaluate, assess, solution, initial, bank, inputs, tagStats, buildWrongPaper, shuffleOptions } =
    vm.runInContext('({drawQuestions,compile,evaluate,assess,solution,initial,bank,inputs,tagStats,buildWrongPaper,shuffleOptions})', env);
  const pool = env.window.QUIZ;
  const random = drawQuestions(pool, () => 0.25);
  assert.equal(new Set(random.map(q => q[4])).size, 40);
  assert.equal(random.slice(16,34).filter(q => {
    const source = pool.find(item => item.id === q[4]);
    return ['指针','数组','函数'].includes(source.cat);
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

  /* ---- 错题卷的程序题变体 ---- */
  const variant = vm.runInContext('(useVariant(true), ({ initial: initial.slice(), solution: solution.slice(), desc: desc.slice() }))', env);
  assert.notEqual(variant.solution[0], solution[0]);
  variant.solution.forEach((sol, t) => compile(t, sol));
  assert.equal(evaluate(0, variant.solution[0], 10).text, 'count=3');
  assert.equal(evaluate(1, variant.solution[1], 20).text.replace(/\s+/g, ' '), '3 93 308 648 count=4');
  assert.equal(evaluate(2, variant.solution[2], 8).text, 's=0.677766');
  assert.ok(variant.desc[0].includes('[3, n]'));
  vm.runInContext('useVariant(false)', env);
}
module.exports = testMock;
if (require.main === module) {
  testMock();
  console.log('模拟考试通过');
}
