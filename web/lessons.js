/* 课程内容：8 课，每课带讲解、起始代码、练习、自测题。
   文字对应 lessons/ 下的 README，这里是精简版 + 可运行的例子。 */
window.LESSONS = [
  {
    id: 1,
    ch: 1,
    key: '01-hello',
    title: '程序是怎么跑起来的',
    sub: 'hello world、printf、编译与运行',
    goal: '让程序跑起来，看懂一个 .c 文件的骨架。',
    sections: [
      {
        h: '从 .c 到能运行的程序',
        p: '一个 <code>.c</code> 文件先被<b>编译器</b>变成目标文件，再被<b>链接器</b>拼成可执行程序。报错分两种：<b>编译错误</b>带文件名和行号（语法写错了）；<b>链接错误</b>带 <code>LNK</code>（拼不成完整程序，比如找不到 main）。'
      },
      {
        h: '五行骨架',
        p: '<code>#include &lt;stdio.h&gt;</code> 是"抄说明书"，不写它编译器就不认识 printf。程序从 <code>main</code> 开始执行，<code>return 0</code> 告诉系统"我正常结束了"。分号是语句的结尾，不能省。',
        code: '#include <stdio.h>\n\nint main(void)\n{\n    printf("Hello, World!\\n");\n    return 0;\n}'
      },
      {
        h: 'printf 是格式化输出',
        p: '第一个参数是模板，<code>%d</code> 被后面的整数填上，<code>%.1f</code> 被小数填上。<b>占位符的个数、顺序、类型必须和参数一一对应</b>，否则输出是乱的。',
        code: 'int age = 18;\ndouble h = 1.75;\nprintf("我今年 %d 岁，身高 %.1f 米\\n", age, h);'
      },
      {
        h: '中文用户第一大坑',
        p: '代码里所有标点必须是<b>英文半角</b>。中文输入法打出的 <code>；</code> <code>（</code> <code>”</code> 会让代码莫名编不过，而报错信息完全不提这件事。'
      }
    ],
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    printf("Hello, World!\\n");\n    printf("姓名\\t年龄\\n");\n    printf("张三\\t18\\n");\n    return 0;\n}\n',
    exercises: [
      { t: '输出三行：你的名字、学校、今天日期', hint: '三个 printf，每个末尾加 \\n' },
      { t: '用 \\t 对齐两列：姓名/年龄', hint: '\\t 是制表符，跳到下一个 8 的倍数' },
      { t: '输出一行「100% 正确」', hint: 'printf 里 % 要写成 %%' },
      { t: '把 return 0 改成 return 3，看状态栏的退出码' }
    ],
    quiz: [
      {
        q: '下面哪一行是必须的，否则 printf 会报「未声明」？',
        options: ['#include <stdio.h>', 'int main(void)', 'return 0;', 'printf 后面的分号'],
        answer: 0,
        explain: 'printf 的声明在 stdio.h 里。不抄这份"说明书"，编译器就不认识它。'
      },
      {
        q: 'printf("a\\tb\\n"); 会输出什么？',
        options: ['a\\tb（原样）', 'a [制表符] b 然后换行', 'ab', '报错'],
        answer: 1,
        explain: '\\t 是转义字符，代表一个制表符；\\n 是换行。它们都是"一个字符"，不是两个。'
      },
      {
        q: '编译通过了但运行没输出，最可能的原因是？',
        options: ['main 写错了', '缺分号', '字符串里用了中文全角分号', 'return 0 多余'],
        answer: 2,
        explain: '全角标点在字符串里是普通字符，编译器不管；但它会让你以为语句结束了，实际字符串内容乱了。'
      }
    ]
  },

  {
    id: 2,
    ch: 3,
    key: '02-vars',
    title: '变量、类型、输入输出',
    sub: 'sizeof、scanf、类型转换',
    goal: '搞清楚"数据怎么存、怎么读进来"。',
    sections: [
      {
        h: '变量是有名字的内存',
        p: '类型决定这块内存<b>多大</b>、里面的二进制<b>怎么解释</b>。只有 <code>int</code> 和 <code>double</code> 在 Windows 和 Mac 上完全一致；<code>long</code> 在 VC2010 是 4 字节、Mac 上是 8 字节，初学阶段躲开它。'
      },
      {
        h: '声明时就初始化',
        p: '没初始化的变量里是垃圾值（VC2010 调试模式下常是 <code>-858993460</code>，即 0xCCCCCCCC）。<b>规矩：声明的时候就给个值。</b>',
        code: 'int a = 42;\ndouble d = 3.14159;\nchar c = \'A\';\nprintf("%d %f %c\\n", a, d, c);'
      },
      {
        h: 'scanf 要 &，printf 不要',
        p: '<code>printf("%d", x)</code> 把 x 的<b>值</b>交出去；<code>scanf("%d", &amp;x)</code> 要<b>改</b> x，必须知道它在哪。漏掉 <code>&amp;</code>，VC2010 里直接崩溃。',
        code: 'int n;\ndouble d;\nscanf("%d %lf", &n, &d);\nprintf("%d %.2f\\n", n, d);'
      },
      {
        h: '浮点数不精确',
        p: '二进制表示不了 0.1，所以 <code>0.1 + 0.2</code> 不等于 <code>0.3</code>。<b>永远别用 <code>==</code> 比较浮点数，也别用浮点数存钱。</b>'
      }
    ],
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int    a = 42;\n    double d = 3.14159;\n    char   c = \'A\';\n\n    printf("a=%d d=%f c=%c\\n", a, d, c);\n\n    printf("sizeof(int)    = %u\\n", (unsigned)sizeof(int));\n    printf("sizeof(double) = %u\\n", (unsigned)sizeof(double));\n    printf("sizeof(char)   = %u\\n", (unsigned)sizeof(char));\n    printf("7 / 2 = %d\\n", 7 / 2);\n    printf("(int)3.99 = %d\\n", (int)3.99);\n    printf("0.1 + 0.2 = %.20f\\n", 0.1 + 0.2);\n    return 0;\n}\n',
    exercises: [
      { t: '读入两个整数，输出和、差、积、商、余数', hint: '注意商是整数除法；% 是取余', starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a, b;\n    scanf("%d %d", &a, &b);\n    /* 在这里输出五种运算结果 */\n    return 0;\n}\n' },
      { t: '摄氏转华氏：F = C*9/5+32，保留 1 位小数', hint: '9/5 是整数除法得 1，要写 9.0/5', starter: '#include <stdio.h>\n\nint main(void)\n{\n    double c;\n    scanf("%lf", &c);\n    /* 输出 F */\n    return 0;\n}\n' },
      { t: '读入三位数 375，输出百位、十位、个位', hint: 'n/100、(n/10)%10、n%10' },
      { t: '故意删掉 scanf 里的 &，看报什么错', hint: '这就是为什么 & 必须写' }
    ],
    quiz: [
      {
        q: 'int x; 然后直接 printf("%d", x); 输出是？',
        options: ['0', '不确定的垃圾值', '报错', 'NULL'],
        answer: 1,
        explain: '局部变量不初始化就是垃圾值。VC2010 调试模式下常见 -858993460（0xCCCCCCCC 的十进制）。'
      },
      {
        q: '读入一个 double，正确的写法是？',
        options: ['scanf("%f", &d);', 'scanf("%lf", &d);', 'scanf("%d", &d);', 'scanf("%lf", d);'],
        answer: 1,
        explain: '读 double 必须用 %lf；打印 double 用 %f。这是 scanf 和 printf 唯一不一致的地方。'
      },
      {
        q: 'float 和 double 哪个是小数默认类型？',
        options: ['float', 'double', '一样', '都不是'],
        answer: 1,
        explain: '写 3.14 这种小数常量，默认类型是 double。想用 float 要写 3.14f。初学直接用 double。'
      }
    ]
  },

  {
    id: 3,
    ch: 3,
    key: '03-ops',
    title: '表达式、运算符、优先级',
    sub: '整数除法、++/--、溢出',
    goal: '知道表达式按什么规则算，坑在哪。',
    sections: [
      {
        h: '整数除法会砍掉小数',
        p: '<code>7 / 2</code> 是 <b>3</b>，不是 3.5。两个 int 相除，结果还是 int。<code>7 % 2</code> 是 1（取余，只能用于整数）。想得到 3.5，必须有一个是小数：<code>7 / 2.0</code>。'
      },
      {
        h: '从左往右的陷阱',
        p: '<code>7 / 2 * 2.0</code> 不等于 7。因为 <code>/</code> 和 <code>*</code> 同级，先算 <code>7/2</code>，那时已经砍成 3 了。<b>顺序错了，后面再补小数也没用。</b>',
        code: 'printf("%d\\n", 7 / 2);       /* 3 */\nprintf("%d\\n", 7 % 2);       /* 1 */\nprintf("%d\\n", 7 / 2 * 2);   /* 6，不是 7 */\nprintf("%.1f\\n", 7.0 / 2);   /* 3.5 */'
      },
      {
        h: '++ 单独写一行',
        p: '把 <code>i++</code> 塞进别的表达式（比如同一个 printf 里出现两次）就是<b>未定义行为</b>，不同编译器结果不同。<b>规矩：++ / -- 单独占一行。</b>'
      },
      {
        h: '非零即真，整数会溢出',
        p: 'C89 没有 bool：<b>0 是假，任何非 0 都是真</b>（负数也是真）。int 最大值 2147483647，加 1 会绕到负数——这属于未定义行为，别依赖它。'
      }
    ],
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a = 7, b = 2;\n    printf("a/b   = %d\\n", a / b);\n    printf("a%%b   = %d\\n", a % b);\n    printf("a/b*2 = %d\\n", a / b * 2);\n    printf("-7/2  = %d\\n", -7 / 2);\n    printf("1+2*3 = %d\\n", 1 + 2 * 3);\n    printf("(1+2)*3 = %d\\n", (1 + 2) * 3);\n\n    b = 2147483647;\n    printf("溢出: %d + 1 = %d\\n", b, b + 1);\n    return 0;\n}\n',
    exercises: [
      { t: '读入两个整数输出五种运算，然后测 b=0 会怎样', hint: '除数为 0 时程序会停下来报错' },
      { t: '读入秒数 3725，输出「1 小时 2 分 5 秒」', hint: 'h=s/3600; m=(s%3600)/60; sec=s%60' },
      { t: '只用 << 和 + 计算 n*10', hint: 'n*10 = (n<<3) + (n<<1)' },
      { t: '判断奇偶，用一行 printf + 三目', hint: '(n%2==0) ? "偶数" : "奇数"' }
    ],
    quiz: [
      {
        q: 'int a = 7 / 2 * 2; a 是多少？',
        options: ['7', '6', '7.0', '3'],
        answer: 1,
        explain: '/ 和 * 同级从左往右：7/2 = 3（砍掉小数），3*2 = 6。想得 7 要写 7 / 2.0 * 2。'
      },
      {
        q: 'if (0.5) 里的分支会不会执行？',
        options: ['不会，0.5 小于 1', '会，0.5 非 0 就是真', '语法错误', '看编译器'],
        answer: 1,
        explain: 'C89 没有布尔类型，条件是"非 0 即真"。0.5 非 0，所以为真。负数也一样为真。'
      },
      {
        q: 'int x = 2147483647; x = x + 1; 之后？',
        options: ['2147483648', '0', '绕回 -2147483648，且属于未定义行为', '程序崩溃'],
        answer: 2,
        explain: '实际多数编译器会绕回最小值，但 C 标准说这是未定义行为（UB），理论上可以发生任何事。不能依赖。'
      }
    ]
  },

  {
    id: 4,
    ch: 4,
    key: '04-branch',
    title: '让程序做选择',
    sub: 'if / else if / switch / 三目',
    goal: '会用分支，并且知道 = 和 == 的区别。',
    sections: [
      {
        h: '三条路：一条、两条、多条',
        p: '<code>if</code> 只吃<b>一条语句</b>。多分支从上往下判断，命中一个就跳出整条链——所以顺序很重要，<code>&gt;=60</code> 放在最上面会吃掉 95 分。'
      },
      {
        h: '永远加花括号',
        p: '缩进对编译器毫无意义。<code>if (x &gt; 0)</code> 后面只跟第一条语句，第二条无论如何都会执行。'
      },
      {
        h: '头号大坑：= 和 ==',
        p: '<code>if (x = 5)</code> 是<b>赋值</b>，表达式的值是 5，永远为真，而且编译器不报错。防身：把常量写左边 <code>if (5 == x)</code>，写错了编译器直接报错。'
      },
      {
        h: 'switch 的规矩',
        p: '括号里必须是<b>整数</b>（不能是浮点、字符串）；<code>case</code> 后面必须是常量；每个 case 都要 <code>break</code>，否则"贯穿"到下一个——偶尔是故意的（月份天数），但必须写注释说明。',
        code: 'switch (op)\n{\ncase \'+\': printf("%d\\n", a + b); break;\ncase \'-\': printf("%d\\n", a - b); break;\ndefault:  printf("不认识的运算符\\n"); break;\n}'
      }
    ],
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int score = 85;\n\n    if (score >= 90)\n    {\n        printf("A\\n");\n    }\n    else if (score >= 80)\n    {\n        printf("B\\n");\n    }\n    else\n    {\n        printf("C 或以下\\n");\n    }\n\n    switch (score / 10)\n    {\n    case 10:\n    case 9:\n        printf("等级 A\\n");\n        break;\n    case 8:\n        printf("等级 B\\n");\n        break;\n    default:\n        printf("等级 C 或以下\\n");\n        break;\n    }\n    return 0;\n}\n',
    exercises: [
      { t: '判断正数、负数、零', hint: '三个分支，注意 0 要单独判断' },
      { t: '三个整数输出最大的（不许用数组）', hint: '先假设 a 最大，再和 b、c 比' },
      { t: '判断闰年：能被 4 整除且不能被 100 整除，或能被 400 整除', hint: '(y%4==0 && y%100!=0) || y%400==0' },
      { t: '用 switch 做四则运算，除数为 0 要提示', hint: 'case \'/\' 里先 if (b == 0)' }
    ],
    quiz: [
      {
        q: 'if (x = 0) 会怎样？',
        options: ['判断 x 是否为 0', '把 0 赋给 x，条件为假，永远不执行', '编译报错', '死循环'],
        answer: 1,
        explain: '这是赋值不是比较。x 被改成 0，表达式值 0 为假。程序不报错、不崩溃，只是逻辑永远不成立——最难查的那种 bug。'
      },
      {
        q: 'switch 里忘了写 break 会？',
        options: ['编译报错', '继续执行下一个 case 的代码（贯穿）', '直接跳出 switch', '什么都不发生'],
        answer: 1,
        explain: '这叫 fall-through。有时是故意的（多个 case 共用一段代码），但多数时候是 bug。'
      },
      {
        q: 'switch (x) 里的 x 可以是？',
        options: ['int 或 char', 'double', '字符串', '任意类型'],
        answer: 0,
        explain: '只能是整数类型（int、char、枚举）。浮点和字符串都不行。'
      }
    ]
  },

  {
    id: 5,
    ch: 5,
    key: '05-loop',
    title: '让程序重复',
    sub: 'for / while / do-while / break / continue',
    goal: '会写循环，并且能把手算的边界验一遍。',
    sections: [
      {
        h: 'for 的三段：开始、条件、每轮变化',
        p: '执行顺序：<code>i = 0</code>（只一次）→ 判断 <code>i &lt; 5</code> → 执行循环体 → <code>i++</code> → 再判断……所以循环体执行 5 次，<b>结束后 i 是 5，不是 4</b>。'
      },
      {
        h: 'while 和 do-while',
        p: '<code>while</code> 可能一次都不执行；<code>do-while</code> <b>至少执行一次</b>，末尾那个分号不能省。写"输入到合法为止"用 do-while。'
      },
      {
        h: 'break 跳一层，continue 跳本轮',
        p: '<code>continue</code> 在 while 里很危险：如果 i++ 写在 continue 后面，就永远执行不到，直接死循环。',
        code: 'int i;\nfor (i = 1; i <= 10; i++)\n{\n    if (i == 5) continue;   /* 跳过 5 */\n    if (i == 8) break;      /* 到 8 结束 */\n    printf("%d ", i);       /* 1 2 3 4 6 7 */\n}'
      },
      {
        h: '写循环的四步法',
        p: '① 循环变量和初值 ② 终止条件 ③ 每轮变化 ④ <b>手动验三个时刻</b>：初值、终值前一个、终值。第 4 步能干掉九成的循环 bug。'
      }
    ],
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int i, j;\n    int sum = 0;\n\n    for (i = 1; i <= 100; i++)\n    {\n        sum += i;\n    }\n    printf("1..100 的和 = %d\\n", sum);\n\n    for (i = 1; i <= 5; i++)\n    {\n        for (j = 1; j <= i; j++)\n        {\n            printf("*");\n        }\n        printf("\\n");\n    }\n\n    i = 12345;\n    while (i > 0)\n    {\n        printf("%d ", i % 10);\n        i = i / 10;\n    }\n    printf("\\n");\n    return 0;\n}\n',
    exercises: [
      { t: '求 1..100 的偶数和', hint: 'for + if (i%2==0)' },
      { t: '读入 n，输出 n!（试试 n=20，看为什么不对）', hint: 'int 装不下 20!' },
      { t: '判断素数（试到 i*i<=n 就够）', hint: '2 到 sqrt(n) 之间没有因子就是素数' },
      { t: '输出斐波那契前 20 项', hint: 'a, b, t = a+b; a = b; b = t;' },
      { t: '打印 100 以内素数，每行 10 个', hint: '加个计数器，满 10 就换行' }
    ],
    quiz: [
      {
        q: 'for (i = 0; i < 5; i++) 循环结束后 i 是？',
        options: ['4', '5', '0', '不确定'],
        answer: 1,
        explain: 'i=4 执行完循环体后 i++ 变成 5，判断 5<5 为假才退出。所以是 5。这就是"差一"的来源。'
      },
      {
        q: 'while (i < 10) { if (i == 5) continue; i++; } 会怎样？',
        options: ['正常结束', '死循环', '报错', '少执行一次'],
        answer: 1,
        explain: 'i 到 5 时 continue 跳过 i++，i 永远是 5，条件永远成立。continue 一定要保证循环变量的变化在它之前发生。'
      },
      {
        q: 'do-while 和 while 的区别是？',
        options: ['没区别', 'do-while 至少执行一次', 'while 更快', 'do-while 不能有 break'],
        answer: 1,
        explain: 'do-while 先执行再判断，所以即使条件一开始就是假的，循环体也执行了一次。'
      }
    ]
  },

  {
    id: 6,
    ch: 7,
    key: '06-func',
    title: '函数',
    sub: '声明、值传递、作用域、递归',
    goal: '会把代码拆成函数，并且明白"参数是复印件"。',
    sections: [
      {
        h: '声明、定义、调用',
        p: '编译器从上往下读文件。<b>规矩：在文件顶部写函数声明</b>（prototype），定义放哪都行。这样改代码不用来回挪位置。',
        code: 'int add(int a, int b);      /* 声明 */\n\nint main(void)\n{\n    printf("%d\\n", add(3, 4));   /* 调用 */\n    return 0;\n}\n\nint add(int a, int b) { return a + b; }   /* 定义 */'
      },
      {
        h: '参数是复印件',
        p: '调用时实参的值被<b>复制</b>一份给形参。函数里怎么改都改不到外面。想让函数改外面，只能 <code>return</code> 新值，或者传地址（第 8 课）。',
        code: 'void tryChange(int x) { x = 100; }\n\nint main(void)\n{\n    int a = 5;\n    tryChange(a);\n    printf("%d\\n", a);   /* 还是 5 */\n    return 0;\n}'
      },
      {
        h: 'return 会立刻结束函数',
        p: '非 void 函数<b>每条路径都必须有 return</b>。漏了编译器不一定报错，返回值是垃圾——这种 bug 极难查。'
      },
      {
        h: '递归的两条铁律',
        p: '① 必须有终止条件 ② 每次调用必须更接近终止条件。少一条就是无限递归 → 栈溢出 → 崩溃。任何递归都能改写成循环。'
      }
    ],
    starter: '#include <stdio.h>\n\nint max(int a, int b);\nint factorial(int n);\nvoid tryChange(int x);\n\nint main(void)\n{\n    int a = 5;\n\n    printf("max(3,7) = %d\\n", max(3, 7));\n    printf("5! = %d\\n", factorial(5));\n\n    tryChange(a);\n    printf("调用后 a = %d（没变，因为传的是副本）\\n", a);\n    return 0;\n}\n\nint max(int a, int b)\n{\n    return (a > b) ? a : b;\n}\n\nint factorial(int n)\n{\n    if (n <= 1)\n    {\n        return 1;\n    }\n    return n * factorial(n - 1);\n}\n\nvoid tryChange(int x)\n{\n    x = 100;\n}\n',
    exercises: [
      { t: '写 max3(a,b,c)，内部调用 max', hint: 'return max(max(a,b),c);' },
      { t: '写 isPrime(n) 返回 0/1，打印 1..100 的素数', hint: '提前 return 0 能让代码短很多' },
      { t: '写递归 sumTo(n) 求 1+2+...+n', hint: 'n<=1 时返回 n' },
      { t: '写 printLine(n, c) 打印 n 个字符，用来画三角形', hint: '循环里 putchar(c)' }
    ],
    quiz: [
      {
        q: 'void swap(int a, int b) { int t=a; a=b; b=t; } 为什么没用？',
        options: ['类型写错了', '参数是副本，改的是复印件', '少了 return', '函数名冲突'],
        answer: 1,
        explain: '值传递。外面传进来的只是值的副本，函数里交换副本，外面的变量纹丝不动。要用指针（第 8 课）。'
      },
      {
        q: '非 void 函数某条路径忘了 return，会？',
        options: ['编译一定报错', '返回垃圾值，可能引发难查的 bug', '返回 0', '自动返回最后一个变量'],
        answer: 1,
        explain: 'C 不保证检查所有路径。VC2010 可能只给个警告，运行时返回寄存器里剩下的垃圾。'
      },
      {
        q: '递归必须有什么？',
        options: ['至少一个全局变量', '终止条件', '两个参数', '返回值'],
        answer: 1,
        explain: '没有终止条件就是无限递归，每次调用都占栈空间，很快就栈溢出崩溃。'
      }
    ]
  },

  {
    id: 7,
    ch: 6,
    key: '07-array',
    title: '数组与字符串',
    sub: '下标、排序、\\0、strlen',
    goal: '会处理一批数据，并且知道越界的后果。',
    sections: [
      {
        h: '下标 0 到 n-1',
        p: '长度为 5 的数组，合法下标是 0..4。最后一个元素是 <code>a[n-1]</code>。<b>C 不检查越界</b>：<code>a[5]</code> 编译器不拦，它老老实实读写那块内存，结果是乱码、崩溃，或者"看起来正常"但别处坏了。',
        code: 'int a[5] = {3, 1, 4, 1, 5};\nint i;\nint sum = 0;\nfor (i = 0; i < 5; i++)   /* 是 < 5，不是 <= 5 */\n{\n    sum += a[i];\n}'
      },
      {
        h: '求最值：初值用 a[0]',
        p: '用 0 当初值，遇到全是负数的数组就错了。同时数组传给函数时要<b>额外传长度</b>——函数里 <code>sizeof(arr)</code> 得到的是指针大小，不是数组大小。'
      },
      {
        h: '字符串是带 \\0 的 char 数组',
        p: '<code>"hello"</code> 占 6 个字节：5 个字母 + <code>\\0</code>。所有字符串函数靠 <code>\\0</code> 找结尾。所以 <code>sizeof(s)</code> 是 6 而 <code>strlen(s)</code> 是 5。'
      },
      {
        h: '字符串不能用 == 比较',
        p: '<code>a == b</code> 比的是地址，永远不等。要用 <code>strcmp(a,b) == 0</code>。赋值也不能用 <code>=</code>，要用 <code>strcpy</code>。输入用 <code>fgets</code>，别用 <code>gets</code>（已废弃且危险）。'
      }
    ],
    starter: '#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    int a[5] = {5, 3, 8, 1, 9};\n    int i, j, t;\n\n    for (i = 0; i < 5 - 1; i++)\n    {\n        for (j = 0; j < 5 - 1 - i; j++)\n        {\n            if (a[j] > a[j + 1])\n            {\n                t = a[j];\n                a[j] = a[j + 1];\n                a[j + 1] = t;\n            }\n        }\n    }\n\n    for (i = 0; i < 5; i++)\n    {\n        printf("%d ", a[i]);\n    }\n    printf("\\n");\n\n    {\n        char s[] = "hello";\n        printf("sizeof(s)=%u strlen(s)=%u\\n", (unsigned)sizeof(s), (unsigned)strlen(s));\n    }\n    return 0;\n}\n',
    exercises: [
      { t: '读入 10 个数，输出和、平均、最大、最小', hint: '最值初值用 a[0]' },
      { t: '把数组倒序（真的交换，不是倒着打印）', hint: 'i 和 n-1-i 两两交换' },
      { t: '不用 strlen，自己写 myStrlen', hint: 'while (s[i] != \'\\0\') i++;' },
      { t: '判断回文：level 是，hello 不是', hint: '首尾两个指针往中间走' },
      { t: '3x3 矩阵转置', hint: 'm[i][j] 和 m[j][i] 交换' }
    ],
    quiz: [
      {
        q: 'int a[5]; 合法下标范围是？',
        options: ['1..5', '0..5', '0..4', '0..6'],
        answer: 2,
        explain: '长度 5 的数组下标是 0,1,2,3,4。a[5] 已经在数组外面了，C 不会拦你。'
      },
      {
        q: 'char s[] = "hello"; sizeof(s) 和 strlen(s) 分别是？',
        options: ['5 和 5', '5 和 6', '6 和 5', '6 和 6'],
        answer: 2,
        explain: 'sizeof 算的是整个数组的字节数（含 \\0），strlen 数的是字符个数（不含 \\0）。'
      },
      {
        q: '判断两个字符串相等，应该写？',
        options: ['if (a == b)', 'if (strcmp(a,b) == 0)', 'if (a.equals(b))', 'if (strlen(a) == strlen(b))'],
        answer: 1,
        explain: 'a == b 比的是两个指针（地址），永远不相等。strcmp 返回 0 才表示内容相同。'
      }
    ]
  },

  {
    id: 8,
    ch: 8,
    key: '08-pointer',
    title: '指针',
    sub: '& / * / NULL / 指针与数组',
    goal: '搞懂"指针就是存地址的变量"，并且敢用它。',
    sections: [
      {
        h: '一句话：指针存的是地址',
        p: '<code>&amp;</code> 取地址，<code>*</code> 顺着地址取值。<code>*p = 100</code> 和 <code>a = 100</code> 改的是<b>同一块内存</b>。指针的全部威力就在这：通过地址间接操作数据。',
        code: 'int a = 42;\nint *p = &a;\n\nprintf("%d\\n", a);    /* 42 */\nprintf("%d\\n", *p);   /* 42 */\n*p = 100;\nprintf("%d\\n", a);    /* 100 */'
      },
      {
        h: '让函数改外部变量',
        p: '第 6 课失败的 swap，用指针就能修好：<b>调用时传 <code>&amp;x</code>，函数里用 <code>*</code></b>——这一对是配套的。',
        code: 'void swap(int *a, int *b)\n{\n    int t = *a;\n    *a = *b;\n    *b = t;\n}\n\nint x = 3, y = 5;\nswap(&x, &y);   /* x=5, y=3 */'
      },
      {
        h: 'a[i] 就是 *(a+i)',
        p: '数组名在表达式里会退化成指向首元素的指针。指针 +1 不是加一个字节，而是<b>加一个元素的大小</b>——这就是"指针有类型"的原因。',
        code: 'int a[5] = {10, 20, 30, 40, 50};\nint *p = a;\n\nprintf("%d\\n", a[2]);       /* 30 */\nprintf("%d\\n", *(a + 2));   /* 30，完全一样 */\nprintf("%d\\n", p[2]);       /* 30 */'
      },
      {
        h: '指针必须初始化',
        p: '没初始化的指针是<b>野指针</b>，指向哪算哪。<b>规矩：声明时不知道指向哪就写 <code>= NULL</code>，用之前先检查非空。</b>对 NULL 解引用必然崩溃。'
      }
    ],
    starter: '#include <stdio.h>\n\nvoid swap(int *a, int *b);\n\nint main(void)\n{\n    int a = 42;\n    int *p = &a;\n    int arr[5] = {10, 20, 30, 40, 50};\n    int *q;\n\n    printf("a  = %d\\n", a);\n    printf("*p = %d\\n", *p);\n\n    *p = 100;\n    printf("改过之后 a = %d\\n", a);\n\n    printf("arr[2]=%d *(arr+2)=%d\\n", arr[2], *(arr + 2));\n\n    printf("用指针遍历: ");\n    for (q = arr; q < arr + 5; q++)\n    {\n        printf("%d ", *q);\n    }\n    printf("\\n");\n\n    {\n        int x = 3, y = 5;\n        swap(&x, &y);\n        printf("swap 之后 x=%d y=%d\\n", x, y);\n    }\n    return 0;\n}\n\nvoid swap(int *a, int *b)\n{\n    int t = *a;\n    *a = *b;\n    *b = t;\n}\n',
    exercises: [
      { t: '打印 a、&a、p、*p、&p 五个值，各自是什么意思', hint: '&p 是指针自己的地址' },
      { t: '写 getMinMax(a, n, &min, &max)，一次返回两个值', hint: '函数只能 return 一个，其余的靠指针带出来' },
      { t: '用指针写 myStrlen（不许用下标）', hint: 'while (*s) { s++; n++; }' },
      { t: '用两个指针从两头往中间走，反转数组', hint: 'i 从头，j 从尾，交换后 i++ j--' }
    ],
    quiz: [
      {
        q: 'int *p; 之后直接 *p = 5; 会？',
        options: ['正常赋值', '野指针，崩溃或破坏别处的数据', '编译报错', 'p 自动变成 NULL'],
        answer: 1,
        explain: 'p 里是垃圾地址，往那个地址写东西就是踩雷。所以指针声明时要初始化成 NULL。'
      },
      {
        q: 'int a[5]; int *p = a; 那么 p+1 指向？',
        options: ['下一个字节', 'a[1]', 'a[0] 的后半部分', '不确定'],
        answer: 1,
        explain: '指针算术按元素大小走：p 是 int*，+1 前进 4 个字节，正好是下一个元素。'
      },
      {
        q: '为什么 scanf 要写 &x？',
        options: ['习惯写法', 'scanf 要通过地址修改 x', '& 是用来取值的', '防止溢出'],
        answer: 1,
        explain: 'scanf 要改你的变量，只能通过地址。给它值的话，它改的是自己那份副本，你的变量不会变，还会把值当地址用导致崩溃。'
      }
    ]
  }

,
  {
    id: 9,
    ch: 9,
    key: '09-struct',
    title: '结构体：自己造一个类型',
    sub: 'struct / 数组 / 指针 / 链表 / 枚举 / typedef',
    goal: '把几个不同类型的变量打包成一个整体，用来描述"一个学生"这种对象。',
    sections: [
      {
        h: '为什么需要结构体',
        p: '一个学生有学号、姓名、性别、年龄、成绩、住址 —— 类型各不相同，但属于同一个人。用 6 个独立变量存，它们之间没有任何"在一起"的关系；用结构体，就是把它们绑成一个整体。老师课上的原话：<b>"用户自己建立由不同类型数据组成的组合型的数据结构"</b>。',
        code: 'struct student\n{\n    int   num;\n    char  name[20];\n    char  gender;\n    int   age;\n    float score;\n    char  addr[30];\n};'
      },
      {
        h: '定义变量的三种写法',
        p: '<b>① 先声明类型，再定义变量</b>：<code>struct student s1, s2;</code><br><b>② 声明类型的同时定义变量</b>：在大括号后面直接写 <code>} s1, s2;</code><br><b>③ 用 typedef 起别名</b>：<code>typedef struct { ... } Student;</code> 之后可以直接写 <code>Student s1;</code>',
        code: 'struct student { int num; char name[20]; };\nstruct student s1;          /* 写法一 */\n\nstruct student { int num; char name[20]; } s2;   /* 写法二 */\n\ntypedef struct { int num; char name[20]; } Student;\nStudent s3;                 /* 写法三，工程里最常见 */'
      },
      {
        h: '初始化与引用：用点访问分量',
        p: '成员（分量）用 <code>.</code> 访问。<b>输入输出不能整个来</b>，要一个分量一个分量地读、写 —— 这是老师 PPT 里特意标红的一句。字符串成员要用 <code>strcpy</code> 赋值，不能直接 <code>=</code>。',
        code: 'struct student a = {10101, "Li Lin", \'M\', "123 Beijing Road"};\n\nprintf("%d\\n%s\\n%c\\n%s\\n", a.num, a.name, a.gender, a.addr);\n\nscanf("%d %s %c %s", &a.num, a.name, &a.gender, a.addr);\nstrcpy(a.name, "Wang");     /* 数组不能用 = 赋值 */'
      },
      {
        h: '结构体数组',
        p: '一个结构体描述一个人，结构体数组描述一群人。例 9.3 统计选票就是典型：3 个候选人各一个元素，每读一个名字就去数组里找匹配的，把 count 加一。',
        code: 'struct Person { char name[20]; int count; } leader[3] =\n{\n    {"Li", 0}, {"Zhang", 0}, {"Sun", 0}\n};\n\nprintf("%s\\t%d", leader[0].name, leader[0].count);'
      },
      {
        h: '结构体指针：p->num',
        p: '指向结构体的指针，成员访问有三种等价写法：<code>s1.num</code>、<code>(*p).num</code>、<code>p->num</code>。注意 <code>*p.num</code> 是错的 —— 点号的优先级比 <code>*</code> 高，它等于 <code>*(p.num)</code>。',
        code: 'struct student s1, *p;\np = &s1;\n\np->num = 10101;      /* 等价于 (*p).num = 10101; 也等价于 s1.num */\nprintf("%d\\n", p->num);'
      },
      {
        h: '链表：结构体里放一个指向自己的指针',
        p: '<b>静态链表</b>：几个结构体节点用 next 串起来，最后一个是 NULL。<b>动态链表</b>：每次用 <code>malloc</code> 开一个新节点，把上一个节点的 next 指向它。老师课上给了完整流程：head → p1 开节点 → 读数据 → p2->next = p1 → p2 = p1 → 反复，直到学号读成 0。',
        code: 'struct Student\n{\n    int num;\n    float score;\n    struct Student *next;     /* 指向同类型 */\n};\n\n#define LEN sizeof(struct Student)\np1 = (struct Student *)malloc(LEN);\np2->next = p1;\np2 = p1;'
      },
      {
        h: 'malloc / free：动态内存',
        p: '<code>malloc(size)</code> 在堆上开 size 个字节，返回首地址；失败返回 NULL。开出来的空间用完了要 <code>free(p)</code> 还回去，否则就是内存泄漏。<b>malloc 的返回值是 void*，赋给结构体指针时要强制转换</b>，而且用完必须判断是不是 NULL。',
        code: '#include <stdlib.h>\n\np = (struct Student *)malloc(sizeof(struct Student));\nif (p == NULL) { printf("内存不足\\n"); exit(0); }\n...\nfree(p);'
      },
      {
        h: '枚举与 typedef',
        p: '枚举：把可能的取值一一列出来，变量的值只能在其中。<code>enum Weekday {sun, mon, ...};</code> 然后 <code>enum Weekday w1; w1 = mon;</code> 是对的，<code>w1 = monday;</code> 是错的。typedef 只是起别名，不产生新类型。'
      }
    ],
    starter: '#include <stdio.h>\n#include <string.h>\n\nstruct student\n{\n    int   num;\n    char  name[20];\n    char  gender;\n    float score;\n};\n\nint main(void)\n{\n    struct student a = {10101, "Li Lin", \'M\', 89.5};\n    struct student b = {10102, "Wang Wu", \'M\', 78.0};\n    struct student *p = &a;\n\n    printf("%d %s %c %.1f\\n", p->num, p->name, p->gender, p->score);\n\n    p = &b;\n    printf("%d %s %.1f\\n", (*p).num, p->name, p->score);\n\n    a = b;                      /* 同类型结构体可以整体赋值 */\n    printf("赋值后 a.num = %d\\n", a.num);\n\n    return 0;\n}\n',
    exercises: [
      { t: '定义 struct student（学号/姓名/性别/年龄/成绩/住址），输入一个人的信息再输出' },
      { t: '结构体数组存 5 个学生，输出平均分最高的那个' },
      { t: '用结构体指针改写上一题（用 p->score 访问）' },
      { t: '统计选票：3 个候选人，输入若干名字，输出各人得票' }
    ],
    quiz: [
      {
        q: 'struct student { int num; char name[20]; }; 这句执行后，内存里发生了什么？',
        options: ['分配了一个 student 变量', '什么都没分配，只是声明了一个类型', '分配了 24 个字节', '定义了 num 和 name 两个变量'],
        answer: 1,
        explain: '声明结构体类型只是"画了个图纸"，不占内存。要写 struct student s1; 才真正分配。'
      },
      {
        q: '通过结构体指针 p 访问 num 成员，正确写法是？',
        options: ['p.num', '*p.num', 'p->num', 'p::num'],
        answer: 2,
        explain: 'p->num 等价于 (*p).num。写成 *p.num 会因为 . 优先级高于 * 而变成 *(p.num)，编译不过。'
      },
      {
        q: '把字符串复制到结构体的 char name[20] 成员里，应该用？',
        options: ['s.name = "Li"', 'strcpy(s.name, "Li")', 's->name = "Li"', 'memcpy 之外都不行'],
        answer: 1,
        explain: '数组名是常量，不能用 = 赋值。结构体里的字符数组也一样，只能用 strcpy。'
      }
    ]
  },

  {
    id: 10,
    ch: 10,
    key: '10-file',
    title: '文件：把数据存到磁盘上',
    sub: 'FILE* / fopen / fclose / 读写 / 常见错误',
    goal: '程序跑完数据还在——用文件读进来、写出去。',
    sections: [
      {
        h: 'FILE *：文件的"句柄"',
        p: 'C 不让你直接操作磁盘，而是给你一个 FILE 结构体（里面记着文件名、状态、当前读写位置）。你拿到的只是指向它的指针 <code>FILE *fp</code>。这个类型定义在 <code>stdio.h</code> 里。',
        code: 'FILE *fp1, *fp2, *fp3;   /* 三个文件，三个句柄 */'
      },
      {
        h: '打开与关闭',
        p: '<code>fopen(文件名, 方式)</code> 打开，方式：<code>"r"</code> 只读（文件必须存在）、<code>"w"</code> 写（不存在则创建，<b>存在则清空</b>）、<code>"a"</code> 追加、加 <code>b</code> 是二进制。返回 NULL 表示失败 —— <b>必须检查</b>，这是老师 PPT 里给的模板。',
        code: 'FILE *fp;\nif ((fp = fopen("file1", "r")) == NULL)\n{\n    printf("cannot open this file\\n");\n    exit(0);            /* 要 #include <stdlib.h> */\n}\n...\nfclose(fp);             /* 不关会丢数据 */'
      },
      {
        h: '四种读写方式',
        p: '<b>字符</b>：<code>fgetc(fp)</code> / <code>fputc(ch, fp)</code>（读到结尾返回 EOF，即 -1）<br><b>字符串</b>：<code>fgets(s, n, fp)</code> / <code>fputs(s, fp)</code><br><b>格式化</b>：<code>fscanf(fp, "%d", &amp;x)</code> / <code>fprintf(fp, "%d", x)</code><br><b>二进制块</b>：<code>fread</code> / <code>fwrite</code>',
        code: 'ch = fgetc(fp);\nwhile (ch != EOF)\n{\n    putchar(ch);\n    ch = fgetc(fp);\n}\n\nfprintf(fp, "%d %s\\n", 101, "Li");'
      },
      {
        h: '例 10.1：从键盘写到磁盘',
        p: '逐字符读键盘（<code>getchar</code>），不是 # 就一直 <code>fputc</code> 写进文件，读到 # 停、关闭文件。这就是"边读边写"最基本的模型。',
        code: 'ch = getchar();\nwhile (ch != \'#\')\n{\n    fputc(ch, fp);\n    ch = getchar();\n}\nfclose(fp);'
      },
      {
        h: '四个最常见的错误',
        p: '① 不检查 <code>fopen</code> 返回的 NULL，后面 fscanf 直接崩；② 忘记 <code>fclose</code>，最后一段数据没落盘；③ 路径写错（Windows 里反斜杠要写两个 <code>\\\\</code>）；④ 用 <code>"w"</code> 打开一个想保留的文件，内容被清空。<br><b>这个模拟器里有一个"虚拟磁盘"</b>：文件存在浏览器里，写完能在下面的「文件」标签看到内容，还能导出成真的 .txt。换一个程序再读，文件还在。'
      }
    ],
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    FILE *fp;\n    char line[100];\n    int i;\n\n    /* 1. 写：用 "w" 打开，会清空原内容 */\n    fp = fopen("note.txt", "w");\n    if (fp == NULL)\n    {\n        printf("打不开文件\\n");\n        return 1;\n    }\n    fprintf(fp, "学号 姓名 成绩\\n");\n    for (i = 1; i <= 3; i++)\n    {\n        fprintf(fp, "%d  学生%d  %d\\n", 101 + i, i, 70 + i * 5);\n    }\n    fclose(fp);\n\n    /* 2. 读回来看一眼 */\n    printf("写完了，读回来：\\n");\n    fp = fopen("note.txt", "r");\n    while (fgets(line, 100, fp) != NULL)\n    {\n        printf("%s", line);\n    }\n    fclose(fp);\n\n    return 0;\n}\n',
    exercises: [
      { t: '把 1~100 写进 numbers.txt，一行一个数' },
      { t: '读 numbers.txt，求出总和和平均值' },
      { t: '把一个文件的内容复制到另一个文件（逐字符）' },
      { t: '统计一个文本文件里有多少个字符、多少个换行' }
    ],
    quiz: [
      {
        q: 'fopen 打开失败时返回什么？',
        options: ['0', 'NULL', '-1', '空字符串'],
        answer: 1,
        explain: '返回 NULL。所以打开之后必须 if (fp == NULL) 处理，否则后面读写会崩溃。'
      },
      {
        q: '用 "w" 方式打开一个已有内容的文件，会怎样？',
        options: ['在原内容后面追加', '原内容被清空', '报错', '随机覆盖一部分'],
        answer: 1,
        explain: '"w" 是覆盖写：文件存在就先清空。想保留原内容要用 "a"（追加）。'
      },
      {
        q: 'fgetc(fp) 读到文件末尾时返回什么？',
        options: ['0', 'EOF（-1）', '换行符', 'NULL'],
        answer: 1,
        explain: '返回 EOF，它定义在 stdio.h 里，值是 -1。所以循环条件常写 while ((ch = fgetc(fp)) != EOF)。'
      },
      {
        q: '程序里写了 fopen 但从不 fclose，可能出什么问题？',
        options: ['没有影响', '最后一段数据可能没写进文件', '文件被锁死', '编译报错'],
        answer: 1,
        explain: '数据先写到缓冲区，fclose 时才真正落盘。不关文件就退出，缓冲区里的内容可能丢失。'
      }
    ]
  }
];
