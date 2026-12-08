/* 练习详情：每题的思路、模板、参考解、判分样例。
   键是「课号-题号」。expect 是判分用的标准输出（输入见 stdin）。 */
window.EX_DETAIL = {
  '1-0': {
    think: '一个 printf 管一行，末尾加 \\n 换行。输出内容是自己的信息，所以这题没有标准答案。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    printf("\\n");\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    printf("张三\\n");\n    printf("南京财经大学\\n");\n    printf("2026-12-08\\n");\n    return 0;\n}'
  },
  '1-1': {
    think: '\\t 是制表符，跳到下一个 8 的倍数位置。中文字符占两格，所以中文表格常常对不齐，用英文或空格手动调。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    printf("Name\\tAge\\n");\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    printf("Name\\tAge\\n");\n    printf("Zhang\\t18\\n");\n    printf("Li\\t19\\n");\n    return 0;\n}'
  },
  '1-2': {
    think: '百分号在 printf 里是格式符的开头，要输出它本身必须写两个。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    printf("\\n");\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    printf("100%% 正确\\n");\n    return 0;\n}',
    stdin: '',
    expect: '100% 正确'
  },
  '1-3': {
    think: 'main 的返回值会变成进程退出码，在状态栏能看到。能改说明 return 0 不是装饰。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    printf("hello\\n");\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    printf("hello\\n");\n    return 3;\n}'
  },
  '2-0': {
    think: '五个运算用同一个 printf 或分几行都行。注意除法和取余时第二个数不能是 0。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a, b;\n\n    scanf("%d%d", &a, &b);\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int a, b;\n\n    scanf("%d%d", &a, &b);\n    printf("和=%d 差=%d 积=%d 商=%d 余=%d\\n", a + b, a - b, a * b, a / b, a % b);\n    return 0;\n}',
    stdin: '7 3',
    expect: '和=10 差=4 积=21 商=2 余=1'
  },
  '2-1': {
    think: 'F = C × 9 / 5 + 32。如果 C 是整数，先乘 9 再除以 5 就不会丢小数；要保留一位小数就用 %.1f，并把 C 定义成 float。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    float c, f;\n\n    scanf("%f", &c);\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    float c, f;\n\n    scanf("%f", &c);\n    f = c * 9 / 5 + 32;\n    printf("%.1f\\n", f);\n    return 0;\n}',
    stdin: '37',
    expect: '98.6'
  },
  '2-2': {
    think: '百位 = n/100，十位 = n/10%10，个位 = n%10。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int n;\n\n    scanf("%d", &n);\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int n;\n\n    scanf("%d", &n);\n    printf("百位=%d 十位=%d 个位=%d\\n", n / 100, n / 10 % 10, n % 10);\n    return 0;\n}',
    stdin: '375',
    expect: '百位=3 十位=7 个位=5'
  },
  '2-3': {
    think: '漏 & 时 VC2010 不报错，运行直接崩。把这个错误亲手犯一次，比看十遍书有用。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a;\n    scanf("%d", a);\n    printf("%d\\n", a);\n    return 0;\n}',
    answer: '// 正确写法是 scanf("%d", &a);\n// 少了 & 之后程序会崩，这就是 C 最坑的地方：编译期不拦你。'
  },
  '3-0': {
    think: '五种运算：+ - * / %；b=0 时 / 和 % 会让程序崩（整数除零）。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a, b;\n\n    scanf("%d%d", &a, &b);\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int a, b;\n\n    scanf("%d%d", &a, &b);\n    printf("%d %d %d %d %d\\n", a + b, a - b, a * b, a / b, a % b);\n    return 0;\n}',
    stdin: '12 5',
    expect: '17 7 60 2 2'
  },
  '3-1': {
    think: '小时 = s/3600，剩下 s%3600；分钟 = 剩下的 /60；秒 = 剩下的 %60。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int s;\n\n    scanf("%d", &s);\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int s;\n\n    scanf("%d", &s);\n    printf("%d 小时 %d 分 %d 秒\\n", s / 3600, s % 3600 / 60, s % 60);\n    return 0;\n}',
    stdin: '3725',
    expect: '1 小时 2 分 5 秒'
  },
  '3-2': {
    think: 'n<<3 是 n*8，n<<1 是 n*2，所以 n*10 = (n<<3) + (n<<1)。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int n;\n\n    scanf("%d", &n);\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int n;\n\n    scanf("%d", &n);\n    printf("%d\\n", (n << 3) + (n << 1));\n    return 0;\n}',
    stdin: '7',
    expect: '70'
  },
  '3-3': {
    think: 'n % 2 等于 0 就是偶数。三目运算符 a ? b : c 可以塞进 printf 的参数里。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int n;\n\n    scanf("%d", &n);\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int n;\n\n    scanf("%d", &n);\n    printf("%s\\n", n % 2 == 0 ? "偶数" : "奇数");\n    return 0;\n}',
    stdin: '7',
    expect: '奇数'
  },
  '4-0': {
    think: '三种情况用 if / else if / else 正好三条分支，判断顺序无所谓，但要覆盖全部。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int n;\n\n    scanf("%d", &n);\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int n;\n\n    scanf("%d", &n);\n    if (n > 0) printf("正数\\n");\n    else if (n < 0) printf("负数\\n");\n    else printf("零\\n");\n    return 0;\n}',
    stdin: '-5',
    expect: '负数'
  },
  '4-1': {
    think: '先假设 a 最大，再分别和 b、c 比，谁大就把谁记成 max。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a, b, c, max;\n\n    scanf("%d%d%d", &a, &b, &c);\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int a, b, c, max;\n\n    scanf("%d%d%d", &a, &b, &c);\n    max = a;\n    if (b > max) max = b;\n    if (c > max) max = c;\n    printf("%d\\n", max);\n    return 0;\n}',
    stdin: '3 9 5',
    expect: '9'
  },
  '4-2': {
    think: '闰年条件：(能被 4 整除且不能被 100 整除) 或 (能被 400 整除)。括号不能少。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int y;\n\n    scanf("%d", &y);\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int y;\n\n    scanf("%d", &y);\n    if ((y % 4 == 0 && y % 100 != 0) || y % 400 == 0)\n        printf("是闰年\\n");\n    else\n        printf("不是闰年\\n");\n    return 0;\n}',
    stdin: '2000',
    expect: '是闰年'
  },
  '4-3': {
    think: 'switch 的 case 只能是整数或字符，所以用 op 的字符来分支。除数为 0 要单独判断。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    double a, b;\n    char op;\n\n    scanf("%lf %c %lf", &a, &op, &b);\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    double a, b;\n    char op;\n\n    scanf("%lf %c %lf", &a, &op, &b);\n    switch (op)\n    {\n    case \'+\': printf("%.2f\\n", a + b); break;\n    case \'-\': printf("%.2f\\n", a - b); break;\n    case \'*\': printf("%.2f\\n", a * b); break;\n    case \'/\':\n        if (b == 0) printf("除数不能为 0\\n");\n        else printf("%.2f\\n", a / b);\n        break;\n    default: printf("不认识的运算符\\n");\n    }\n    return 0;\n}',
    stdin: '8 / 2',
    expect: '4.00'
  }
};

Object.assign(window.EX_DETAIL, {
  '5-0': {
    think: '循环 1~100，只把偶数累加。判断偶数用 i % 2 == 0。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int i, sum = 0;\n\n    for (i = 1; i <= 100; i++)\n    {\n\n    }\n    printf("%d\\n", sum);\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int i, sum = 0;\n\n    for (i = 1; i <= 100; i++)\n    {\n        if (i % 2 == 0) sum = sum + i;\n    }\n    printf("%d\\n", sum);\n    return 0;\n}',
    stdin: '',
    expect: '2550'
  },
  '5-1': {
    think: 'n! = 1×2×…×n。n=20 时结果是 2432902008176640000，超过 int 的范围（约 21 亿），会溢出成一个负数。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int n, i;\n    long f = 1;\n\n    scanf("%d", &n);\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int n, i;\n    long f = 1;\n\n    scanf("%d", &n);\n    for (i = 1; i <= n; i++) f = f * i;\n    printf("%ld\\n", f);\n    return 0;\n}',
    stdin: '10',
    expect: '3628800'
  },
  '5-2': {
    think: '试除 2 到 i-1（试到 i/2 也行）。找到一个因子就 break，说明不是素数。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int n, i, ok = 1;\n\n    scanf("%d", &n);\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int n, i, ok = 1;\n\n    scanf("%d", &n);\n    for (i = 2; i < n; i++)\n    {\n        if (n % i == 0) { ok = 0; break; }\n    }\n    if (ok) printf("是素数\\n");\n    else printf("不是素数\\n");\n    return 0;\n}',
    stdin: '97',
    expect: '是素数'
  },
  '5-3': {
    think: '前两项手动给 1、1，从第 3 项起用 a[i]=a[i-1]+a[i-2]。注意别越界。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a[20], i;\n\n    a[0] = 1;\n    a[1] = 1;\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int a[20], i;\n\n    a[0] = 1;\n    a[1] = 1;\n    for (i = 2; i < 20; i++) a[i] = a[i - 1] + a[i - 2];\n    for (i = 0; i < 20; i++) printf("%d ", a[i]);\n    printf("\\n");\n    return 0;\n}',
    stdin: '',
    expect: '1 1 2 3 5 8 13 21 34 55 89 144 233 377 610 987 1597 2584 4181 6765'
  },
  '5-4': {
    think: '外层 i 从 2 到 99，内层试除。每输出一个素数计数加 1，满 10 个就换行。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int i, j, ok, n = 0;\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int i, j, ok, n = 0;\n\n    for (i = 2; i < 100; i++)\n    {\n        ok = 1;\n        for (j = 2; j < i; j++)\n            if (i % j == 0) { ok = 0; break; }\n        if (ok)\n        {\n            printf("%d ", i);\n            n++;\n            if (n % 10 == 0) printf("\\n");\n        }\n    }\n    printf("\\n");\n    return 0;\n}',
    stdin: '',
    expect: '2 3 5 7 11 13 17 19 23 29\n31 37 41 43 47 53 59 61 67 71\n73 79 83 89 97'
  },
  '6-0': {
    think: '先写 max(a,b)，再写 max3 调两次 max。函数要写在调用它的函数前面。',
    starter: '#include <stdio.h>\n\nint max(int a, int b)\n{\n    return a > b ? a : b;\n}\n\nint max3(int a, int b, int c)\n{\n\n}\n\nint main(void)\n{\n    printf("%d\\n", max3(3, 9, 5));\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint max(int a, int b)\n{\n    return a > b ? a : b;\n}\n\nint max3(int a, int b, int c)\n{\n    return max(max(a, b), c);\n}\n\nint main(void)\n{\n    printf("%d\\n", max3(3, 9, 5));\n    return 0;\n}',
    stdin: '',
    expect: '9'
  },
  '6-1': {
    think: 'isPrime 返回 1 或 0，main 里循环调用它。注意 1 不是素数。',
    starter: '#include <stdio.h>\n\nint isPrime(int n)\n{\n\n}\n\nint main(void)\n{\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint isPrime(int n)\n{\n    int i;\n    if (n < 2) return 0;\n    for (i = 2; i < n; i++)\n        if (n % i == 0) return 0;\n    return 1;\n}\n\nint main(void)\n{\n    int n, c = 0;\n    for (n = 1; n <= 100; n++)\n        if (isPrime(n)) c++;\n    printf("%d\\n", c);\n    return 0;\n}',
    stdin: '',
    expect: '25'
  },
  '6-2': {
    think: '递归就是"函数自己调自己"。要有终止条件（n<=1 时返回 1），否则永远不结束。',
    starter: '#include <stdio.h>\n\nint sumTo(int n)\n{\n\n}\n\nint main(void)\n{\n    printf("%d\\n", sumTo(100));\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint sumTo(int n)\n{\n    if (n <= 1) return 1;\n    return n + sumTo(n - 1);\n}\n\nint main(void)\n{\n    printf("%d\\n", sumTo(100));\n    return 0;\n}',
    stdin: '',
    expect: '5050'
  },
  '6-3': {
    think: 'printLine 打印 n 个字符，外层循环控制行数，内层控制每行的个数。',
    starter: '#include <stdio.h>\n\nvoid printLine(int n, char c)\n{\n\n}\n\nint main(void)\n{\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nvoid printLine(int n, char c)\n{\n    int i;\n    for (i = 0; i < n; i++) printf("%c", c);\n    printf("\\n");\n}\n\nint main(void)\n{\n    int i;\n    for (i = 1; i <= 4; i++) printLine(i, \'*\');\n    return 0;\n}',
    stdin: '',
    expect: '*\n**\n***\n****'
  },
  '7-0': {
    think: '一遍循环同时算和、找最大最小。平均值要转成浮点再除。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a[10], i;\n\n    for (i = 0; i < 10; i++) scanf("%d", &a[i]);\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int a[10], i, sum = 0, max, min;\n\n    for (i = 0; i < 10; i++) scanf("%d", &a[i]);\n    max = min = a[0];\n    for (i = 0; i < 10; i++)\n    {\n        sum += a[i];\n        if (a[i] > max) max = a[i];\n        if (a[i] < min) min = a[i];\n    }\n    printf("和=%d 平均=%.2f 最大=%d 最小=%d\\n", sum, (float)sum / 10, max, min);\n    return 0;\n}',
    stdin: '5 8 3 9 1 7 2 6 4 10',
    expect: '和=55 平均=5.50 最大=10 最小=1'
  },
  '7-1': {
    think: '用两个下标 i、j，i 从头走、j 从尾走，交换 a[i] 和 a[j]，直到 i >= j。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a[6] = {1, 2, 3, 4, 5, 6};\n    int i, j, t;\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int a[6] = {1, 2, 3, 4, 5, 6};\n    int i, j, t;\n\n    for (i = 0, j = 5; i < j; i++, j--)\n    {\n        t = a[i]; a[i] = a[j]; a[j] = t;\n    }\n    for (i = 0; i < 6; i++) printf("%d ", a[i]);\n    printf("\\n");\n    return 0;\n}',
    stdin: '',
    expect: '6 5 4 3 2 1'
  },
  '7-2': {
    think: '字符串以 \\0 结尾，从头数到 \\0 就是长度。',
    starter: '#include <stdio.h>\n\nint myStrlen(char s[])\n{\n\n}\n\nint main(void)\n{\n    printf("%d\\n", myStrlen("hello"));\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint myStrlen(char s[])\n{\n    int n = 0;\n    while (s[n] != \'\\0\') n++;\n    return n;\n}\n\nint main(void)\n{\n    printf("%d\\n", myStrlen("hello"));\n    return 0;\n}',
    stdin: '',
    expect: '5'
  },
  '7-3': {
    think: '两个下标分别从两头往中间走，对应字符都相同就是回文。',
    starter: '#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    char s[100];\n    int i, j, ok = 1;\n\n    scanf("%s", s);\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    char s[100];\n    int i, j, ok = 1;\n\n    scanf("%s", s);\n    j = strlen(s) - 1;\n    for (i = 0; i < j; i++, j--)\n        if (s[i] != s[j]) { ok = 0; break; }\n    if (ok) printf("是回文\\n");\n    else printf("不是回文\\n");\n    return 0;\n}',
    stdin: 'level',
    expect: '是回文'
  },
  '7-4': {
    think: '转置就是把 a[i][j] 放到 b[j][i]。两层循环走一遍即可。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a[3][3] = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};\n    int b[3][3];\n    int i, j;\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int a[3][3] = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};\n    int b[3][3];\n    int i, j;\n\n    for (i = 0; i < 3; i++)\n        for (j = 0; j < 3; j++)\n            b[j][i] = a[i][j];\n    for (i = 0; i < 3; i++)\n    {\n        for (j = 0; j < 3; j++) printf("%d ", b[i][j]);\n        printf("\\n");\n    }\n    return 0;\n}',
    stdin: '',
    expect: '1 4 7\n2 5 8\n3 6 9'
  },
  '8-0': {
    think: 'a 是值，&a 是地址，p 是地址，*p 是地址里的值，&p 是指针自己的地址。地址每次运行都不一样，所以这题没有标准输出。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a = 42;\n    int *p = &a;\n\n    printf("a = %d\\n", a);\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int a = 42;\n    int *p = &a;\n\n    printf("a   = %d\\n", a);\n    printf("&a  = %p\\n", (void *)&a);\n    printf("p   = %p\\n", (void *)p);\n    printf("*p  = %d\\n", *p);\n    printf("&p  = %p\\n", (void *)&p);\n    return 0;\n}'
  },
  '8-1': {
    think: '函数里改 *min 和 *max 就是改外面的变量。调用时要传 &min、&max。',
    starter: '#include <stdio.h>\n\nvoid getMinMax(int a[], int n, int *min, int *max)\n{\n\n}\n\nint main(void)\n{\n    int a[5] = {7, 2, 9, 4, 6};\n    int lo, hi;\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nvoid getMinMax(int a[], int n, int *min, int *max)\n{\n    int i;\n    *min = *max = a[0];\n    for (i = 1; i < n; i++)\n    {\n        if (a[i] < *min) *min = a[i];\n        if (a[i] > *max) *max = a[i];\n    }\n}\n\nint main(void)\n{\n    int a[5] = {7, 2, 9, 4, 6};\n    int lo, hi;\n\n    getMinMax(a, 5, &lo, &hi);\n    printf("min=%d max=%d\\n", lo, hi);\n    return 0;\n}',
    stdin: '',
    expect: 'min=2 max=9'
  },
  '8-2': {
    think: '指针从头往后走，每走一步计数加 1，碰到 \\0 停。',
    starter: '#include <stdio.h>\n\nint myStrlen(char *s)\n{\n\n}\n\nint main(void)\n{\n    printf("%d\\n", myStrlen("hello"));\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint myStrlen(char *s)\n{\n    int n = 0;\n    while (*s != \'\\0\') { n++; s++; }\n    return n;\n}\n\nint main(void)\n{\n    printf("%d\\n", myStrlen("hello"));\n    return 0;\n}',
    stdin: '',
    expect: '5'
  },
  '8-3': {
    think: 'left 指向第一个，right 指向最后一个，交换后各自向中间走一步。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    int a[6] = {1, 2, 3, 4, 5, 6};\n    int *l, *r, t;\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    int a[6] = {1, 2, 3, 4, 5, 6};\n    int *l, *r, t;\n\n    l = a;\n    r = a + 5;\n    while (l < r)\n    {\n        t = *l; *l = *r; *r = t;\n        l++;\n        r--;\n    }\n    for (l = a; l < a + 6; l++) printf("%d ", *l);\n    printf("\\n");\n    return 0;\n}',
    stdin: '',
    expect: '6 5 4 3 2 1'
  },
  '9-0': {
    think: '先声明 struct 类型，再定义变量。字符数组用 strcpy 赋值，不能用 =。',
    starter: '#include <stdio.h>\n#include <string.h>\n\nstruct student\n{\n    int num;\n    char name[20];\n    char gender;\n    int age;\n    float score;\n    char addr[30];\n};\n\nint main(void)\n{\n    struct student a;\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n#include <string.h>\n\nstruct student\n{\n    int num;\n    char name[20];\n    char gender;\n    int age;\n    float score;\n    char addr[30];\n};\n\nint main(void)\n{\n    struct student a;\n\n    a.num = 10101;\n    strcpy(a.name, "Li Lin");\n    a.gender = \'M\';\n    a.age = 19;\n    a.score = 89.5f;\n    strcpy(a.addr, "Nanjing");\n    printf("%d %s %c %d %.1f %s\\n", a.num, a.name, a.gender, a.age, a.score, a.addr);\n    return 0;\n}',
    stdin: '',
    expect: '10101 Li Lin M 19 89.5 Nanjing'
  },
  '9-1': {
    think: '结构体数组就是"一排学生"。先算每个人的平均分，再找平均分最高的那个。',
    starter: '#include <stdio.h>\n\nstruct student\n{\n    char name[20];\n    float avg;\n};\n\nint main(void)\n{\n    struct student s[5] = {{\"A\", 78}, {\"B\", 92}, {\"C\", 85}, {\"D\", 66}, {\"E\", 90}};\n    int i, k = 0;\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nstruct student\n{\n    char name[20];\n    float avg;\n};\n\nint main(void)\n{\n    struct student s[5] = {{\"A\", 78}, {\"B\", 92}, {\"C\", 85}, {\"D\", 66}, {\"E\", 90}};\n    int i, k = 0;\n\n    for (i = 1; i < 5; i++)\n        if (s[i].avg > s[k].avg) k = i;\n    printf("%s %.1f\\n", s[k].name, s[k].avg);\n    return 0;\n}',
    stdin: '',
    expect: 'B 92.0'
  },
  '9-2': {
    think: '把上一题的 s[k].avg 换成 p->avg 的写法：p = &s[k] 或 p = s + k。',
    starter: '#include <stdio.h>\n\nstruct student\n{\n    char name[20];\n    float avg;\n};\n\nint main(void)\n{\n    struct student s[5] = {{\"A\", 78}, {\"B\", 92}, {\"C\", 85}, {\"D\", 66}, {\"E\", 90}};\n    struct student *p;\n    int i;\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nstruct student\n{\n    char name[20];\n    float avg;\n};\n\nint main(void)\n{\n    struct student s[5] = {{\"A\", 78}, {\"B\", 92}, {\"C\", 85}, {\"D\", 66}, {\"E\", 90}};\n    struct student *p, *best;\n    int i;\n\n    best = s;\n    for (p = s; p < s + 5; p++)\n        if (p->avg > best->avg) best = p;\n    printf("%s %.1f\\n", best->name, best->avg);\n    return 0;\n}',
    stdin: '',
    expect: 'B 92.0'
  },
  '9-3': {
    think: '结构体数组存候选人，读一个名字就找匹配的，找到就把票数加 1。',
    starter: '#include <stdio.h>\n#include <string.h>\n\nstruct person\n{\n    char name[20];\n    int count;\n};\n\nint main(void)\n{\n    struct person p[3] = {{\"Li\", 0}, {\"Zhang\", 0}, {\"Wang\", 0}};\n    char buf[20];\n    int i, k;\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n#include <string.h>\n\nstruct person\n{\n    char name[20];\n    int count;\n};\n\nint main(void)\n{\n    struct person p[3] = {{\"Li\", 0}, {\"Zhang\", 0}, {\"Wang\", 0}};\n    char buf[20];\n    int i, k;\n\n    for (k = 0; k < 5; k++)\n    {\n        scanf("%s", buf);\n        for (i = 0; i < 3; i++)\n            if (strcmp(buf, p[i].name) == 0) p[i].count++;\n    }\n    for (i = 0; i < 3; i++) printf("%s %d\\n", p[i].name, p[i].count);\n    return 0;\n}',
    stdin: 'Li Wang Li Zhang Li',
    expect: 'Li 3\nZhang 1\nWang 1'
  },
  '10-0': {
    think: 'fopen 用 "w"，循环 fprintf 写进去，最后 fclose。写完可以再读出来验证。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    FILE *fp;\n    int i;\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    FILE *fp;\n    int i;\n\n    fp = fopen("numbers.txt", "w");\n    if (fp == NULL) return 1;\n    for (i = 1; i <= 100; i++) fprintf(fp, "%d\\n", i);\n    fclose(fp);\n    printf("done\\n");\n    return 0;\n}',
    stdin: '',
    expect: 'done'
  },
  '10-1': {
    think: '先写文件（或已经存在），再用 "r" 打开，fscanf 循环读到 EOF，累加求和。',
    starter: '#include <stdio.h>\n\nint main(void)\n{\n    FILE *fp;\n    int x, sum = 0, n = 0;\n\n    return 0;\n}',
    answer: '#include <stdio.h>\n\nint main(void)\n{\n    FILE *fp;\n    int x, sum = 0, n = 0;\n    int i;\n\n    fp = fopen("numbers.txt", "w");\n    if (fp == NULL) return 1;\n    for (i = 1; i <= 100; i++) fprintf(fp, "%d\\n", i);\n    fclose(fp);\n\n    fp = fopen("numbers.txt", "r");\n    if (fp == NULL) return 1;\n    while (fscanf(fp, "%d", &x) == 1) { sum += x; n++; }\n    fclose(fp);\n    printf("sum=%d avg=%.1f\\n", sum, (float)sum / n);\n    return 0;\n}',
    stdin: '',
    expect: 'sum=5050 avg=50.5'
  }
});
