/* 用 node 跑：把 lessons 下每个 .c 同时喂给 clang 和我们的解释器，逐行对比输出。
   目的：解释器的正确性是可验证的，不是"看着差不多"。 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const MiniC = require('../interp.js');

const ROOT = path.resolve(__dirname, '..', '..');
const CASES = [
  { file: 'lessons/01-hello/hello.c' },
  { file: 'lessons/01-hello/demo.c' },
  { file: 'lessons/02-vars/vars.c', knownDiff: ['sizeof', '指针'] },
  { file: 'lessons/02-vars/input.c', input: '18 1.75\n' },
  { file: 'lessons/03-ops/ops.c' },
  { file: 'lessons/04-branch/branch.c' },
  { file: 'lessons/04-branch/menu.c', input: '6 * 7\n' },
  { file: 'lessons/05-loop/loop.c' },
  { file: 'lessons/06-func/func.c' },
  { file: 'lessons/07-array/array.c', knownDiff: ['越界'] },
  { file: 'lessons/08-pointer/pointer.c', knownDiff: ['地址'] },
];

try {
  execFileSync('clang', ['--version'], { stdio: 'ignore' });
} catch (e) {
  console.error('找不到 clang，没法做"和真编译器对比"的测试（Ubuntu: apt install clang）');
  process.exit(1);
}

let pass = 0, fail = 0;

for (const c of CASES) {
  const abs = path.join(ROOT, c.file);
  const src = fs.readFileSync(abs, 'utf8');

  // clang 作为"真值"
  let refOut = '';
  try {
    const bin = '/tmp/mc-ref-' + path.basename(c.file, '.c');
    execFileSync('clang', ['-std=c89', '-w', '-o', bin, abs]);
    refOut = execFileSync(bin, [], { input: c.input || '' }).toString();
  } catch (e) {
    refOut = '__CLANG_FAILED__ ' + e.message;
  }

  const r = MiniC.run(src, { input: c.input || '' });
  const gotOut = r.ok ? r.out : '(错误) ' + (r.error ? r.error.cError : '?');

  const same = r.ok && normalize(refOut) === normalize(gotOut);
  if (same) {
    pass++;
    console.log('PASS  ' + c.file);
  } else {
    fail++;
    console.log('DIFF  ' + c.file + (c.knownDiff ? '   [已知差异: ' + c.knownDiff.join('/') + ']' : ''));
    if (!r.ok) {
      console.log('      解释器报错: 第 ' + (r.error.line) + ' 行: ' + r.error.cError);
    }
    printDiff(refOut, gotOut);
  }
  if (r.lint && r.lint.length) {
    for (const l of r.lint) console.log('      lint 第' + l.line + '行: ' + l.text);
  }
}

function normalize(s) {
  return s.replace(/\r/g, '').replace(/\s+$/g, '');
}

function printDiff(a, b) {
  const la = normalize(a).split('\n');
  const lb = normalize(b).split('\n');
  const n = Math.max(la.length, lb.length);
  let shown = 0;
  for (let i = 0; i < n && shown < 8; i++) {
    if ((la[i] || '') !== (lb[i] || '')) {
      console.log('      行' + (i + 1) + ' clang: ' + JSON.stringify(la[i] || ''));
      console.log('      行' + (i + 1) + ' 模拟 : ' + JSON.stringify(lb[i] || ''));
      shown++;
    }
  }
}

console.log('\n通过 ' + pass + ' / ' + (pass + fail));
process.exit(0);
