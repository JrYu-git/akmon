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
  const { drawQuestions, compile, evaluate, assess, solution, initial, bank, inputs } =
    vm.runInContext('({drawQuestions,compile,evaluate,assess,solution,initial,bank,inputs})', env);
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
}
module.exports = testMock;
if (require.main === module) {
  testMock();
  console.log('模拟考试通过');
}
