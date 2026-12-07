/* 每日 5 题 + 代码题（可自动判对错）
   设计原则：起点放回循环，不碰指针；每天 5 件小事，做完就停。 */
window.DAILY = {
  stages: [
    { key: 'loop',    name: '第 1 阶段 · 循环',  chapters: [5], taskTags: ['loop'],
      tip: '循环只要记住四步：变量、初值、条件、每轮怎么变。别背语法，画一遍 i 怎么走。' },
    { key: 'array',   name: '第 2 阶段 · 数组',  chapters: [6], taskTags: ['array'],
      tip: '数组只有两件事：下标 0~n-1 别越界；遍历用 for (i = 0; i < n; i++)。' },
    { key: 'pointer', name: '第 3 阶段 · 指针',  chapters: [8], taskTags: ['pointer'],
      tip: '指针就一句话：& 拿地址，* 顺着地址取值。看不懂就先在纸上画格子。' }
  ],

  /* 代码题：跑你的代码，把输出和期望比对 */
  tasks: [
    { id: 't1', stage: 'loop', title: '输出 1 到 10',
      prompt: '用循环把 1 到 10 打印在一行，数字之间一个空格。',
      starter: '#include <stdio.h>\n\nint main(void)\n{\n    int i;\n    /* 在这里写循环 */\n\n    printf("\\n");\n    return 0;\n}\n',
      expect: '1 2 3 4 5 6 7 8 9 10', lenient: true,
      hint: 'for (i = 1; i <= 10; i++) printf("%d ", i);' },

    { id: 't2', stage: 'loop', title: '1 到 100 的和',
      prompt: '用循环求 1+2+3+…+100，输出这个和。',
      starter: '#include <stdio.h>\n\nint main(void)\n{\n    int i, sum = 0;\n    /* 累加 */\n\n    printf("%d\\n", sum);\n    return 0;\n}\n',
      expect: '5050',
      hint: 'sum = sum + i; 放在循环里' },

    { id: 't3', stage: 'loop', title: '10 到 1 倒着数',
      prompt: '从 10 数到 1，每个数后面一个空格。',
      starter: '#include <stdio.h>\n\nint main(void)\n{\n    int i;\n    /* 倒着循环 */\n\n    printf("\\n");\n    return 0;\n}\n',
      expect: '10 9 8 7 6 5 4 3 2 1', lenient: true,
      hint: 'for (i = 10; i >= 1; i--)' },

    { id: 't4', stage: 'loop', title: '读一个数，算阶乘',
      prompt: '读入一个整数 n（1~10 之间），输出 n 的阶乘。输入在控制台的 stdin 框里。',
      starter: '#include <stdio.h>\n\nint main(void)\n{\n    int n, i;\n    int r = 1;\n\n    scanf("%d", &n);\n    /* 算 n! */\n\n    printf("%d\\n", r);\n    return 0;\n}\n',
      stdin: '5', expect: '120',
      hint: 'for (i = 1; i <= n; i++) r = r * i;' },

    { id: 't5', stage: 'loop', title: '打印三角形',
      prompt: '输出 5 行：第 1 行 1 个 *，第 2 行 2 个 *，一直到第 5 行 5 个 *。每行末尾不要多余空格。',
      starter: '#include <stdio.h>\n\nint main(void)\n{\n    int i, j;\n    /* 外层管行，内层管这一行打几个 */\n\n    return 0;\n}\n',
      expect: '*\n**\n***\n****\n*****',
      hint: 'for (i = 1; i <= 5; i++) { for (j = 1; j <= i; j++) printf("*"); printf("\\n"); }' },

    { id: 't6', stage: 'array', title: '5 个数里最大的',
      prompt: '读入 5 个整数，输出其中最大的那个。',
      starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a[5], i, max;\n\n    for (i = 0; i < 5; i++) scanf("%d", &a[i]);\n\n    /* 找最大值：先把 a[0] 当成最大的 */\n\n    printf("%d\\n", max);\n    return 0;\n}\n',
      stdin: '3 7 2 9 4', expect: '9',
      hint: 'max = a[0]; 然后 for (i = 1; i < 5; i++) if (a[i] > max) max = a[i];' },

    { id: 't7', stage: 'array', title: '倒着输出',
      prompt: '读入 5 个整数，把它们倒着输出（最后读进来的先输出）。',
      starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a[5], i;\n\n    for (i = 0; i < 5; i++) scanf("%d", &a[i]);\n\n    /* 从最后一个往前打 */\n\n    printf("\\n");\n    return 0;\n}\n',
      stdin: '1 2 3 4 5', expect: '5 4 3 2 1', lenient: true,
      hint: 'for (i = 4; i >= 0; i--) printf("%d ", a[i]);' },

    { id: 't8', stage: 'array', title: '排序后输出',
      prompt: '读入 5 个整数，从小到大排序后输出。',
      starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a[5], i, j, t;\n\n    for (i = 0; i < 5; i++) scanf("%d", &a[i]);\n\n    /* 冒泡排序 */\n\n    for (i = 0; i < 5; i++) printf("%d ", a[i]);\n    printf("\\n");\n    return 0;\n}\n',
      stdin: '5 2 9 1 7', expect: '1 2 5 7 9', lenient: true,
      hint: '外层 i 从 0 到 3，内层 j 从 0 到 3-i，a[j] > a[j+1] 就交换' },

    { id: 't9', stage: 'array', title: '统计有多少个正数',
      prompt: '读入 6 个整数，输出其中正数的个数（大于 0 才算）。',
      starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a[6], i, n = 0;\n\n    for (i = 0; i < 6; i++) scanf("%d", &a[i]);\n\n    /* 数一数 */\n\n    printf("%d\\n", n);\n    return 0;\n}\n',
      stdin: '3 -1 0 5 -2 8', expect: '3',
      hint: 'if (a[i] > 0) n++;' },

    { id: 't10', stage: 'pointer', title: '用指针交换两个数',
      prompt: '读入两个整数，写一个 swap 函数（用指针），交换后输出。',
      starter: '#include <stdio.h>\n\nvoid swap(int *a, int *b)\n{\n    /* 在这里交换 *a 和 *b */\n}\n\nint main(void)\n{\n    int x, y;\n    scanf("%d %d", &x, &y);\n    swap(&x, &y);\n    printf("%d %d\\n", x, y);\n    return 0;\n}\n',
      stdin: '3 5', expect: '5 3',
      hint: 'int t = *a; *a = *b; *b = t;' },

    { id: 't11', stage: 'pointer', title: '用指针求和',
      prompt: '读入 5 个整数存进数组，用指针（int *p）遍历数组求和，输出和。',
      starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a[5], i, sum = 0;\n    int *p;\n\n    for (i = 0; i < 5; i++) scanf("%d", &a[i]);\n\n    /* 用 p 遍历：for (p = a; p < a + 5; p++) */\n\n    printf("%d\\n", sum);\n    return 0;\n}\n',
      stdin: '1 2 3 4 5', expect: '15',
      hint: 'for (p = a; p < a + 5; p++) sum = sum + *p;' },

    { id: 't12', stage: 'pointer', title: '指针找最大值',
      prompt: '读入 5 个数，用指针遍历找出最大值并输出。',
      starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a[5], i;\n    int *p, *best;\n\n    for (i = 0; i < 5; i++) scanf("%d", &a[i]);\n\n    /* best 指向当前最大的那个元素 */\n\n    printf("%d\\n", *best);\n    return 0;\n}\n',
      stdin: '4 9 1 7 3', expect: '9',
      hint: 'best = a; for (p = a + 1; p < a + 5; p++) if (*p > *best) best = p;' }
  ]
};
