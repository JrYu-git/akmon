/* 课程加厚内容：例题、逐句讲解、重点强调、常见错误。
   按课号挂在 window.LESSON_EXTRA 上，启动时追加到 LESSONS 的 sections 后面。
   例题里的代码都是能在这个模拟器里直接跑的（C89 写法）。 */
window.LESSON_EXTRA = {};

/* ===== 第 1 课：程序是怎么跑起来的 ===== */
LESSON_EXTRA[1] = { sections: [
  { h: '先看清一个程序的三段', p: '任何 C 程序都长这样：<b>开头抄说明书</b>（#include）、<b>中间一个 main</b>（程序从这儿开始）、<b>结尾 return 0</b>（告诉系统正常结束）。少了任何一段，要么编不过，要么行为不对。', tip: '<code>#include</code> 那一行结尾<b>没有分号</b>，它不是语句，是"预处理指令"。这是新手第一个卡点。', warn: '把 <code>main</code> 写成 <code>mian</code>：VC2010 会报 <code>LNK2019: 无法解析的外部符号 _main</code>。它不告诉你拼错了，只说"找不到 main"。' },
  { ex: {
    no: 1, title: '把一句话分三行输出',
    task: '输出三行：你的名字、学校、今天的日期。',
    think: '一个 <code>printf</code> 管一行，每行末尾的 <code>\\n</code> 是"换行符"。<code>\\n</code> 不显示出来，它只是让光标回到下一行行首。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    printf("张三\\n");\n    printf("南京财经大学\\n");\n    printf("2026-12-08\\n");\n    return 0;\n}',
    out: '张三\n南京财经大学\n2026-12-08',
    notes: [
      '第 5 行：<code>printf("张三\\n")</code> 里的 <code>\\n</code> 是<b>一个字符</b>，不是两个字符 "反斜杠 + n"。',
      '如果去掉三个 <code>\\n</code>，输出会挤成一行：<code>张三南京财经大学2026-12-08</code>。',
      '也可以只写一个 printf，中间用三个 <code>\\n</code> 隔开，效果一样。'
    ]
  }},
  { ex: {
    no: 2, title: '用 \\t 把两列对齐',
    task: '输出一张两列表格：姓名 / 年龄，至少两行数据。',
    think: '<code>\\t</code> 是制表符，光标跳到下一个"8 的倍数"的列。用它比空格整齐，但<b>中文字符宽度算 2</b>，所以中文表格常常对不齐——那就用空格手动凑。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    printf("Name\\tAge\\n");\n    printf("Zhang\\t18\\n");\n    printf("Li\\t19\\n");\n    return 0;\n}',
    out: 'Name\tAge\nZhang\t18\nLi\t19',
    notes: [
      '<code>\\t</code> 和 <code>\\n</code> 都属于"转义字符"，都以反斜杠开头。',
      '常见转义：<code>\\n</code> 换行、<code>\\t</code> 制表、<code>\\\\</code> 一个反斜杠、<code>\\"</code> 一个双引号。',
      '想输出一个百分号，要写 <code>%%</code>，因为单个 <code>%</code> 是格式符的开头。'
    ]
  }},
  { ex: {
    no: 3, title: '输出 100% 和引号',
    task: '让屏幕上出现：正确率 100%，他说"你好"。',
    think: '<code>%</code> 在 printf 里是特殊字符，要输出它本身得写两个；双引号在字符串里也要转义。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    printf("正确率 100%%\\n");\n    printf("他说\\"你好\\"\\n");\n    return 0;\n}',
    out: '正确率 100%\n他说"你好"',
    notes: [
      '第 5 行：<code>100%%</code> 输出 <code>100%</code>。只写一个 <code>%</code> 会拖走后面一个字符当格式符，输出随即错乱。',
      '第 6 行：字符串本身用双引号包着，里面再要双引号就必须写成 <code>\\"</code>。'
    ]
  }},
  { h: '报错怎么读', p: 'VC2010 的报错格式是 <code>文件名(行号): error Cxxxx: 说明</code>。先看<b>行号</b>，再看 <b>C 编号</b>：<code>C2065</code> 是"变量没声明"（多半是拼错名字或忘了定义），<code>C2143</code> 是"语法错误，缺了符号"（多半是少了分号或括号）。', warn: '红色波浪线是编辑器实时提示的语法错误，<b>不是</b>编译结果。有时候波浪线画的不是真正的错处——比如少了一个 <code>}</code>，它会一直标到文件末尾。' }
]};

/* ===== 第 2 课：变量、类型、输入 ===== */
LESSON_EXTRA[2] = { sections: [
  { h: '四种类型，四个格式符，必须配对', p: '变量是"内存里的一块地方"。类型决定这块地方多大、怎么解释里面的二进制。<code>int</code> 配 <code>%d</code>、<code>float</code> 配 <code>%f</code>、<code>char</code> 配 <code>%c</code>、字符串配 <code>%s</code>。<b>格式符和变量类型对不上，输出就是垃圾值</b>，而且编译器不拦你。', tip: '<code>float</code> 用 <code>%f</code> 输出是 6 位小数。想只留 1 位写 <code>%.1f</code>，留 2 位写 <code>%.2f</code>。', warn: '用 <code>%d</code> 输出 <code>float</code> 变量：不会报错，会打印一个莫名其妙的整数。这是 C 最坑的地方之一——它相信你，不检查。' },
  { ex: {
    no: 1, title: '三种类型各输出一次',
    task: '定义一个整数、一个浮点数、一个字符，把它们的值分别输出。',
    think: '每个变量都要<b>先声明、再赋值、再使用</b>。声明时就把类型定死了，后面不能改。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int age = 18;\n    float h = 1.75f;\n    char grade = \'A\';\n\n    printf("age = %d\\n", age);\n    printf("h = %.2f\\n", h);\n    printf("grade = %c\\n", grade);\n    return 0;\n}',
    out: 'age = 18\nh = 1.75\ngrade = A',
    notes: [
      '第 5 行：VC2010 是 C89，<b>变量声明必须在块的最前面</b>，不能在语句中间突然来一句 <code>int x;</code>。',
      '第 6 行：<code>1.75f</code> 结尾的 f 表示"这是 float"。不写 f 默认是 double，赋给 float 只是多一次转换，不影响结果。',
      "第 7 行：<code>'A'</code> 是<b>单引号</b>，表示字符；<code>\"A\"</code> 是双引号，表示字符串（末尾还带一个 \\0）。两者不是一回事。"
    ]
  }},
  { ex: {
    no: 2, title: '5 / 2 到底等于几',
    task: '分别算 5/2 和 5.0/2，把结果打出来。',
    think: '两个整数相除，C 做的是<b>整数除法</b>：小数部分直接扔掉，不四舍五入。想得到 2.5，就得让其中一个变成小数。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int a = 5, b = 2;\n    double c = 5.0;\n\n    printf("5/2 = %d\\n", a / b);\n    printf("5.0/2 = %.1f\\n", c / b);\n    printf("(float)5/2 = %.1f\\n", (float)a / b);\n    return 0;\n}',
    out: '5/2 = 2\n5.0/2 = 2.5\n(float)5/2 = 2.5',
    notes: [
      '第 9 行：<code>a / b</code> 两边都是 int → 结果是 int → 2。',
      '第 10 行：<code>c</code> 是 double，<code>c / b</code> 会先把 b 转成 double 再除 → 2.5。',
      '第 11 行：<code>(float)a</code> 是<b>强制类型转换</b>，把 a 临时变成小数。注意括号只作用于 a，不作用于 a/b。',
      '经典陷阱：<code>(float)(a/b)</code> 先做整数除法得 2，再转成 2.0，白转了。'
    ]
  }},
  { ex: {
    no: 3, title: '用 scanf 读两个数并求和',
    task: '从键盘读两个整数，输出它们的和。',
    think: '<code>scanf</code> 的格式串和 <code>printf</code> 很像，但后面跟的必须是<b>地址</b>，所以变量前要加 <code>&</code>。',
    stdin: '12 30',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int a, b, sum;\n\n    scanf("%d%d", &a, &b);\n    sum = a + b;\n    printf("sum = %d\\n", sum);\n    return 0;\n}',
    out: 'sum = 42',
    notes: [
      '第 7 行：<code>%d%d</code> 连写两个格式符，输入时用空格、回车或 Tab 隔开都行。',
      '<b>漏掉 &amp; 是新手第一大错</b>。VC2010 不报错，程序运行时直接崩掉（写入非法地址）。',
      '输入框在窗口底部「stdin」那里填：<code>12 30</code>。'
    ]
  }},
  { ex: {
    no: 4, title: '字符串到底占几个字节',
    task: '求 "abcd"、「abc\\0d」、「\\0」三种写法的<b>占用空间</b>和<b>长度</b>。',
    think: '字符串末尾永远隐含一个 <code>\\0</code>。<b>占用空间 = 字符数 + 1</b>；<b>长度 = 从头数到第一个 <code>\\0</code> 之前的字符数</b>。中间出现 <code>\\0</code>，长度就到此为止。',
    code: '#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    printf("abcd  : size=%d len=%d\\n", (int)sizeof("abcd"), (int)strlen("abcd"));\n    printf("abc\\\\0d: size=%d len=%d\\n", (int)sizeof("abc\\0d"), (int)strlen("abc\\0d"));\n    printf("\\\\0    : size=%d len=%d\\n", (int)sizeof("\\0"), (int)strlen("\\0"));\n    return 0;\n}',
    out: 'abcd  : size=5 len=4\nabc\\0d: size=6 len=3\n\\0    : size=2 len=0',
    notes: [
      '"abcd"：4 个字符 + 末尾 \\0 = 5 字节，长度 4。',
      '"abc\\0d"：写出来的字符是 a b c \\0 d，再加末尾的 \\0 = 6 字节；但 strlen 数到第一个 \\0 就停 → 长度 3。',
      '"\\0"：本身就有一个 \\0，再加末尾的 \\0 = 2 字节，长度 0。',
      '这一条老师课上专门画过存储图，考试爱考。<b>sizeof 算空间，strlen 算长度</b>，两者永远差 1（除非中间提前出现 \\0）。'
    ]
  }}
]};

/* ===== 第 3 课：运算符 ===== */
LESSON_EXTRA[3] = { sections: [
  { h: 'i++ 和 ++i 的区别', p: '单独写一行时两者没区别，变量都加 1。区别只在<b>参与别的运算时</b>：<code>i++</code> 先取值再加，<code>++i</code> 先加再取值。', tip: '考试和实际项目里，<b>别把 ++ 混在复杂表达式里</b>。拆成两行写，永远不会错，也方便调试。', warn: '<code>i = i++;</code> 这种写法在 C89 里结果<b>未定义</b>，不同编译器给不同答案。VC2010 和 clang 可能不一样，别写。' },
  { ex: {
    no: 1, title: '看 i++ 和 ++i 各输出什么',
    task: '让 i 从 5 开始，分别用 i++ 和 ++i 参与 printf，观察输出和 i 的变化。',
    think: '记住一句话：<b>后置先用后加，前置先加后用</b>。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int i = 5, j = 5;\n\n    printf("i++ -> %d, 现在 i = %d\\n", i++, i);\n    printf("++j -> %d, 现在 j = %d\\n", ++j, j);\n    return 0;\n}',
    out: 'i++ -> 5, 现在 i = 6\n++j -> 6, 现在 j = 6',
    notes: [
      '第 7 行：<code>i++</code> 先把 5 交出去，printf 拿到 5，之后 i 才变 6。',
      '第 8 行：<code>++j</code> 先把 j 加到 6，再交出去，所以打印 6。',
      '注意：同一个 printf 里既读 <code>i++</code> 又读 <code>i</code>，求值顺序在标准里没规定。这里按 VC2010 的实际行为写，但真实项目里别这么写。'
    ]
  }},
  { ex: {
    no: 2, title: '取余 % 能干什么',
    task: '输入一个三位数，把它拆成百位、十位、个位分别输出。',
    think: '<code>%</code> 是取余数，配合 <code>/</code> 就能"切"数字：<code>/10</code> 是砍掉最后一位，<code>%10</code> 是拿到最后一位。',
    stdin: '365',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int n, a, b, c;\n\n    scanf("%d", &n);\n    a = n / 100;\n    b = n / 10 % 10;\n    c = n % 10;\n    printf("%d = %d + %d*10 + %d*100\\n", n, c, b, a);\n    return 0;\n}',
    out: '365 = 5 + 6*10 + 3*100',
    notes: [
      '第 8 行：<code>365 / 100 = 3</code>，整数除法直接砍掉小数。',
      '第 9 行：<code>365 / 10 = 36</code>，再 <code>% 10 = 6</code>。先除后余，顺序不能反。',
      '第 10 行：<code>365 % 10 = 5</code>。',
      '<code>%</code> 的另一个常见用途是判奇偶：<code>n % 2 == 0</code> 就是偶数。'
    ]
  }},
  { ex: {
    no: 3, title: '优先级：先乘除后加减',
    task: '验证 a + b * c 和 (a + b) * c 的结果差多少。',
    think: 'C 的优先级和数学一样：乘除高于加减，括号最高。不确定就加括号——<b>括号不要钱，错误很贵</b>。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int a = 2, b = 3, c = 4;\n\n    printf("a+b*c   = %d\\n", a + b * c);\n    printf("(a+b)*c = %d\\n", (a + b) * c);\n    printf("a>b     = %d\\n", a > b);\n    return 0;\n}',
    out: 'a+b*c   = 14\n(a+b)*c = 20\na>b     = 0',
    notes: [
      '第 7 行：先算 <code>3*4=12</code>，再加 2 → 14。',
      '第 9 行：关系运算的结果是"真 1 / 假 0"，所以 <code>a &gt; b</code> 输出 0。',
      '常见错误：把 <code>==</code> 写成 <code>=</code>。编译器可能只给个警告，程序照跑，结果全错。'
    ]
  }}
]};

/* ===== 第 4 课：选择结构（老师课件 例4.4 / 例4.6）===== */
LESSON_EXTRA[4] = { sections: [
  { ex: {
    no: '4.4', title: '大写字母转小写（老师的例题）',
    task: '输入一个字符，如果是大写字母就转成小写输出，否则原样输出。',
    think: '大写字母 \'A\'~\'Z\' 在 ASCII 里是连续的，小写 \'a\'~\'z\' 也是。两者相差 32，所以 <code>ch + 32</code> 就能把大写转小写。先判断"是不是大写"，再决定要不要转。',
    stdin: 'G',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    char ch;\n\n    scanf("%c", &ch);\n    if (ch >= \'A\' && ch <= \'Z\')\n        ch = ch + 32;\n    printf("%c\\n", ch);\n    return 0;\n}',
    out: 'g',
    notes: [
      "第 8 行：<code>ch >= 'A' &amp;&amp; ch <= 'Z'</code> 两个条件都要满足，必须用 <code>&amp;&amp;</code>，不能写 <code>'A' &lt;= ch &lt;= 'Z'</code>。",
      '第 9 行：if 后面只跟<b>一条语句</b>时可以不加花括号，但建议永远加，省得以后往里添语句忘了加括号。',
      '第 10 行：<code>%c</code> 输出字符本身，<code>%d</code> 输出它的 ASCII 码。'
    ]
  }},
  { ex: {
    no: '4.6', title: '成绩分等级（if-else 链的<b>顺序</b>很关键）',
    task: '输入成绩，90 分以上 A，80~89 B，70~79 C，60~69 D，60 以下 E。',
    think: '从上往下判断，<b>命中一个就跳出整条链</b>。所以条件要"从严到宽"排：先问 ≥90，再问 ≥80……如果把 ≥60 放在最上面，95 分会被判成 D。',
    stdin: '85',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int score;\n\n    scanf("%d", &score);\n    if (score >= 90)\n        printf("A\\n");\n    else if (score >= 80)\n        printf("B\\n");\n    else if (score >= 70)\n        printf("C\\n");\n    else if (score >= 60)\n        printf("D\\n");\n    else\n        printf("E\\n");\n    return 0;\n}',
    out: 'B',
    notes: [
      '第 8 行：85 不小于 90，第一个条件不成立，往下走。',
      '第 10 行：85 ≥ 80 成立 → 输出 B，<b>后面的分支全部跳过</b>。',
      '这就是为什么不需要写 <code>score &gt;= 80 &amp;&amp; score &lt; 90</code>——能走到这一行，说明前面的条件已经不成立了。',
      '老师课上的原话：把 <code>&gt;=60</code> 放最上面会"吃掉"95 分。'
    ]
  }},
  { ex: {
    no: '4.6+', title: '同一个题用 switch 写',
    task: '输入等级 A~E，输出对应的分数段。',
    think: '<code>switch</code> 只能判"等于某个整数/字符"，所以适合"按等级分支"。每个 case 末尾记得 <code>break</code>，否则会"贯穿"到下一个分支。',
    stdin: 'B',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    char g;\n\n    scanf("%c", &g);\n    switch (g)\n    {\n    case \'A\':\n        printf("90~100\\n");\n        break;\n    case \'B\':\n        printf("80~89\\n");\n        break;\n    case \'C\':\n        printf("70~79\\n");\n        break;\n    default:\n        printf("60 以下\\n");\n    }\n    return 0;\n}',
    out: '80~89',
    notes: [
      '第 9 行：switch 的括号里只能是整数或字符，<b>不能是浮点数、不能是字符串</b>。',
      '每个 case 后面的冒号不能少，<code>break</code> 也不能少。',
      '<b>故意不写 break 是有用的</b>：几个 case 共用一段代码时，可以让它们"落"到同一个分支。',
      'default 不是必须的，但写上更安全。'
    ]
  }},
  { h: '两个高频坑', p: '第一，<b>把 <code>==</code> 写成 <code>=</code></b>：<code>if (x = 0)</code> 是"把 0 赋给 x，然后判断结果"，永远为假，程序照跑不报错。第二，<b>用 <code>==</code> 比较两个浮点数</b>：<code>0.1 + 0.2 == 0.3</code> 是假的，因为浮点数存的是近似值。要比就写成 <code>fabs(a - b) &lt; 1e-6</code>。', warn: '<code>if (a &lt;= b &lt;= c)</code> 看着像数学，其实在 C 里会被算成 <code>((a &lt;= b) &lt;= c)</code>：先得出 0 或 1，再拿 0/1 和 c 比。几乎永远为真。要写 <code>a &lt;= b &amp;&amp; b &lt;= c</code>。' }
]};

/* ===== 第 5 课：循环（老师课件 例5.1 / 5.2 / 5.6 / 5.10）===== */
LESSON_EXTRA[5] = { sections: [
  { ex: {
    no: '5.1', title: '求 1+2+…+100（while 版）',
    task: '用 while 循环算 1 到 100 的和。',
    think: '循环四件事：<b>初值、条件、循环体、变量怎么变</b>。缺一样就是死循环或者少算一次。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int i = 1, sum = 0;\n\n    while (i <= 100)\n    {\n        sum = sum + i;\n        i++;\n    }\n    printf("sum = %d\\n", sum);\n    return 0;\n}',
    out: 'sum = 5050',
    notes: [
      '第 5 行：初值。<code>sum</code> 一定要从 0 开始，否则会带上一个垃圾值。',
      '第 7 行：条件是 <code>i &lt;= 100</code>，写 <code>&lt;</code> 就少加一个 100。',
      '第 9~10 行：循环体里两件事——累加、i 加 1。忘了 <code>i++</code> 就是死循环。',
      '走出循环时 <code>i</code> 是 <b>101</b>（不是 100），这是常见考点。'
    ]
  }},
  { ex: {
    no: '5.1+', title: '同一个题用 for 写',
    task: '把上面的 while 改成 for。',
    think: 'for 把"初值、条件、变化"三件事都写在括号里，不容易漏。所以"次数已知"的循环优先用 for。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int i, sum = 0;\n\n    for (i = 1; i <= 100; i++)\n    {\n        sum = sum + i;\n    }\n    printf("sum = %d\\n", sum);\n    return 0;\n}',
    out: 'sum = 5050',
    notes: [
      '第 7 行：<code>for (初值; 条件; 变化)</code> 三段用分号隔开，<b>不是逗号</b>。',
      '执行顺序：初值 → 判断条件 → 循环体 → 变化 → 再判断条件……',
      '循环体只有一条语句时可以省略花括号，但初学建议都加上。',
      '常见错误：在 <code>for(...)</code> 后面多写一个分号，循环体变成空语句，什么也不做。'
    ]
  }},
  { ex: {
    no: '5.6', title: '输出 4×5 的矩阵',
    task: '用嵌套循环输出 4 行 5 列的数，每行换行。',
    think: '<b>外层管行，内层管列</b>。这是所有二维问题的骨架：外层 i 走一遍，内层 j 把整行走完。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int i, j;\n\n    for (i = 0; i < 4; i++)\n    {\n        for (j = 0; j < 5; j++)\n            printf("%d ", i * 5 + j);\n        printf("\\n");\n    }\n    return 0;\n}',
    out: '0 1 2 3 4\n5 6 7 8 9\n10 11 12 13 14\n15 16 17 18 19',
    notes: [
      '第 9~10 行：内层循环负责一行里的 5 个数。',
      '第 11 行：<b>换行放在内层循环外面、外层循环里面</b>。放到内层里会变成每个数一行。',
      '内层循环每轮都会"重新开始"，j 每次都从 0 起。'
    ]
  }},
  { ex: {
    no: '5.10', title: '求 100~200 之间的全部素数（老师的例题）',
    task: '输出 100 到 200 之间所有的素数。',
    think: '素数 = 除了 1 和它本身，不能被任何数整除。判断方法：拿 i 去试除 2 到 i-1（其实试到 i/2 就够），一旦能整除就 <code>break</code> 掉，说明不是素数。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int i, j, ok, n = 0;\n\n    for (i = 100; i <= 200; i++)\n    {\n        ok = 1;\n        for (j = 2; j < i; j++)\n        {\n            if (i % j == 0)\n            {\n                ok = 0;\n                break;\n            }\n        }\n        if (ok)\n        {\n            printf("%d ", i);\n            n++;\n        }\n    }\n    printf("\\n共 %d 个\\n", n);\n    return 0;\n}',
    out: '101 103 107 109 113 127 131 137 139 149 151 157 163 167 173 179 181 191 193 197 199 \n共 21 个',
    notes: [
      '第 10 行：<code>ok = 1</code> 是"先假设是素数"，找到因子才改成 0。这个"标志变量"套路要背下来。',
      '第 15 行：<code>break</code> 只跳出<b>最内层</b>的循环，即内层的 j 循环，不会跳出外层 i 循环。',
      '第 18 行：<code>if (ok)</code> 等价于 <code>if (ok != 0)</code>。C 里 0 是假，非 0 是真。',
      '100~200 之间一共 21 个素数，可以用这个数对答案。'
    ]
  }}
]};

/* ===== 第 6 课：函数（老师课件 例7.5 / 7.14 / 7.15）===== */
LESSON_EXTRA[6] = { sections: [
  { ex: {
    no: '7.5', title: '用函数嵌套求 4 个数里最大的（老师的例题）',
    task: '写一个求两个数最大值的函数，再嵌套调用它，求出 4 个数的最大值。',
    think: '先比较 a、b 得到较大者，再和 c 比，再和 d 比——<b>两两比较，层层递进</b>。这就是"函数嵌套调用"：max4 里面调了 3 次 max2。',
    code: '#include <stdio.h>\n\nint max2(int a, int b)\n{\n    return a > b ? a : b;\n}\n\nint max4(int a, int b, int c, int d)\n{\n    return max2(max2(a, b), max2(c, d));\n}\n\nint main(void)\n{\n    int a, b, c, d;\n\n    scanf("%d%d%d%d", &a, &b, &c, &d);\n    printf("max = %d\\n", max4(a, b, c, d));\n    return 0;\n}',
    stdin: '12 45 7 33',
    out: 'max = 45',
    notes: [
      '第 5 行：<code>a &gt; b ? a : b</code> 是三目运算符，等价于"如果 a&gt;b 就取 a，否则取 b"。',
      '第 10 行：先算里面两个 max2，得到两个较大者，再调一次 max2 得总最大。总共调了 3 次。',
      '<b>函数必须先定义或先声明</b>再使用。max2 写在 max4 前面，所以不用额外声明。',
      '返回值用 <code>return</code> 带回，调用处直接当值用。'
    ]
  }},
  { ex: {
    no: '7.x', title: '为什么 swap 交换不了（值传递）',
    task: '写一个函数交换两个整数，看看调用后 a、b 到底变了没有。',
    think: 'C 的函数参数是<b>值传递</b>：传进去的是副本，函数里改的是副本，外面的原变量毫发无伤。',
    code: '#include <stdio.h>\n\nvoid swap(int x, int y)\n{\n    int t = x;\n    x = y;\n    y = t;\n}\n\nint main(void)\n{\n    int a = 3, b = 5;\n\n    swap(a, b);\n    printf("a = %d, b = %d\\n", a, b);\n    return 0;\n}',
    out: 'a = 3, b = 5',
    notes: [
      '第 5~7 行：函数里确实把 x、y 交换了，但 x、y 只是 a、b 的副本。',
      '函数结束后副本消失，a、b 还是原来的 3 和 5。',
      '想真正交换，必须传<b>地址</b>：<code>void swap(int *x, int *y)</code>，调用时写 <code>swap(&amp;a, &amp;b)</code>。这是第 8 课的内容。',
      '这个例子是理解指针的入口，老师课上专门演示过它失败。'
    ]
  }},
  { ex: {
    no: '7.14', title: '数组当参数：求 10 个成绩的平均分和最高分',
    task: '定义一个函数，接收成绩数组，输出平均分和最高分。',
    think: '数组当参数时，传进去的是<b>首地址</b>，不是整份拷贝——所以函数里能改到原来的数组。同时要再传一个"有多少个元素"。',
    code: '#include <stdio.h>\n\nvoid stat(int s[], int n)\n{\n    int i, max = s[0], sum = 0;\n\n    for (i = 0; i < n; i++)\n    {\n        sum = sum + s[i];\n        if (s[i] > max) max = s[i];\n    }\n    printf("平均 = %.1f, 最高 = %d\\n", (float)sum / n, max);\n}\n\nint main(void)\n{\n    int scores[10] = {78, 92, 65, 88, 71, 95, 83, 60, 90, 77};\n\n    stat(scores, 10);\n    return 0;\n}',
    out: '平均 = 79.9, 最高 = 95',
    notes: [
      '第 5 行：形参写成 <code>int s[]</code>，<b>方括号里不用写长度</b>（写了也没用，编译器当指针看）。',
      '第 5 行：<code>max = s[0]</code> 先拿第一个当基准，别写成 0——万一全是负数就错了。',
      '第 15 行：<code>(float)sum / n</code> 里的括号是给 sum 用的，先转成小数再除，否则整数除法丢小数。',
      '数组名当实参时，只写名字，<b>不带方括号</b>。'
    ]
  }},
  { h: '局部变量和全局变量', p: '在函数里面定义的变量叫<b>局部变量</b>，出了函数就没用了；在所有函数外面定义的叫<b>全局变量</b>，整个文件都能用。老师例 7.15 专门演示了"同名"的情况：<b>局部会遮住全局</b>，函数里用的是局部的那个。', tip: '初学阶段<b>尽量不用全局变量</b>。它看起来方便，但会让"这个值是谁改的"变得极难排查——一个函数改了，另一个函数读到的就不是它以为的值了。', warn: '函数里修改形参，改不到实参（值传递）。想要"带回结果"，要么用 return 返回一个值，要么传地址（指针），要么——最不推荐——用全局变量。' }
]};

/* ===== 第 7 课：数组（老师课件 例6.1 / 6.2 / 6.3 / 6.5）===== */
LESSON_EXTRA[7] = { sections: [
  { ex: {
    no: '6.1', title: '逆序输出 10 个数（老师的例题）',
    task: '把 0~9 依次放进数组，再倒着输出。',
    think: '数组的下标从 <b>0</b> 开始，最后一个元素的下标是 <b>n-1</b>。倒着输出就是从 n-1 走回 0。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int a[10];\n    int i;\n\n    for (i = 0; i < 10; i++)\n        a[i] = i;\n\n    for (i = 9; i >= 0; i--)\n        printf("%d ", a[i]);\n    printf("\\n");\n    return 0;\n}',
    out: '9 8 7 6 5 4 3 2 1 0',
    notes: [
      '第 5 行：<code>int a[10]</code> 申请 10 个格子，下标是 0~9，<b>没有 a[10]</b>。',
      '第 8 行：写入时下标 0 对应第一个格子。',
      '第 10 行：从 <code>i = 9</code> 开始，条件 <code>i &gt;= 0</code>，注意是 <code>&gt;=</code> 不是 <code>&gt;</code>。',
      '<b>越界不报错</b>：写 a[10] 也能"跑"，但它改的是数组后面的内存，结果不可预测——这是 C 最危险的地方。'
    ]
  }},
  { ex: {
    no: '6.2', title: '用数组求斐波那契数列',
    task: '输出斐波那契数列的前 20 项：1 1 2 3 5 8 13 …',
    think: '每一项等于前两项之和。用数组存下来，求第 i 项时直接取 a[i-1] + a[i-2]，比递归快得多。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int a[20], i;\n\n    a[0] = 1;\n    a[1] = 1;\n    for (i = 2; i < 20; i++)\n        a[i] = a[i - 1] + a[i - 2];\n\n    for (i = 0; i < 20; i++)\n        printf("%d ", a[i]);\n    printf("\\n");\n    return 0;\n}',
    out: '1 1 2 3 5 8 13 21 34 55 89 144 233 377 610 987 1597 2584 4181 6765',
    notes: [
      '第 7~8 行：前两项手动给初值，否则数组里是垃圾值，后面的全错。',
      '第 9 行：<code>i</code> 从 2 开始，因为 0、1 已经填好了。',
      '第 10 行：<code>a[i-1] + a[i-2]</code> 就是递推关系。',
      '注意 int 只有 4 字节，斐波那契大约到第 47 项就会溢出变成负数。'
    ]
  }},
  { ex: {
    no: '6.3', title: '选择法排序（老师课件 例7.12）',
    task: '把 10 个数从小到大排序。',
    think: '第 i 轮：在剩下的元素里找到最小的，和 a[i] 交换。走完 n-1 轮就排好了。<b>外层管"当前该放第几个"，内层管"找最小值"</b>。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int a[10] = {78, 92, 65, 88, 71, 95, 83, 60, 90, 77};\n    int i, j, k, t;\n\n    for (i = 0; i < 9; i++)\n    {\n        k = i;\n        for (j = i + 1; j < 10; j++)\n        {\n            if (a[j] < a[k]) k = j;\n        }\n        if (k != i)\n        {\n            t = a[i];\n            a[i] = a[k];\n            a[k] = t;\n        }\n    }\n\n    for (i = 0; i < 10; i++)\n        printf("%d ", a[i]);\n    printf("\\n");\n    return 0;\n}',
    out: '60 65 71 77 78 83 88 90 92 95',
    notes: [
      '第 10 行：<code>k</code> 记住"目前最小值在哪个位置"，先假设就是 i。',
      '第 13 行：发现更小的就更新 k。<b>k 存的是下标，不是值</b>。',
      '第 15~20 行：只有当 k 不是 i 时才交换，省去无意义的自己换自己。',
      '交换三个赋值语句的顺序不能乱，必须借助中间变量 t。',
      '外层只走到 <code>i &lt; 9</code>：前 9 个都排好了，最后一个自然就位。'
    ]
  }},
  { ex: {
    no: '6.5', title: '3×4 矩阵里的最大值（二维数组）',
    task: '求一个 3 行 4 列矩阵中最大的元素，并说出它在第几行第几列。',
    think: '二维数组 <code>a[3][4]</code> 是"3 行 4 列"。遍历要两层循环，同时记住最大值和它的行列号。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int a[3][4] = {{1, 5, 9, 3},\n                   {7, 2, 8, 6},\n                   {4, 0, 11, 12}};\n    int i, j, max = a[0][0], row = 0, col = 0;\n\n    for (i = 0; i < 3; i++)\n    {\n        for (j = 0; j < 4; j++)\n        {\n            if (a[i][j] > max)\n            {\n                max = a[i][j];\n                row = i;\n                col = j;\n            }\n        }\n    }\n    printf("max = %d, 第 %d 行第 %d 列\\n", max, row + 1, col + 1);\n    return 0;\n}',
    out: 'max = 12, 第 3 行第 4 列',
    notes: [
      '第 5~7 行：二维数组的初始化用两层花括号，<b>按行给</b>。',
      '第 8 行：<code>max</code> 先取第一个元素，<code>row</code>/<code>col</code> 记位置。',
      '第 23 行：输出时 <code>row + 1</code>，因为人从第 1 行数，数组从第 0 行数。',
      '二维数组在内存里其实是"一行接一行"连续排的，所以 <code>a[i][j]</code> 也能用一级指针遍历（第 8 课会讲）。'
    ]
  }}
]};

/* ===== 第 8 课：指针 ===== */
LESSON_EXTRA[8] = { sections: [
  { h: '先把两件事分开：地址 和 地址里的值', p: '<code>&amp;a</code> 是"取 a 的地址"，<code>*p</code> 是"顺着地址去拿里面的值"。<code>p</code> 本身是一个变量，它存的是一个地址。<code>*p = 100</code> 的意思是"把 100 写到 p 指向的那块地方"，所以 a 也跟着变了。<b>指针的全部威力就这一句</b>。', tip: '记法：<b><code>*</code> 出现在声明里表示"这是指针"，出现在表达式里表示"取它指的东西"</b>。同一个符号两种身份，初学时最容易被它绕晕。', warn: '没初始化的指针叫"野指针"，里面是随机地址。对它做 <code>*p = 1</code> 会写到不知道什么地方，程序直接崩。声明时就给它一个地址，或者先写成 <code>NULL</code>。' },
  { ex: {
    no: '1', title: '用指针改一个变量的值',
    task: '定义一个 int，一个指向它的指针，通过指针把值改掉，再分别打印。',
    think: '<code>p = &amp;a</code> 让 p 记住 a 的地址；<code>*p = 100</code> 就是"往那个地址里写 100"，等价于 <code>a = 100</code>。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int a = 42;\n    int *p = &a;\n\n    printf("a = %d\\n", a);\n    *p = 100;\n    printf("改了之后 a = %d\\n", a);\n    printf("p 指向的值 = %d\\n", *p);\n    return 0;\n}',
    out: 'a = 42\n改了之后 a = 100\np 指向的值 = 100',
    notes: [
      '第 6 行：<code>int *p = &amp;a;</code> 声明 p 是"指向 int 的指针"，并让它指向 a。',
      '第 9 行：<code>*p = 100</code> 改的是 a 本人。所以第 10 行打印 a 也是 100。',
      '<b>a 和 *p 是同一块内存的两个名字</b>，这是理解指针的关键一句。',
      '打印指针本身要用 <code>%p</code>，打印它指向的值用 <code>%d</code>。'
    ]
  }},
  { ex: {
    no: '2', title: '用指针真正把两个数换过来',
    task: '把第 6 课那个失败的 swap 改成能用的版本。',
    think: '上次失败是因为"值传递"——传的是副本。这次传<b>地址</b>，函数里顺着地址改，改的就是外面的变量。',
    code: '#include <stdio.h>\n\nvoid swap(int *x, int *y)\n{\n    int t = *x;\n    *x = *y;\n    *y = t;\n}\n\nint main(void)\n{\n    int a = 3, b = 5;\n\n    swap(&a, &b);\n    printf("a = %d, b = %d\\n", a, b);\n    return 0;\n}',
    out: 'a = 5, b = 3',
    notes: [
      '第 3 行：形参是 <code>int *x</code>，意思是"我收一个 int 的地址"。',
      '第 5~7 行：<code>*x</code> 是顺着地址取到的值，交换的是<b>外面的</b> a 和 b。',
      '第 14 行：调用时必须传地址，写 <code>swap(&amp;a, &amp;b)</code>。传 <code>swap(a, b)</code> 编不过（类型不对）。',
      '这个例子是 C 语言里"函数如何带回多个结果"的标准答案。'
    ]
  }},
  { ex: {
    no: '3', title: '用指针遍历数组',
    task: '用指针而不是下标，把数组里的数全部输出一遍。',
    think: '数组名本身就是首元素的地址，<code>a</code> 和 <code>&amp;a[0]</code> 是一回事。<code>p++</code> 让指针往后走<b>一个元素</b>（不是一字节）。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    int a[5] = {10, 20, 30, 40, 50};\n    int *p;\n\n    for (p = a; p < a + 5; p++)\n        printf("%d ", *p);\n    printf("\\n");\n    return 0;\n}',
    out: '10 20 30 40 50',
    notes: [
      '第 8 行：<code>p = a</code> 让 p 指向第一个元素，不用写 &amp;。',
      '第 8 行：<code>a + 5</code> 是"第 5 个元素之后的那个位置"，所以条件写 <code>p &lt; a + 5</code>。',
      '第 8 行：<code>p++</code> 往后走一个 int（4 字节），不是 1 字节——编译器知道 p 指向什么类型。',
      '<code>a[i]</code> 和 <code>*(a + i)</code> 完全等价，这是 C 里最重要的一条等价关系。'
    ]
  }}
]};

/* ===== 第 9 课：结构体（老师课件 例9.1 / 9.5）===== */
LESSON_EXTRA[9] = { sections: [
  { h: '为什么需要结构体', p: '一个学生有学号、姓名、性别、成绩——<b>类型不同，但属于同一个人</b>。如果用 4 个独立变量存，它们之间没有任何"在一起"的关系；用结构体，就是把它们绑成一个整体。老师课件里的原话：<b>"用户自己建立由不同类型数据组成的组合型的数据结构"</b>。', tip: '定义结构体类型 <code>struct student {...};</code> 结尾的<b>分号不能少</b>——它是一个完整的声明语句，和 <code>int a;</code> 同一级别。漏了它，VC2010 会报一大串莫名其妙的错。' },
  { ex: {
    no: '9.1', title: '存一个学生的信息并输出（老师的例题）',
    task: '定义一个学生结构体（学号、姓名、性别、成绩），赋值后输出。',
    think: '先<b>声明类型</b>（画出一个模子），再<b>定义变量</b>（用模子造一个）。访问成员用 <code>变量名.成员名</code>。',
    code: '#include <stdio.h>\n#include <string.h>\n\nstruct student\n{\n    int num;\n    char name[20];\n    char gender;\n    float score;\n};\n\nint main(void)\n{\n    struct student a;\n\n    a.num = 10101;\n    strcpy(a.name, "Li Lin");\n    a.gender = \'M\';\n    a.score = 89.5f;\n\n    printf("学号:%d 姓名:%s 性别:%c 成绩:%.1f\\n", a.num, a.name, a.gender, a.score);\n    return 0;\n}',
    out: '学号:10101 姓名:Li Lin 性别:M 成绩:89.5',
    notes: [
      '第 5~10 行：定义类型。注意结尾 <code>};</code> 的分号。',
      '第 14 行：<code>struct student a;</code> 造一个变量，a 就包含了 4 个成员。',
      '第 17 行：<b>字符数组不能用 = 赋值</b>，必须用 <code>strcpy</code>。写成 <code>a.name = "Li Lin"</code> 编不过。',
      '第 21 行：成员的类型决定格式符——int 用 %d，数组用 %s，char 用 %c，float 用 %f。',
      '<b>结构体变量可以整体赋值</b>：<code>struct student b; b = a;</code> 是合法的，会把 4 个成员一起拷过去。'
    ]
  }},
  { ex: {
    no: '9.x', title: '结构体数组：3 个学生里找最高分',
    task: '用结构体数组存 3 个学生，输出成绩最高的那个人的姓名和分数。',
    think: '结构体数组 = 一排"学生"。跟普通数组一样用下标访问，只是每个元素有多个成员。',
    code: '#include <stdio.h>\n\nstruct student\n{\n    int num;\n    char name[20];\n    float score;\n};\n\nint main(void)\n{\n    struct student s[3] = {\n        {101, "Zhang", 78.5f},\n        {102, "Wang", 92.0f},\n        {103, "Li", 85.5f}\n    };\n    int i, k = 0;\n\n    for (i = 1; i < 3; i++)\n    {\n        if (s[i].score > s[k].score) k = i;\n    }\n    printf("%s %.1f\\n", s[k].name, s[k].score);\n    return 0;\n}',
    out: 'Wang 92.0',
    notes: [
      '第 12~16 行：结构体数组的初始化，每个元素用一层花括号。',
      '第 19 行：<code>s[i].score</code> 先取下标的元素，再取成员。',
      '第 21 行：<code>k</code> 记住"目前最高分是谁"，跟第 7 课选择排序的思路一样。',
      '<code>s[k].name</code> 是字符数组，用 %s 输出。'
    ]
  }},
  { ex: {
    no: '9.5', title: '用指向结构体的指针访问成员（老师的例题）',
    task: '定义指向结构体变量的指针，用两种写法访问成员。',
    think: '<code>p-&gt;num</code> 和 <code>(*p).num</code> 完全等价。<b>箭头是"解引用再取成员"的简写</b>，而且优先级更高，不用加括号。',
    code: '#include <stdio.h>\n\nstruct student\n{\n    int num;\n    char name[20];\n    float score;\n};\n\nint main(void)\n{\n    struct student a = {10101, "Li Lin", 89.5f};\n    struct student *p = &a;\n\n    printf("%d %s %.1f\\n", p->num, p->name, p->score);\n    printf("%d %s %.1f\\n", (*p).num, (*p).name, (*p).score);\n    p->score = 95.0f;\n    printf("改后 a.score = %.1f\\n", a.score);\n    return 0;\n}',
    out: '10101 Li Lin 89.5\n10101 Li Lin 89.5\n改后 a.score = 95.0',
    notes: [
      '第 13 行：<code>p = &amp;a</code>，p 指向这个结构体变量。',
      '第 15 行：<code>p-&gt;num</code> 是最常用的写法，简洁。',
      '第 16 行：<code>(*p).num</code> 的括号不能去。<code>*p.num</code> 会被理解成 <code>*(p.num)</code>，而 p 没有 num 成员，直接报错。',
      '第 17 行：通过指针改 score，a 本人也变了——因为就是同一块内存。'
    ]
  }},
  { h: '结构体数组当函数参数', p: '传结构体变量是"值传递"（整个拷贝过去，改不到原来的）；传结构体数组退化成指针，能改到原数组。想用函数改一个结构体变量，就传它的地址：<code>void f(struct student *p)</code>，调用写 <code>f(&amp;a)</code>。', warn: '两个结构体变量不能用 <code>==</code> 比较（编译不过）。要逐个成员比，或者用 <code>memcmp</code>。同样，结构体也不能用 <code>+</code> 之类，它只是一堆字段的打包。' }
]};

/* ===== 第 10 课：文件（老师课件 例10.1）===== */
LESSON_EXTRA[10] = { sections: [
  { h: '文件操作的固定四步', p: '所有文件程序都长这样：<b>打开（fopen）→ 读写（fprintf/fscanf/fgets）→ 关闭（fclose）</b>，最后还要判断打开成不成功。忘记 fclose 会导致内容没真正写进去——这是新手最常见的"文件里是空的"的原因。', tip: '<code>fopen</code> 的第二个参数：<code>"r"</code> 读（文件不存在就失败）、<code>"w"</code> 写（存在就清空）、<code>"a"</code> 追加（在后面接着写，不清空）。', warn: '打开文件后一定要判断 <code>if (fp == NULL)</code>。如果文件没打开成功还继续写，程序会直接崩，而且崩的位置看起来跟文件毫无关系。' },
  { ex: {
    no: '10.1', title: '把内容写进文件（老师的例题）',
    task: '打开一个文件，写入两行文字，关闭，再重新打开读出来验证。',
    think: '先"w"写，关闭，再"r"读。读的时候用 <code>fgets</code> 一行一行拿，直到返回 NULL 表示读到末尾。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    FILE *fp;\n    char line[100];\n\n    fp = fopen("demo.txt", "w");\n    if (fp == NULL)\n    {\n        printf("打开失败\\n");\n        return 1;\n    }\n    fprintf(fp, "Hello, file!\\n");\n    fprintf(fp, "第二行\\n");\n    fclose(fp);\n\n    fp = fopen("demo.txt", "r");\n    if (fp == NULL)\n    {\n        printf("读不到文件\\n");\n        return 1;\n    }\n    while (fgets(line, 100, fp) != NULL)\n        printf("%s", line);\n    fclose(fp);\n    return 0;\n}',
    out: 'Hello, file!\n第二行',
    notes: [
      '第 8 行：<code>fopen("demo.txt", "w")</code> 返回一个 FILE 指针，所有后续操作都靠它。',
      '第 9~13 行：必须判空。这里的 <code>return 1</code> 表示"异常退出"。',
      '第 14 行：<code>fprintf</code> 和 <code>printf</code> 用法一模一样，只是多一个"写到哪"的参数。',
      '第 15 行：<b>fclose 不能漏</b>。数据可能还在缓冲区里，不关就丢了。',
      '第 24 行：<code>fgets</code> 每次读一行，读到文件末尾返回 NULL。',
      '在这个模拟器里，"demo.txt" 会出现在底部的「文件」标签中，可以点开看、导出成真的 .txt。'
    ]
  }},
  { ex: {
    no: '10.x', title: '从文件里读数字并求和',
    task: '先往文件里写几个整数，再读出来求和。',
    think: '写用 <code>fprintf(fp, "%d ", x)</code>；读用 <code>fscanf</code>，它的写法和 scanf 一样，只是要从文件里读。',
    code: '#include <stdio.h>\n\nint main(void)\n{\n    FILE *fp;\n    int i, x, sum = 0;\n\n    fp = fopen("nums.txt", "w");\n    if (fp == NULL) return 1;\n    for (i = 1; i <= 5; i++)\n        fprintf(fp, "%d ", i * 10);\n    fclose(fp);\n\n    fp = fopen("nums.txt", "r");\n    if (fp == NULL) return 1;\n    while (fscanf(fp, "%d", &x) == 1)\n        sum = sum + x;\n    fclose(fp);\n\n    printf("sum = %d\\n", sum);\n    return 0;\n}',
    out: 'sum = 150',
    notes: [
      '第 12 行：写的时候每个数后面加个空格，读的时候才能正确分开。',
      '第 20 行：<code>fscanf</code> 返回"成功读到了几个数"，读到末尾返回 EOF，所以条件写 <code>== 1</code>。',
      '第 20 行：和 scanf 一样，变量前面<b>必须加 &amp;</b>。',
      '10+20+30+40+50 = 150。'
    ]
  }},
  { h: '三个容易混的东西', p: '<b>fopen 失败</b>返回 NULL（不是 0，不要写 <code>== 0</code>）。<b>fgets 读不到</b>返回 NULL。<b>fscanf 读不到</b>返回 EOF（通常是 -1）。三个"失败"长得不一样，考试爱考。', warn: '"w" 会<b>清空原文件</b>。想保留原来的内容、在后面接着写，必须用 "a"。这两个写错一次，之前的数据就没了——而且没有回收站。' }
]};
