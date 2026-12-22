const titles = ['选择题', '程序填空', '程序修改', '程序设计'], names = ['blank1', 'modi1', 'prog1'];
const fixedPaper = [
    ['下列标识符中，符合 C 语言命名规则的是', '2sum|int|sum_2|sum-2', 2, '标识符可以由字母、数字和下划线组成，首字符不能是数字，也不能使用关键字。'],
    ['设 int a=7,b=2; 则表达式 a/b 的值是', '3|3.5|4|2', 0, '两个 int 相除，商的小数部分被舍去。'],
    ['在 C 语言中，八进制常量 017 对应的十进制数为', '17|16|14|15', 3, '前导 0 表示八进制，1×8+7=15。'],
    ['执行 int a=3; double x=a/2+0.5; 后，x 的值为', '2.0|1.5|1.0|2.5', 1, '先做整数除法得到 1，再加 0.5。'],
    ['要用 scanf 读入 double 型变量 x，下列语句正确的是', 'scanf("%f",&x);|scanf("%lf",x);|scanf("%lf",&x);|scanf("%d",&x);', 2, 'scanf 的 %lf 需要 double * 类型的实参。'],
    ['执行 printf("%.2f",3.146); 输出的内容是', '3.14|3.15|3.146|03.15', 1, '%.2f 保留两位小数，第三位是 6，向上舍入。'],
    ["在 ASCII 编码下，表达式 '8'-'3' 的值是", "5|'5'|53|11", 0, '数字字符编码连续，相减得到整数 5。'],
    ["在 ASCII 编码下，把小写字母 c 转换为大写字母的表达式是", "c+32|c+'a'|c-'A'+'a'|c-'a'+'A'", 3, '先计算它与 a 的偏移量，再加到 A 上。'],
    ['执行 int x=0,y=5; if(x && ++y) y=8; 后 y 的值是', '8|5|6|0', 1, '逻辑与发生短路，++y 不执行。'],
    ['下列代码输出什么？\nint x=4; if(x>0) if(x<3) printf("A"); else printf("B");', 'A|AB|B|无输出', 2, 'else 与最近的未配对 if 结合。'],
    ['执行下列语句后 s 为多少？\nint i,s=0; for(i=1;i<=5;i+=2) s+=i;', '6|15|8|9', 3, '参与求和的 i 为 1、3、5。'],
    ['下列循环结束时，i 的值是多少？\nint i=0; while(i++<3) { }', '4|3|2|0', 0, '最后一次比较 3<3 为假，但后缀自增仍然执行。'],
    ['do ... while 循环体最少执行几次？', '0|1|2|无法确定', 1, '先执行循环体，再判断条件。'],
    ['下列代码执行后 s 的值是\nint i,s=0; for(i=0;i<6;i++){ if(i%2==0) continue; s+=i; }', '6|15|3|9', 3, 'continue 跳过偶数，累加 1、3、5。'],
    ['执行后 a 的值是\nint a=1; switch(2){ case 1:a++; case 2:a+=2; default:a*=3; }', '3|6|9|12', 2, 'case 2 后没有 break，继续执行 default。'],
    ['若 int a=2,b=5; 则表达式 a>b?a:b-1 的值是', '4|5|2|1', 0, '条件为假，取 b-1。'],
    ['定义 int a[6]={1,2}; 则 a[5] 的初值为', '随机值|2|0|1', 2, '数组部分初始化，其余元素补零。'],
    ['设 int a[3][4]; 则数组中的元素个数是', '7|12|3|4', 1, '3 行，每行 4 个元素。'],
    ['下面哪个表达式表示数组 a 的第 3 个元素？', 'a[3]|*a+2|*(a+3)|*(a+2)', 3, '下标从 0 开始，a[2] 等价于 *(a+2)。'],
    ['若 int a[]={3,6,9},*p=a; 则 *p++ 的表达式值为', '3|4|6|9', 0, '相当于 *(p++)，取原指针指向的元素。'],
    ['若 int x=4,*p=&x; 执行 (*p)++; 后 x 等于', '4|5|6|地址值', 1, '括号使自增作用于指针所指的对象。'],
    ['已知 int a[8]; 则 &a[6]-&a[2] 的值是', '16|8|4|与 int 大小有关', 2, '同一数组中两个元素的指针差以元素为单位。'],
    ['下列定义中，p 是指向包含 4 个 int 元素的数组的指针的是', 'int *p[4];|int p[4];|int **p;|int (*p)[4];', 3, '括号使 *p 先结合，p 指向一个数组。'],
    ['当 int a[2][3] 作为实参传入函数时，匹配的形参声明是', 'int b[][3]|int **b|int b[][2]|int *b', 0, '二维数组名在此转换为指向一行的指针。'],
    ['以下函数调用后，主调函数的 x 值为多少？\nvoid f(int a){ a=9; }\n/* 调用 */ int x=2; f(x);', '9|0|2|不确定', 2, '传入的是 x 的值，改变形参不影响 x。'],
    ['要使函数内能通过形参 p 修改 int x 的值，应如何定义和调用？', 'void f(int p); f(x);|void f(int *p); f(&x);|void f(int *p); f(x);|void f(int p); f(&x);', 1, '传入 x 的地址，再使用 *p 操作它。'],
    ['下面函数的返回值 f(3,5) 是\nint f(int x,int y){ return x<y?x:y; }', '3|5|8|1', 0, '条件为真，返回较小的参数 x。'],
    ['若在定义 int a[10]; 的同一作用域内求 sizeof(a)/sizeof(a[0])，结果是', '4|40|取决于平台|10', 3, '整个数组所占字节数除以单个元素大小即元素个数。'],
    ['执行下面代码后，a[1] 是多少？\nint a[]={1,2,3}; int *p=a+1; *p+=*(p+1);', '2|5|4|3', 1, 'p 指向 a[1]，加上 a[2] 后为 5。'],
    ['若 int a[2][3]={{1,2,3},{4,5,6}}; 则 *(*(a+1)+1) 的值是', '2|4|5|6', 2, '表达式等价于 a[1][1]。'],
    ['对 n 个互异元素作升序冒泡排序，从左向右比较相邻元素并交换逆序对。第一趟结束后，确定就位的是', '最小元素|中间元素|首元素|最大元素', 3, '每次将较大者移到右边，最大元素抵达末尾。'],
    ['对升序数组使用二分查找，若目标值小于 a[mid]，闭区间 [low,high] 应如何更新？', 'high=mid-1|low=mid+1|high=mid+1|low=mid-1', 0, '排除中点和右半部分。'],
    ['定义 int a[4]={5,2,2,7},i,k=0; 执行下列循环后 k 的值是\nfor(i=1;i<4;i++) if(a[i]<a[k]) k=i;', '0|1|2|3', 1, '严格小于时才更新，保留首次最小值的位置。'],
    ['下面哪个函数原型表示 f 接收两个 int 参数并返回 double？', 'int f(double,double);|double f(int *);|double f(int,int);|void f(int,int);', 2, '函数名前是返回类型，括号中列出形参类型。'],
    ['已定义 char s[]="abc"; 则 sizeof(s) 和 strlen(s) 的值分别是', '4 和 3|3 和 4|3 和 3|4 和 4', 0, 'sizeof 包含末尾的空字符，strlen 不计入它。'],
    ['下列递归函数 f(4) 的值是多少？\nint f(int n){ if(n<=1) return 1; return n*f(n-1); }', '10|12|16|24', 3, '4×3×2×1=24。'],
    ['顺序调用该函数 3 次，第 3 次的返回值是多少？\nint f(void){ static int x=0; return ++x; }', '1|2|3|0', 2, '局部静态变量只初始化一次，并在调用间保留值。'],
    ['已定义 struct Node { int v; };，为 10 个这种结构体动态分配空间的正确写法是', 'malloc(10)|malloc(10*sizeof(struct Node))|malloc(struct Node)|malloc(sizeof(int *))', 1, '分配数量乘以每个结构体的大小。使用结束后应 free。'],
    ['用 fopen 打开已有文本文件，希望保留原内容并仅在末尾追加写，应选哪个模式？', '"w"|"r"|"w+"|"a"', 3, 'a 以追加方式写入，w 和 w+ 会截断已有内容。'],
    ['表达式 (13 & 7) 的值为', '5|7|13|15', 0, '二进制 1101 与 0111 按位与得 0101。']
];
const fixedTags = [
    ['标识符','数据类型'], ['整数除法'], ['数据类型'], ['整数除法','类型转换'], ['scanf','格式符'],
    ['printf','格式符'], ['ASCII'], ['ASCII','数据类型'], ['短路求值','逻辑运算'], ['悬空else','分支'],
    ['循环','循环边界'], ['循环','循环边界'], ['循环'], ['循环','continue'], ['switch','break'],
    ['三目运算符'], ['数组','数组初始化'], ['二维数组','数组'], ['数组','指针与数组'], ['指针','指针算术'],
    ['指针','指针算术'], ['指针算术','指针'], ['指针'], ['数组传参','二维数组'], ['函数','参数传递'],
    ['指针','参数传递'], ['函数','返回值'], ['数组','sizeof'], ['指针','指针算术'], ['二维数组','指针与数组'],
    ['数组','排序'], ['数组','查找'], ['数组','循环'], ['函数','函数声明'], ['字符串','sizeof','结束符'],
    ['函数','递归'], ['静态变量'], ['动态内存','结构体'], ['文件'], ['位运算']
];
const bank = fixedPaper.map(([question, options, answer, why], i) => [question, options.split('|'), answer, why, null, fixedTags[i] || []]);

const baseDesc = [
    '补全 blank1.c 的 fun 函数，求区间 [2, n] 内素数的个数。已单独统计 2，从 3 开始逐个试除。<br>例如，输入 10，返回 4。<br>只替换 3 个带编号的下划线，保留 found 注释、行数和程序结构。',
    '修改 modi1.c 的 fun 函数。数列从 3 开始，每次加 5。依次求前 n 项的部分和，将除以 4 余 2 的部分和按顺序写入数组 a，返回写入个数。要求 5 ≤ n ≤ 49。<br>例如 n = 20 时，应写入 42、126、366、570、1010，返回 5。<br>仅修改 3 处 found 注释紧接的下一行，不得增删行或修改 main。',
    '在 prog1.c 中编写 fun 函数，返回交错调和级数前 2n 项之和。<div class="formula">S<sub>n</sub> = 1 − ½ + ⅓ − ¼ + … + 1/(2n−1) − 1/(2n)</div>输入范围 2 ≤ n ≤ 100。例如 n = 8 时输出 s=0.662872。<br>只编辑 fun 的花括号内部，保留 main 和 NONO。保存后运行，让程序读取 in.dat 并写出 out.dat。'
];
const head = '#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n#include <math.h>\n';
const inputs = [2, 3, 5, 8, 10, 18, 33, 50, 73, 100];
const baseInitial = [
    head + String.raw `int fun(int n)
{
    int i, j, count=1;
    for (i=3; i<=n; i++) {
        /**********found**********/
        for (___1___; j<i; j++)
            /**********found**********/
            if (___2___ % j == 0)
                break;
        /**********found**********/
        if (___3___ >= i)
            count++;
    }
    return count;
}
int main(void)
{
    int n;
    printf("Input n: ");
    if (scanf("%d", &n)!=1) return 1;
    printf("count=%d\n",fun(n));
    return 0;
}`,
    head + String.raw `int fun(int n, int a[])
{
    int i, s=0, k=0, x=3;
    for (i=0; i<n; i++) {
        /**********found**********/
        s = x;
        /**********found**********/
        if (s / 4 == 2)
            a[k++] = s;
        /**********found**********/
        x += 4;
    }
    return k;
}
int main(void)
{
    int n, i, k, a[50];
    printf("Input n: ");
    if (scanf("%d", &n)!=1 || n<5 || n>49) return 1;
    k=fun(n,a);
    for (i=0;i<k;i++) printf("%d ",a[i]);
    printf("\ncount=%d\n",k);
    return 0;
}`,
    head + String.raw `double fun(int n)
{
    
}
void NONO(void);
int main(void)
{
    int n;
    double s;
    printf("Input n: ");
    if (scanf("%d",&n)!=1 || n<2 || n>100) return 1;
    s=fun(n);
    printf("\ns=%f\n",s);
    NONO();
    return 0;
}
void NONO(void)
{
    /* Read test cases and write the result file. */
    int n;
    FILE *rf=fopen("in.dat","r"), *wf;
    if (!rf) return;
    wf=fopen("out.dat","w");
    if (!wf) { fclose(rf); return; }
    while (fscanf(rf,"%d",&n)==1)
        fprintf(wf,"%.6f\n",fun(n));
    fclose(rf);
    fclose(wf);
}`
];
const baseSolution = [baseInitial[0].replace('___1___', 'j=2').replace('___2___', 'i').replace('___3___', 'j'),
    baseInitial[1].replace('s = x;', 's += x;').replace('s / 4', 's % 4').replace('x += 4', 'x += 5'),
    baseInitial[2].replace('\n    \n', '\n    int i;\n    double s=0.0;\n    for (i=1; i<=n; i++)\n        s += 1.0/(2*i-1) - 1.0/(2*i);\n    return s;\n')];

/* 当前这张卷子的三张表。错题卷会用 variant* 替换，换汤不换药。 */
let desc = baseDesc;
let initial = baseInitial;
let solution = baseSolution;

const variantDesc = [
    '补全 blank1.c 的 fun 函数，求区间 [3, n] 内素数的个数（不统计 2）。<br>例如，输入 10，返回 3。<br>只替换 3 个带编号的下划线，保留 found 注释、行数和程序结构。',
    '修改 modi1.c 的 fun 函数。数列从 3 开始，每次加 5。依次求前 n 项的部分和，将除以 5 余 3 的部分和按顺序写入数组 a，返回写入个数。要求 5 ≤ n ≤ 49。<br>例如 n = 20 时，应写入 3、93、308、648，返回 4。<br>仅修改 3 处 found 注释紧接的下一行，不得增删行或修改 main。',
    '在 prog1.c 中编写 fun 函数，返回交错调和级数前 4n 项之和。<div class="formula">S<sub>n</sub> = 1 − ½ + ⅓ − ¼ + … + 1/(4n−1) − 1/(4n)</div>输入范围 2 ≤ n ≤ 100。例如 n = 8 时输出 s=0.677766。<br>只编辑 fun 的花括号内部，保留 main 和 NONO。保存后运行，让程序读取 in.dat 并写出 out.dat。'
];
const variantInitial = [
    baseInitial[0].replace('int i, j, count=1;', 'int i, j, count=0;'),
    baseInitial[1].replace('if (s / 4 == 2)', 'if (s / 5 == 3)'),
    baseInitial[2]
];
const variantSolution = [
    baseSolution[0].replace('int i, j, count=1;', 'int i, j, count=0;'),
    variantInitial[1].replace('s = x;', 's += x;').replace('s / 5', 's % 5').replace('x += 4', 'x += 5'),
    baseSolution[2].replace('for (i=1; i<=n; i++)', 'for (i=1; i<=2*n; i++)')
];

function useVariant(on) {
    desc = on ? variantDesc : baseDesc;
    initial = on ? variantInitial : baseInitial;
    solution = on ? variantSolution : baseSolution;
}

function checkTemplate(t, src) {
    const orig = initial[t], lines = orig.split('\n'), a = src.split('\n');
    if (t === 2) {
        const [p, q] = orig.split('\n    \n');
        if (!src.startsWith(p) || !src.endsWith(q))
            throw Error('只可修改 fun 的花括号内部，请还原其他部分。');
    }
    else {
        if (a.length !== lines.length)
            throw Error('本题不得增加或删除行。');
        lines.forEach((s, i) => {
            if (s === a[i])
                return;
            if (t === 1 && lines[i - 1]?.includes('found') && a[i].trim())
                return;
            if (!t && s.includes('___')) {
                const [p, q] = s.split(/___\d___/);
                if (a[i].startsWith(p) && a[i].endsWith(q))
                    return;
            }
            throw Error('第 ' + (i + 1) + ' 行不在允许修改的范围内，请保留空格、注释与原有结构。');
        });
    }
}
