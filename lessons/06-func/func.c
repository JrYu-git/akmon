/* 第 6 课：函数、值传递、作用域、static、递归
 * 编译运行: ./工具/run.sh lessons/06-func/func.c
 */

#include <stdio.h>

/* ---------- 1. 先声明，再使用 ---------- */
int  max(int a, int b);
int  max3(int a, int b, int c);
int  isPrime(int n);
int  factorial(int n);
int  fib(int n);
void tryChange(int x);
void counter(void);
void printLine(int n, char c);

/* 全局变量：整个文件都能看到（本章只是演示，实际尽量少用） */
int gCount = 0;

int main(void)
{
    int a = 5;
    int i;

    printf("=== 一、调用 ===\n");
    printf("max(3, 7) = %d\n", max(3, 7));
    printf("max3(4, 9, 6) = %d\n", max3(4, 9, 6));

    printf("\n=== 二、值传递：函数改不到外面 ===\n");
    printf("调用前 a = %d\n", a);
    tryChange(a);
    printf("调用后 a = %d   <-- 没变，因为函数里改的是副本\n", a);

    printf("\n=== 三、return 早退 ===\n");
    printf("isPrime(1)  = %d\n", isPrime(1));
    printf("isPrime(2)  = %d\n", isPrime(2));
    printf("isPrime(97) = %d\n", isPrime(97));
    printf("isPrime(91) = %d  (91 = 7 * 13)\n", isPrime(91));

    printf("\n=== 四、递归 ===\n");
    for (i = 0; i <= 6; i++)
    {
        printf("%d! = %d\n", i, factorial(i));
    }
    printf("fib(10) = %d\n", fib(10));

    printf("\n=== 五、static 局部变量：值会留下来 ===\n");
    counter();
    counter();
    counter();

    printf("\n=== 六、用函数画图 ===\n");
    for (i = 1; i <= 5; i++)
    {
        printLine(i, '*');
    }

    printf("\n=== 七、全局变量被函数改了 ===\n");
    printf("gCount 现在是 %d\n", gCount);

    return 0;
}

/* ---------- 2. 定义 ---------- */

int max(int a, int b)
{
    if (a > b)
    {
        return a;
    }
    return b;
}

int max3(int a, int b, int c)
{
    return max(max(a, b), c);       /* 复用 max，不重写逻辑 */
}

int isPrime(int n)
{
    int i;
    if (n < 2)
    {
        return 0;                   /* 提前返回，后面的代码不执行 */
    }
    for (i = 2; i * i <= n; i++)
    {
        if (n % i == 0)
        {
            return 0;
        }
    }
    return 1;
}

int factorial(int n)
{
    if (n <= 1)
    {
        return 1;                   /* 终止条件，必须有 */
    }
    return n * factorial(n - 1);    /* 把问题缩小一点 */
}

int fib(int n)
{
    if (n <= 2)
    {
        return 1;
    }
    return fib(n - 1) + fib(n - 2);
}

void tryChange(int x)
{
    x = 100;                        /* 改的是副本，外面看不到 */
    printf("  函数内部 x = %d\n", x);
}

void counter(void)
{
    static int calls = 0;           /* 只初始化一次，函数返回后值保留 */
    calls++;
    gCount++;
    printf("counter 第 %d 次被调用\n", calls);
}

void printLine(int n, char c)
{
    int i;
    for (i = 0; i < n; i++)
    {
        printf("%c", c);
    }
    printf("\n");
}
