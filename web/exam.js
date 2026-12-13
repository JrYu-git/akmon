/* 期末冲刺：按苏老师那份复习资料（2026.12）的题型整理的填空练习。
   题目是我按算法类型重写的，代码都能在模拟器里跑通。 */
(function (root) {
  'use strict';

  var INFO = {
    title: '期末冲刺',
    subtitle: '机考 · 闭卷 · 120 分钟',
    scores: [
      ['选择题', 40, 'C基础与顺序 6 / 字符、选择与程序结构 10 / 函数、指针、数组 18 / 字符串、递归、作用域 3 / 动态分配、结构体、文件、位运算 3'],
      ['程序填空', 18, '一般 3 个空，标 ①②③；删掉序号和下划线再填，不能增行删行'],
      ['程序改错', 18, '2~3 处错，都在 *found 注释下面那一行'],
      ['程序设计', 24, '只在 fun 的花括号里写，不能动 main']
    ],
    rules: [
      '必须双击 .sln 打开工程，只打开 .c 文件是编译不了的。',
      '填空/改错：不得增行、删行、更改结构。',
      '改错只看 *found 注释下面那一行，不用满篇找。',
      '设计题要能正常运行结束；运行读输入时别忘了填 stdin。'
    ],
    focus: '函数、指针、数组占选择题 18 分，是所有考点里最重的；文件、位运算、动态分配加起来才 3 分。'
  };

  /* 每题：code 里用 ___1___ 这种占位；answers 是标准答案；hint 是提示。
     判分方式是「把答案填进去真的跑一遍，比输出」——不看写法，只看结果对不对。 */
  var TASKS = [
    {
      id: 'x1',
      cat: '序列',
      title: '前 n 项和（分子分母递推）',
      prompt: '斐波那契式的分数序列 5/3、8/5、13/8…，求前 n 项和。补完递推那两行。',
      code: [
        '#include <stdio.h>',
        'double fun(int n)',
        '{ int fz = 5, fm = 3, c, k;',
        '  double s = 0.0;',
        '  for (k = 1; k <= n; k++)',
        '  { s = s + 1.0 * fz / fm;',
        '    c = fz + fm;',
        '    ___1___;   /* 分母换成上一个分子 */',
        '    ___2___;   /* 分子换成刚算出的和 */',
        '  }',
        '  return s;',
        '}',
        'main() { printf("%.4f", fun(3)); }'
      ].join('\n'),
      answers: ['fm = fz', 'fz = c'],
      hints: ['分母变成旧的分子', '分子变成 c'],
      expect: '4.8917'
    },
    {
      id: 'x2',
      cat: '素数',
      title: '统计小于 n 的素数个数',
      prompt: '两层循环试除。内层发现有因子就跳出；如果一路没找到因子（j 走到 i），说明是素数。',
      code: [
        '#include <stdio.h>',
        'int fun(int nx)',
        '{ int i, j, k = 0;',
        '  for (i = 2; i < nx; i++)',
        '  { for (j = 2; j < i; j++) if (i % j == 0) ___1___;',
        '    if (j == i) ___2___;',
        '  }',
        '  return k;',
        '}',
        'main() { printf("%d", fun(20)); }'
      ].join('\n'),
      answers: ['break', 'k++'],
      hints: ['找到因子就别再试了', '是素数就把计数加一'],
      expect: '8'
    },
    {
      id: 'x3',
      cat: '最值',
      title: '最小元素的下标',
      prompt: '数组里有几个数，返回最小那个数的下标。初值用 a[0] 而不是 0 或 99。',
      code: [
        '#include <stdio.h>',
        'int fun(int *a, int n)',
        '{ int i, k = 0;',
        '  for (i = 1; i < n; i++) if (a[i] ___1___ a[k]) k = i;',
        '  return k;',
        '}',
        'main() { int a[5] = {3, 7, 1, 9, 5}; printf("%d", fun(a, 5)); }'
      ].join('\n'),
      answers: ['<'],
      hints: ['找最小就用"小于"'],
      expect: '2'
    },
    {
      id: 'x4',
      cat: '排序',
      title: '交换两个变量的值',
      prompt: '用指针交换主函数里两个变量的值。三行，别漏了中间那个临时变量。',
      code: [
        '#include <stdio.h>',
        'void fun(int *x, int *y)',
        '{ int t;',
        '  ___1___;',
        '  ___2___;',
        '  ___3___;',
        '}',
        'main() { int a = 3, b = 8; fun(&a, &b); printf("%d %d", a, b); }'
      ].join('\n'),
      answers: ['t = *x', '*x = *y', '*y = t'],
      hints: ['先把 x 指向的值存起来', '再把 y 的值写进 x', '最后把存起来的写进 y'],
      expect: '8 3'
    },
    {
      id: 'x5',
      cat: '字符串',
      title: '删除指定下标的字符',
      prompt: '把 src 里下标为 n 的那个字符去掉，剩下的放进 dest。别忘了字符串结尾。',
      code: [
        '#include <stdio.h>',
        '#include <string.h>',
        'void fun(char *src, char *dest, int n)',
        '{ int i, j = 0, len = strlen(src);',
        '  for (i = 0; i < len; i++) if (i ___1___ n) dest[j++] = src[i];',
        '  dest[j] = ___2___;',
        '}',
        'main() { char s[] = "abcdef", d[20]; fun(s, d, 2); printf("%s", d); }'
      ].join('\n'),
      answers: ['!=', "'\\0'"],
      hints: ['不是 n 的那个才留', '字符串结尾是反斜杠加 0'],
      expect: 'abdef'
    },
    {
      id: 'x6',
      cat: '字符串',
      title: '统计单词个数',
      prompt: '单词之间用空格隔开。要判断"从空格里进到单词里"的那一刻才计数。',
      code: [
        '#include <stdio.h>',
        'int fun(char *s)',
        '{ int n = 0, in = 0;',
        '  while (*s)',
        '  { if (*s ___1___ \' \') { if (!in) { n++; in = 1; } }',
        '    else in = 0;',
        '    s++;',
        '  }',
        '  return n;',
        '}',
        'main() { printf("%d", fun("You are lucky.")); }'
      ].join('\n'),
      answers: ['!='],
      hints: ['当前字符不是空格'],
      expect: '3'
    },
    {
      id: 'x7',
      cat: '矩阵',
      title: '矩阵每列的最大值',
      prompt: '形参是 int (*a)[3]，指向一行。把每列的最大值放进一维数组 b。',
      code: [
        '#include <stdio.h>',
        'void fun(int (*a)[3], int *b, int m)',
        '{ int i, j;',
        '  for (j = 0; j < 3; j++)',
        '  { b[j] = a[0][j];',
        '    for (i = 1; i < m; i++) if (a[i][j] ___1___ b[j]) b[j] = a[i][j];',
        '  }',
        '}',
        'main()',
        '{ int a[2][3] = {{1,5,3},{4,2,9}}, b[3], i;',
        '  fun(a, b, 2);',
        '  for (i = 0; i < 3; i++) printf("%d ", b[i]);',
        '}'
      ].join('\n'),
      answers: ['>'],
      hints: ['找最大就用"大于"'],
      expect: '4 5 9'
    },
    {
      id: 'x8',
      cat: '整除/统计',
      title: '求约数（能整除且是偶数）',
      prompt: '找出能整除 x 且不是奇数（即偶数）的所有整数，按从小到大放进数组，返回个数。',
      code: [
        '#include <stdio.h>',
        'int fun(int x, int *p)',
        '{ int i, n = 0;',
        '  for (i = 1; i <= x; i++) if (x % i == 0 ___1___ i % 2 == 0) p[n++] = i;',
        '  return n;',
        '}',
        'main()',
        '{ int p[20], n, i;',
        '  n = fun(26, p);',
        '  for (i = 0; i < n; i++) printf("%d ", p[i]);',
        '}'
      ].join('\n'),
      answers: ['&&'],
      hints: ['两个条件都要满足'],
      expect: '2 26'
    }
  ];

  root.EXAM = { INFO: INFO, TASKS: TASKS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.EXAM;
})(typeof globalThis !== 'undefined' ? globalThis : this);
