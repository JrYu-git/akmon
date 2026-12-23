/* AKMON 自编模考题。固定 ID 用于续考和错题回传，family 用于同卷去重。
   读程序题的 body/result 也供测试用 MiniC 逐题复算。 */
window.EXAM_ITEMS = (() => {
  const items = [];
  const groups = { 基础: ['数据类型与运算',3], 分支: ['分支结构',4], 循环: ['循环结构',5],
    数组: ['数组',6], 字符串: ['字符串',6], 函数: ['函数',7], 指针: ['指针',8],
    结构体: ['结构体',9], 文件: ['文件',10] };
  function add(group, key, tags, q, right, wrong, explain, variant = 0, snippet) {
    const [cat, ch] = groups[group], family = 'exam-' + key;
    const options = [...new Set(wrong.map(String))].filter(x => x !== String(right)).slice(0, 3);
    if (options.length !== 3) throw Error(key + ' 选项不足');
    const answer = (Array.from(key).reduce((a,c) => a + c.charCodeAt(0), 0) + variant) % 4;
    options.splice(answer, 0, String(right));
    items.push({ id: family + '-' + variant, family, tags: tags.split(' '), ch, cat, d: 2,
      q, options, answer, explain, snippet });
  }
  function trace(group, key, tags, body, result, value, why, traps = [], helpers = '') {
    const prompt = helpers + 'int main(void) {\n    ' + body + '\n    printf("%d", ' + result + ');\n    return 0;\n}';
    add(group, key, tags, '已包含所需头文件，以下程序输出什么？\n' + prompt, value,
      [...traps, value + 1, value - 1, value + 2, value - 2], why + ' 结果为 ' + value + '。',
      index, prompt);
  }
  let index = 0;
  for (const n of [3, 4, 5, 6, 7]) {
    index++;
    const m = 2*n + 1, sum = n*(n+1)/2, digits = 100*n + 20 + n-1;
    trace('基础','mask','位运算',`int x = ${n+8};`, 'x & 7', n, '7 的低三位都是 1，按位与只保留这三位。', [n+8,15,1]);
    trace('基础','toggle','位运算',`int x = ${m};`, 'x ^ 5', m^5, '异或 5 会翻转权值为 4 和 1 的两位。', [m|5,m&5,m+5]);
    trace('基础','shift','位运算 运算符优先级',`int x = ${n};`, 'x << 1 + 1', n*4, '加法先算，左移两位等于乘以 4。', [2*n+1,2*n,n+2]);
    trace('基础','quotient','整数除法 类型转换',`int a = ${m};`, '(int)(a / 2 * 2.0)', 2*n, '第一次除法两侧均为整数，先丢掉半个单位。', [m,n,m*2]);
    trace('基础','digits','取余 整数除法',`int a = ${digits};`, 'a / 10 % 10', 2, '先去掉个位，再对 10 取余得到十位。',[n,n-1,10*n+2]);
    trace('基础','char','ASCII 类型转换',`char c = '${n}';`, "c - '0' + 2", n+2, '数字字符连续排列，减去字符 0 得到对应整数。',[n,50+n,48+n]);
    trace('基础','assign','赋值运算符',`int a = ${n}; a *= a + 2;`, 'a', n*(n+2), '右边的整个和作为乘数，乘积再写回 a。',[n*n+2,n*2+2,n+2]);
    trace('基础','trunc','类型转换 浮点',`double x = ${n}.75;`, '(int)x * 4', 4*n, '强制转换只作用于 x，先截掉小数再乘以 4。',[4*n+3,n,n+1]);

    trace('分支','short','逻辑运算 短路求值',`int x = ${n}, y = 2; if (x > 4 && ++y) x++;`, 'x + y', n+(n>4?4:2), '只有 x 大于 4 时才会执行 ++y，此时条件成立，x 也增加 1。',[n+3,n+4,n+2]);
    trace('分支','or','短路求值 分支',`int x = ${n}, y = 0; if (x % 2 || ++y) y += 2;`, 'y', n%2?2:3, '奇数使左侧为真，跳过自增。偶数需要先把 y 加到 1，随后均执行加 2。',[0,1,2,3]);
    trace('分支','nested','悬空else 分支',`int x = ${n}, y = 0; if (x > 3) if (x % 2) y = 1; else y = 2;`, 'y', n===3?0:n%2?1:2, 'else 与内层 if 配对。外层不成立时 y 保持 0。',[0,1,2,3]);
    trace('分支','case','switch break',`int x = ${n}, s = 0; switch (x%3) { case 0: s++; case 1: s+=2; break; default: s=4; }`, 's', [3,2,4][n%3], '余数为 0 时继续执行 case 1。余数为 2 时走 default。',[1,2,3,4]);
    trace('分支','ternary','三目运算符',`int x = ${n};`, 'x % 2 ? x * 2 : x / 2', n%2?2*n:n/2, '条件取余，奇数走乘法分支，偶数走除法分支。',[n,2*n,Math.floor(n/2)]);
    trace('分支','repeat','分支 赋值与比较',`int x = ${n}; if (x < 6) x += 3; if (x > 6) x -= 2;`, 'x', n<6?(n===3?6:n+1):n===6?6:n-2, '两个 if 独立执行，第二次判断使用更新后的值。',[n,n+3,n-2]);
    trace('循环','triangle','循环 嵌套循环',`int i,j,k=0; for(i=1;i<=${n};i++) for(j=0;j<i;j++) k++;`, 'k', sum, '各轮内层分别执行 1 到 n 次，累加为 n(n+1)/2。',[n*n,sum-n,n]);
    trace('循环','skip','循环 continue',`int i,s=0; for(i=1;i<=${m};i++){ if(i%2) continue; s+=i; }`, 's', 2*sum, '跳过奇数，累加 2、4 直到最后一个偶数。',[sum,(n+1)**2,m]);
    trace('循环','stop','循环 break',`int i,s=0; for(i=1;i<=20;i++){ s+=i; if(s>=${sum-1}) break; }`, 'i', n, '找到第一个满足累计和达到阈值的下标，break 后不再自增。',[sum,sum-1]);
    trace('循环','post','循环 循环边界',`int i=${n}, s=0; while(i-- > 0) s+=i;`, 's', sum-n, '比较使用旧值，循环体使用减一后的值，最后一次加 0。',[sum,n,0]);
    trace('循环','do','循环 循环边界',`int x=${n}, k=0; do { x*=2; k++; } while(x<24);`, 'k', Math.ceil(Math.log2(24/n)), '每轮先翻倍再检查，达到或超过 24 即停止。',[1,2,3,4]);
    trace('循环','reverse','循环 取余',`int a=${digits}, r=0; while(a){ r=r*10+a%10; a/=10; }`, 'r', 100*(n-1)+20+n, '依次取出个位并追加到 r 的末尾，三位数被逆序。',[digits,2*n+1,n]);
    trace('循环','double','循环 循环边界',`int i,k=0; for(i=1;i<=${n*n};i*=2) k++;`, 'k', Math.floor(Math.log2(n*n))+1, 'i 依次为 1、2、4、8 等，等于上限也要计数。',[n,n*n]);
    trace('循环','pair','循环 嵌套循环 break',`int i,j,k=0; for(i=0;i<${n};i++) for(j=0;j<5;j++){ if(j==2) break; k++; }`, 'k', n*2, '每次内层只处理下标 0 和 1，break 不终止外层。',[2,n*3,n*5]);

    const a = [n+1,2,m,1,n-1], arr = 'int a[5]={' + a + '};', k = n%4;
    trace('数组','index','数组 下标', arr, 'a[a[1]] + a[3]', m+1, 'a[1] 是 2，用它再取第三个元素，然后加 1。',[m,3,n]);
    trace('数组','zero','数组初始化 数组',`int a[${n+2}]={1,${n}};`, `a[1]+a[${n}]`, n, '部分初始化时其余元素自动置零。',[0,1,n+1]);
    trace('数组','rolling','数组 循环',arr+' int i; for(i=1;i<5;i++) a[i]+=a[i-1];', 'a[4]', a.reduce((x,y)=>x+y), '每一步使用已更新的前缀和，末项等于原数组元素总和。',[n,n-1,m]);
    trace('数组','bubble','排序 数组',arr+' int i,t; for(i=0;i<4;i++) if(a[i]>a[i+1]){t=a[i];a[i]=a[i+1];a[i+1]=t;}', 'a[4]', m, '从左到右做一趟相邻比较，最大元素移到末尾。',[n-1,1,n+1]);
    trace('数组','find','查找 数组',arr+` int i; for(i=0;i<5;i++) if(a[i]>${n+1}) break;`, 'i', 2, '第一个元素等于阈值，不满足严格大于。第三个元素首次满足，下标为 2。',[0,1,3]);
    trace('数组','matrix','二维数组 下标',`int a[2][3]={{1,${n},3},{${m},5,6}};`, 'a[1][0]-a[0][1]', m-n, '第一下标选行，第二下标选列，均从 0 开始。',[n-m,4,m]);
    trace('数组','cross','二维数组 循环',`int a[2][2]={{1,${n}},{${m},4}},i,s=0; for(i=0;i<2;i++) s+=a[i][1-i];`, 's', m+n, '两个下标之和固定为 1，取的是副对角线。',[5,n+4,m+1]);
    trace('数组','rotate','数组 循环',arr+' int x=a[0],i; for(i=0;i<4;i++) a[i]=a[i+1]; a[4]=x;', 'a[0]+a[4]', n+3, '循环左移一格，原第二个元素成为首项，原首项补到末尾。',[2*n,n+1,n-1]);

    trace('指针','offset','指针算术 指针与数组',arr+` int *p=a+${k};`, '*(p+1)', a[k+1], 'p 先指向下标 '+k+'，向后移一个元素再解引用。',a);
    trace('指针','deref','指针 指针算术',arr+' int *p=a; (*p)++;', 'a[0]', n+2, '括号使自增作用于首元素，指针不动。',[n+1,2,1]);
    trace('指针','through','指针 参数传递',`int a=${n}, *p=&a, *q=p; *q+=3;`, 'a', n+3, '两个指针都指向 a，修改 *q 也会改变 a。',[n,3,2*n]);
    trace('指针','back','指针算术 数组',arr+' int *p=a+4;', `p[-${k+1}]`, a[3-k], '负下标等价于从当前元素向前偏移，本题仍在数组范围内。',a);
    trace('指针','stride','指针算术 指针与数组',arr+' int *p=a, s=0; for(;p<a+5;p++) if(*p%2==0) s+=*p;', 's', a.filter(x=>x%2===0).reduce((x,y)=>x+y), 'p 逐项前进到尾后位置，只有偶数参与求和。',[n,m,2]);
    trace('指针','swap','指针 参数传递',`int x=${n}, y=2; f(&x,&y);`, '10*x+y', 20+n, '通过两个地址交换实参，x 变成 2。',[10*n+2,22,11*n],'void f(int *a,int *b){ int t=*a; *a=*b; *b=t; }\n');
    trace('指针','ptrcopy','指针 参数传递',arr+' f(a);','a[0]+a[1]', n+7, '指针副本向后移动一位，改写的是原数组第二个元素。',[n+3,6,n+1],'void f(int *p){ p++; *p=6; }\n');
    trace('函数','pass','参数传递 函数',`int x=${n}; int y=f(x);`, 'x+y', 2*n+3, '形参是副本，调用者的 x 保持原值。',[2*n+6,n,n+3],'int f(int x){ x+=3; return x; }\n');
    trace('函数','scope','作用域 函数',`int x=${n}; { int x=2; x++; } x+=f();`, 'x', n+1, '内层 x 离开块后失效。f 读取文件作用域中的 x。',[3,n*2,n+3],'int x=1;\nint f(void){ return x; }\n');
    trace('函数','static','静态变量 函数',`int i,y=0; for(i=0;i<${n};i++) y=f();`, 'y', m, '静态局部变量只初始化一次，每次调用再加 2。',[3,2*n,n+2],'int f(void){ static int x=1; x+=2; return x; }\n');
    trace('函数','recsum','递归 返回值','',`f(${n})`,sum,'递归降到 0 后逐层加回当前参数。',[n,sum-n,n*n],'int f(int n){ if(!n) return 0; return n+f(n-1); }\n');
    trace('函数','recstep','递归 分支','',`f(${m})`,n+1,'参数每次减少 2，正奇数序列的每一层贡献 1。',[n,m,1],'int f(int n){ if(n<=0) return 0; return 1+f(n-2); }\n');
    trace('函数','recdigit','递归 取余','',`f(${digits})`,2*n+1,'依次递归处理去掉个位后的整数，并累加各位数字。',[digits,n+2,3],'int f(int n){ if(n<10) return n; return n%10+f(n/10); }\n');
    trace('函数','nestedcall','函数 返回值','',`f(f(${n}))`,4*n-3,'先求内层的两倍减一，再对结果做同样的运算。',[2*n-1,4*n-2,n],'int f(int a){ return 2*a-1; }\n');
    trace('函数','arrayparam','数组传参 函数',arr+' f(a,3);','a[2]+a[3]',m+4,'函数只改前三项，下标 3 的元素没有变化。',[m+1,m+7,4],'void f(int a[],int n){ int i; for(i=0;i<n;i++) a[i]+=n; }\n');

    const word = 'abcdefg'.slice(0,n), str = `char s[]="${word}";`;
    trace('字符串','null','字符串 结束符',str+` int i=0; s[${n-2}]=0; while(s[i]) i++;`,'i',n-2,'遇到第一个空字符就停止，数组容量没有改变。',[n,n+1,0]);
    trace('字符串','suffix','字符串 指针算术',str+' char *p=s+2; int k=0; while(*p){p++;k++;}','k',n-2,'从第三个字符起计数，不包括末尾的空字符。',[n,n+1,2]);
    trace('字符串','countchar','字符串 循环',`char s[]="${'ab'.repeat(n)}a"; int i,k=0; for(i=0;s[i];i++) if(s[i]=='a') k++;`,'k',n+1,'每对 ab 中有一个 a，最后还多一个。',[n,m,2*n]);
    trace('字符串','digitstr','字符串 ASCII',`char s[]="${digits}";`,"(s[0]-'0')*10+s[2]-'0'",11*n-1,'取百位和个位对应的数字拼成两位数。',[digits,10*n+2,20+n-1]);
    trace('字符串','copy','字符串 结束符',str+' char t[10]; int i=0; while((t[i]=s[i])!=0) i++;','i',n,'结束符也复制到目标数组，但复制它时条件为假，i 不再增加。',[n+1,10,0]);
    trace('结构体','member','结构体 结构体指针',`struct P x={${n},2}, *p=&x; p->b+=x.a;`,'x.b',n+2,'p 指向 x，通过箭头访问的是同一个 b 成员。',[2,n,2*n],'struct P {int a,b;};\n');
    trace('结构体','record','结构体 参数传递',`struct P a={${n},1}, b; b=a; b.x+=2;`,'a.x+b.x',2*n+2,'结构体赋值复制两个整数，修改副本不影响原件。',[2*n,2*n+4,n+2],'struct P {int x,y;};\n');
    trace('结构体','records','结构体 数组',`struct P a[2]={{1,${n}},{${m},3}};`,'a[0].y+a[1].x',n+m,'先根据下标选择记录，再根据成员名取值。',[4,n+3,m+1],'struct P {int x,y;};\n');
  }

  // 概念题按稳定的关键字标记，第一项是正确答案，入库时重新排列。
  function concept(group, key, tags, q, choices, why) {
    add(group, key, tags, q, choices[0], choices.slice(1), why);
  }
  concept('基础','bitclear','位运算','要把 unsigned int x 的最低位清零，其余位保持原值，应该执行哪句？',
    ['x &= ~1u;', 'x ^= 1u;', 'x |= 1u;', 'x >>= 1;'], '与掩码相与时，掩码为 0 的位被清零，其余位保留。');
  concept('基础','fmt','scanf 格式符','已定义 char s[8]。用 scanf 读取一个不含空格的单词，最多保存 7 个字符并留出结束符，应写哪句？',
    ['scanf("%7s",s);','scanf("%8s",s);','scanf("%7c",s);','scanf("%s",&s);'], '%s 会额外追加空字符，宽度需比缓冲区少一。%c 不会自动补结束符。');
  concept('基础','macro','预处理 运算符优先级','已定义 #define SQR(x) x*x，表达式 SQR(2+3) 的值是？',
    ['11','25','10','13'],'替换后为 2+3*2+3，先乘后加。宏体中的参数应分别加括号。');
  concept('基础','sizeeffect','sizeof 数据类型','int i=3; 执行 (void)sizeof(i++); 后，i 是多少？',
    ['3','4','2','取决于 int 的大小'],'这里操作数类型是 int，sizeof 不求值，后缀自增不会执行。');
  concept('指针','alloc','动态内存 指针','已包含 stdlib.h。int *p 要为 20 个 int 申请空间，哪种写法可随元素类型自动调整字节数？',
    ['p=malloc(20*sizeof *p);','p=malloc(20);','p=malloc(sizeof p);','p=malloc(20*sizeof p);'],'sizeof *p 是元素大小，sizeof p 是指针本身大小。使用前还要检查分配结果。');
  concept('指针','realloc','动态内存 指针','p 指向一块有效的动态内存。若 tmp=realloc(p,128) 返回 NULL，旧内存怎样处理？',
    ['仍由 p 持有，之后需要释放','已自动释放','只能通过 tmp 访问','会自动清零'],'请求的大小大于零且调整失败，原内存仍然有效。使用临时指针可保留原地址。');
  concept('指针','free','动态内存 指针','int *p=malloc(4*sizeof *p); 成功后，在尚未释放的前提下，哪句可正确释放这块内存？',
    ['free(p);','free(p+1);','free(&p);','p=NULL;'],'free 需要分配函数返回的起始地址。只把变量置空可能丢失原地址。');
  concept('指针','calloc','动态内存 数组','int *a=calloc(5,sizeof *a); 成功后，首次读取 a[3] 得到什么？',
    ['0','3','5','未初始化的值'],'calloc 将分配的字节全置零，对于 int 表示数值 0。');
  concept('指针','alias','动态内存 指针','p 指向已分配内存，执行 int *q=p; free(p); p=NULL; 后，若要再次使用 q 存放整数，应先做什么？',
    ['让 q 指向新的有效对象','直接写 *q=0','再执行 free(q)','直接读取 *q 判断空间是否可用'],'释放使原对象的生命周期结束，所有旧别名都不能再用来访问该对象。');
  concept('指针','past','指针算术 越界','int a[5]; int *end=a+5; 以下哪项符合 C 语言规则？',
    ['可用 end-a 求元素个数','可读 *end','可写 end[0]','可计算 end+1 指向下一个数组'],'尾后指针可参与同一数组内的比较和相减，不能解引用或继续向后移动。');
  concept('函数','lifetime','静态变量 作用域','函数内 static int count; 未显式初始化。关于 count 哪项正确？',
    ['初值为 0，跨调用保留数值','每次进入函数清零','可在任意文件直接访问','函数返回后生命周期结束'],'静态存储期贯穿程序运行过程，名字仍受块作用域限制。');
  concept('函数','stack','返回值 作用域','函数需要返回一个供调用者继续使用的 int 指针。以下哪个地址在返回后仍可用？',
    ['函数内静态 int 对象的地址','普通局部 int 对象的地址','按值传入的 int 形参的地址','普通局部 int 数组首元素的地址'],'普通自动对象的生命周期随函数退出结束，静态对象继续存在。');
  concept('函数','basecase','递归 分支','求 n!，约定 n 为非负整数且结果可表示。递归调用 n*f(n-1) 前应设置哪个终止条件？',
    ['if(n==0) return 1;','if(n==0) return 0;','if(n>0) return 1;','if(n<0) return 0;'],'0! 等于 1，返回 0 会让整条乘法链归零。');
  concept('函数','extern','作用域 函数声明','文件 a.c 定义 int total=3;，b.c 需要引用同一个外部变量，应该在 b.c 文件作用域写哪句声明？',
    ['extern int total;','static int total;','int total=0;','typedef int total;'],'extern 声明引用其他位置的定义，static 会建立仅在当前文件可见的对象。');
  concept('数组','binary','查找 数组','用常规二分查找在整型数组中查找目标值，排除一半候选区间的依据是什么？',
    ['数组已按比较规则排好序','数组长度是偶数','元素互不重复','所有元素都是正数'],'有序性保证目标与中间元素的比较结果能排除一侧区间。');
  concept('数组','rows','二维数组 数组传参','int a[3][4]; 调用 f(a) 时，以下哪个形参声明与实参类型匹配？',
    ['int (*p)[4]','int **p','int *p[4]','int (*p)[3]'],'二维数组作为实参转换为指向首行的指针，每行含 4 个 int。');
  concept('字符串','terminator','字符串 strlen','char s[]="ab\\0cd"; 则 sizeof s 和 strlen(s) 分别是多少？',
    ['6 和 2','5 和 4','6 和 5','5 和 2'],'数组包含中间的空字符和字面量末尾自动补的空字符，strlen 到第一个空字符停止。');
  concept('字符串','compare','字符串 strcmp','比较 strcmp("cat","car")，按 ASCII 编码，C 标准保证哪项成立？',
    ['结果大于 0','结果必为 2','结果小于 0','结果等于 0'],'首个不同字符 t 大于 r，标准仅保证返回值的符号。');
  concept('文件','append','文件','已有文本日志需要保留原内容并在末尾追加记录，仅需写入。应选择哪种 fopen 模式？',
    ['"a"','"w"','"r"','"w+"'],'a 在文件末尾追加，w 和 w+ 会截断原文件，r 只读。');
  concept('文件','read','文件 scanf','从 fp 连续读取完整的两个整数 x、y，每次仅处理完整记录，正确的循环条件是哪一个？',
    ['fscanf(fp,"%d%d",&x,&y)==2','!feof(fp)','fscanf(fp,"%d%d",&x,&y)!=0','fscanf(fp,"%d%d",&x,&y)==1'],'返回值为本次成功赋值的项数，只有 2 才说明两个字段均已读到。');
  concept('文件','eof','文件 数据类型','用 fgetc(fp) 逐字节读取并判断 EOF，应使用哪种类型接收返回值？',
    ['int','char','unsigned char','float *'],'fgetc 返回转换为 int 的字节值或 EOF，用 char 可能丢失区分信息。');
  concept('文件','seek','文件','对已成功打开的普通二进制文件，从文件开头偏移 12 个字节定位，应使用哪句？',
    ['fseek(fp,12,SEEK_SET);','fseek(fp,12,SEEK_CUR);','fseek(fp,12,SEEK_END);','rewind(fp);'],'SEEK_SET 以开头为基准，SEEK_CUR 和 SEEK_END 分别以当前位置和末尾为基准。');
  concept('文件','block','文件 数组','int a[8]; 执行 fread(a,sizeof a[0],8,fp) 返回 3，说明什么？',
    ['完整读入 3 个元素','只读入 3 个字节','剩下 3 个元素待读','文件正好有 8 个元素'],'fread 返回成功读取的完整元素数。短读时可继续检查 feof 和 ferror。');
  concept('结构体','ptrmember','结构体指针 指针','p 为指向含有 score 成员的结构体对象的有效指针。p->score 等价于哪项？',
    ['(*p).score','*p.score','p.score','&p.score'],'先解引用获得结构体，再用点访问成员。点的优先级高于一元星号。');
  return items;
})();
