/* 测解释器的"教学正确性"：能跑的对，跑错的要报出有用的错。
   node test/features.js */
const MiniC = require('../interp.js');

let pass = 0, fail = 0;

function ok(name, src, expectOut, input) {
  const r = MiniC.run(src, { input: input || '' });
  const got = r.ok ? r.out : '(错误) ' + (r.error ? r.error.cError : '');
  if (!r.ok) {
    fail++;
    console.log('FAIL  ' + name + '\n      报错了: 第' + r.error.line + '行 ' + r.error.cError);
    return;
  }
  if (norm(got) !== norm(expectOut)) {
    fail++;
    console.log('FAIL  ' + name + '\n      期望: ' + JSON.stringify(norm(expectOut)) + '\n      实际: ' + JSON.stringify(norm(got)));
    return;
  }
  pass++;
  console.log('ok    ' + name);
}

function err(name, src, mustInclude, input) {
  const r = MiniC.run(src, { input: input || '' });
  if (r.ok) {
    fail++;
    console.log('FAIL  ' + name + '  应该报错，但它跑通了');
    return;
  }
  const msg = r.error.cError;
  if (msg.indexOf(mustInclude) < 0) {
    fail++;
    console.log('FAIL  ' + name + '\n      报错里没有 "' + mustInclude + '"\n      实际: ' + msg);
    return;
  }
  pass++;
  console.log('ok    ' + name + '  →  ' + msg.replace(/\n.*/s, ''));
}

function norm(s) { return String(s).replace(/\r/g, '').replace(/\s+$/, ''); }

const H = '#include <stdio.h>\n';

/* ---- 正常功能 ---- */
ok('指针 swap', H + `
void swap(int *a,int *b){int t=*a;*a=*b;*b=t;}
int main(void){int x=3,y=5;swap(&x,&y);printf("%d %d\\n",x,y);return 0;}`, '5 3');

ok('递归阶乘', H + `
int f(int n){if(n<=1)return 1;return n*f(n-1);}
int main(void){printf("%d\\n",f(5));return 0;}`, '120');

ok('switch 贯穿', H + `
int main(void){int n=1;switch(n){case 1:printf("a");case 2:printf("b");break;default:printf("c");}printf("\\n");return 0;}`, 'ab');

ok('字符串函数', H + `
#include <string.h>
int main(void){char a[20];char b[20]="world";strcpy(a,"hello");strcat(a," ");strcat(a,b);
printf("%s %d %d\\n",a,(int)strlen(a),strcmp("a","b")<0?1:0);return 0;}`, 'hello world 11 1');

ok('二维数组', H + `
int main(void){int m[2][3]={{1,2,3},{4,5,6}};int i,j,s=0;for(i=0;i<2;i++)for(j=0;j<3;j++)s+=m[i][j];printf("%d %d\\n",s,m[1][2]);return 0;}`, '21 6');

ok('指针遍历数组', H + `
int main(void){int a[5]={1,2,3,4,5};int *p;int s=0;for(p=a;p<a+5;p++)s+=*p;printf("%d %d\\n",s,(int)(&a[4]-&a[0]));return 0;}`, '15 4');

ok('scanf 整数与浮点', H + `
int main(void){int n;double d;scanf("%d %lf",&n,&d);printf("%d %.2f\\n",n,d);return 0;}`, '18 1.75', '18 1.75\n');

ok('scanf 读字符串', H + `
int main(void){char s[32];scanf("%s",s);printf("[%s]\\n",s);return 0;}`, '[abc]', 'abc\n');

ok('do-while 至少一次', H + `
int main(void){int n=100,c=0;do{c++;n++;}while(n<0);printf("%d\\n",c);return 0;}`, '1');

ok('短路求值', H + `
int main(void){int i=0;if(0&&i++)printf("x");if(1||i++)printf("y");printf(" %d\\n",i);return 0;}`, 'y 0');

ok('%% 与宽度', H + `
int main(void){printf("%5d|%-5d|%05d|%d%%\\n",42,42,42,100);return 0;}`, '   42|42   |00042|100%');

ok('位运算', H + `
int main(void){printf("%d %d %d %d\\n",5&3,5|3,5^3,1<<4);return 0;}`, '1 7 6 16');

ok('三目与强制转换', H + `
int main(void){int a=7,b=2;printf("%s %.2f\\n",a>b?"big":"small",(double)a/b);return 0;}`, 'big 3.50');

ok('宏定义', `#define PI 3.14159
` + H + `
int main(void){printf("%.2f\\n",PI*2);return 0;}`, '6.28');

ok('全局变量', H + `
int g=10;
void f(void){g=g+5;}
int main(void){f();printf("%d\\n",g);return 0;}`, '15');

/* ---- 报错质量 ---- */
err('除数为 0', H + `int main(void){int a=1,b=0;printf("%d",a/b);return 0;}`, '除以 0');
err('scanf 漏 &', H + `int main(void){int n;scanf("%d",n);return 0;}`, '必须是地址');
err('数组越界写', H + `int main(void){int a[3];int i=5;a[i]=1;return 0;}`, '数组越界写');
err('未声明变量', H + `int main(void){x=1;return 0;}`, '没有声明过');
err('没有 main 报 LNK2019', H + `int f(void){return 1;}`, '_main');
err('空指针解引用', H + `int main(void){int *p=NULL;*p=1;return 0;}`, '空指针');
err('死循环', H + `int main(void){int i=0;while(i<10){i=i+0;}return 0;}`, '死循环');
/* ---- 结构体（第 9 章） ---- */
ok('结构体：声明、成员读写、字符串成员', H + `
struct student { int num; char name[20]; float score; };
int main(void){
  struct student s;
  s.num = 101; s.score = 89.5; strcpy(s.name, "Li Lin");
  printf("%d %s %.1f\\n", s.num, s.name, s.score);
  return 0; }`, '101 Li Lin 89.5');

ok('结构体：初始化列表', H + `
struct P { int a; char c; };
int main(void){ struct P p = {7, 'x'}; printf("%d %c\\n", p.a, p.c); return 0; }`, '7 x');

ok('结构体数组：下标 + 成员', H + `
struct P { char name[10]; int cnt; };
int main(void){
  struct P a[3] = {{"Li",1},{"Zhang",2},{"Sun",3}};
  int i;
  for(i=0;i<3;i++) printf("%s:%d ", a[i].name, a[i].cnt);
  printf("\\n"); return 0; }`, 'Li:1 Zhang:2 Sun:3');

ok('结构体指针：-> 与 (*p).', H + `
struct S { int a; int b; };
int main(void){
  struct S s, *p; p = &s;
  p->a = 3; (*p).b = 4;
  printf("%d %d %d\\n", s.a, s.b, p->a);
  return 0; }`, '3 4 3');

ok('链表：malloc 结点 + 遍历', H + `
#include <stdlib.h>
#define LEN sizeof(struct Node)
struct Node { int num; struct Node *next; };
int main(void){
  struct Node *head, *p1, *p2;
  p1 = (struct Node *)malloc(LEN); p1->num = 1; p1->next = NULL;
  head = p1; p2 = p1;
  p1 = (struct Node *)malloc(LEN); p1->num = 2; p1->next = NULL;
  p2->next = p1;
  p1 = head;
  while (p1 != NULL) { printf("%d ", p1->num); p1 = p1->next; }
  printf("\\n"); return 0; }`, '1 2');

ok('枚举与 typedef', H + `
typedef struct { int x, y; } Point;
enum Weekday { sun, mon, tue };
int main(void){
  Point p = {3, 4};
  enum Weekday w = mon;
  printf("%d %d %d\\n", p.x + p.y, w, tue);
  return 0; }`, '7 1 2');

ok('sizeof(struct) 与 sizeof(变量)', H + `
struct S { int a; char b[20]; float c; };
int main(void){ struct S s; printf("%u %u\\n", (unsigned)sizeof(struct S), (unsigned)sizeof(s)); return 0; }`, '32 32');

/* ---- 文件（第 10 章，虚拟磁盘） ---- */
ok('写文件再读回来（同一个程序）', H + `
int main(void){
  FILE *fp; char line[50];
  fp = fopen("a.txt","w");
  fprintf(fp, "hello\\n");
  fprintf(fp, "%d\\n", 42);
  fclose(fp);
  fp = fopen("a.txt","r");
  while (fgets(line, 50, fp) != NULL) printf("[%s]", line);
  fclose(fp);
  return 0; }`, '[hello\n][42\n]');

ok('fgetc 读到 EOF 停', H + `
int main(void){
  FILE *fp; char c;
  fp = fopen("b.txt","w"); fputs("abc", fp); fclose(fp);
  fp = fopen("b.txt","r");
  while ((c = fgetc(fp)) != EOF) putchar(c);
  printf("\\n"); fclose(fp);
  return 0; }`, 'abc\n');

ok('读不存在的文件，fopen 返回 NULL', H + `
int main(void){
  FILE *fp = fopen("nope.txt","r");
  if (fp == NULL) printf("打不开\\n");
  else printf("打开了\\n");
  return 0; }`, '打不开\n');

ok('"w" 会清空原内容', H + `
int main(void){
  FILE *fp;
  fp = fopen("c.txt","w"); fputs("first", fp); fclose(fp);
  fp = fopen("c.txt","w"); fputs("second", fp); fclose(fp);
  fp = fopen("c.txt","r"); fputs("", fp);
  char c;
  while ((c = fgetc(fp)) != EOF) putchar(c);
  printf("\\n"); fclose(fp);
  return 0; }`, 'second\n');

err('对没打开的文件指针写', H + `
int main(void){ FILE *fp = NULL; fputc('a', fp); return 0; }`, '文件指针');

err('结构体没有这个成员', H + `
struct S { int a; };
int main(void){ struct S s; s.b = 1; return 0; }`, '没有成员');

err('对非结构体用 ->', H + `
int main(void){ int x = 1; x->a = 1; return 0; }`, '结构体指针');
err('调用未定义函数', H + `int main(void){foo();return 0;}`, '没定义过');

/* ---- C89 提示 ---- */
(function () {
  const r = MiniC.run(H + `int main(void){int a=1;printf("%d",a);int b=2;printf("%d",b);return 0;}`);
  const hit = r.lint.some(l => l.text.indexOf('C2275') >= 0);
  if (hit) { pass++; console.log('ok    C89 提示：声明在语句后'); }
  else { fail++; console.log('FAIL  C89 提示：声明在语句后 没有触发', JSON.stringify(r.lint)); }
})();

(function () {
  const r = MiniC.run(H + `int main(void){for(int i=0;i<3;i++)printf("%d",i);return 0;}`);
  const hit = r.lint.some(l => l.text.indexOf('C2143') >= 0);
  if (hit) { pass++; console.log('ok    C89 提示：for 内声明'); }
  else { fail++; console.log('FAIL  C89 提示：for 内声明 没有触发', JSON.stringify(r.lint)); }
})();

/* ---- 报错编号要和 VC2010 对得上（对不上就搜不到、问不清） ---- */

const H0 = '#include <stdio.h>\n';

function errCode(name, src, want) {
  const r = MiniC.parseOnly(src);
  if (!r.error) { fail++; console.log('FAIL  ' + name + '  应该报错，但它通过了'); return; }
  if (r.error.code !== want) {
    fail++;
    console.log('FAIL  ' + name + '  编号是 ' + (r.error.code || '(空)') + '，应该是 ' + want +
      '；原文：' + r.error.cError);
    return;
  }
  pass++;
  console.log('ok    ' + name + ' → ' + want);
}

errCode('函数重定义报 C2084', H0 + 'int f(void){return 1;} int f(void){return 2;} int main(void){return 0;}', 'C2084');
errCode('给常量赋值报 C2106', H0 + 'int main(void){ 1 = 2; return 0; }', 'C2106');
errCode('else 没有 if 报 C2181', H0 + 'int main(void){ else return 0; }', 'C2181');
errCode('没有 main 报 LNK2019', H0 + 'int f(void){return 1;}', 'LNK2019');
errCode('少分号报 C2143', 'int main(void){ int a = 1 return 0; }', 'C2143');
errCode('中文分号报 C2018', 'int main(void){ int a = 1； return 0; }', 'C2018');
errCode('字符串没闭合报 C2001', 'int main(void){ printf("abc); }', 'C2001');
errCode('大括号没闭合报 C2059', 'int main(void){ if(1){ return 0; }', 'C2059');

/* ---- 回归：这些是真实踩过的坑，改动解释器时别再踩回去 ---- */

ok('声明符：int *a, b 里 b 不是指针',
  '#include <stdio.h>\nint main(void){ int *a, b; b = 5; printf("%d\\n", b); return 0; }',
  '5');

ok('结构体指针：p++ 要跨过整个结构体',
  '#include <stdio.h>\nstruct s { int x; int y; };\nint main(void){ struct s a[3] = {{1,2},{3,4},{5,6}}; struct s *p; p = a; p++; printf("%d\\n", p->x); return 0; }',
  '3');

ok('结构体数组名参与比较时退化成首地址',
  '#include <stdio.h>\nstruct s { int x; };\nint main(void){ struct s a[3] = {{1},{2},{3}}; struct s *p; int n = 0; for (p = a; p < a + 3; p++) n++; printf("%d\\n", n); return 0; }',
  '3');

ok('sizeof 字符串字面量含末尾 \\0',
  '#include <stdio.h>\nint main(void){ printf("%d\\n", (int)sizeof("abcd")); return 0; }',
  '5');

/* ---------- 期末复习资料里暴露的四个洞（2026-12-05 那份 docx） ---------- */

ok('C89 隐式 int：main() 不写返回类型也能跑',
  '#include <stdio.h>\nmain()\n{ printf("hi"); }\n', 'hi');

ok('C89 隐式 int：fun() 不写返回类型',
  '#include <stdio.h>\nfun(int a){ return a*2; }\nmain(){ printf("%d", fun(21)); }\n', '42');

ok('gets() 能读一整行（去掉换行）',
  '#include <stdio.h>\nmain(){ char s[20]; gets(s); printf("[%s]", s); }\n', '[abc]', 'abc\n');

ok('#define 的维度能算对（int a[2][N]）',
  '#include <stdio.h>\n#define N 4\nmain(){ int a[2][N]; a[1][3]=7; printf("%d", a[1][3]); }\n', '7');

ok('数组维度能写表达式 (2*3、M*N)',
  '#include <stdio.h>\n#define M 2\n#define N 3\nmain(){ int a[M][N]; a[1][2]=5; printf("%d", a[1][2]); }\n', '5');

ok('矩阵题的形参 int (*a)[N] 能用',
  '#include <stdio.h>\n#define N 4\nvoid fun(int (*a)[N], int x){ a[x][0]=99; }\nmain(){ int b[3][N]={0}; fun(b,2); printf("%d", b[2][0]); }\n', '99');

console.log('\n通过 ' + pass + ' / ' + (pass + fail));
process.exit(fail ? 1 : 0);
