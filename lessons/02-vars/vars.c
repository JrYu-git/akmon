/* 第 2 课：变量、类型、sizeof、类型转换
 * 编译运行: ./工具/run.sh lessons/02-vars/vars.c
 */

#include <stdio.h>

int main(void)
{
    int    a = 42;
    double d = 3.14159;
    char   c = 'A';
    float  f = 2.5f;        /* 后缀 f 表示 float 常量，否则默认 double */

    printf("a = %d, d = %f, c = %c, f = %f\n", a, d, c, f);

    /* 每种类型在内存里占几个字节
     * 注意：sizeof 的结果类型是 size_t，这里强转成 unsigned 才能用 %u 打印 */
    printf("\n--- 类型大小（字节）---\n");
    printf("char   : %u\n", (unsigned)sizeof(char));
    printf("short  : %u\n", (unsigned)sizeof(short));
    printf("int    : %u\n", (unsigned)sizeof(int));
    printf("long   : %u   <-- VC2010 是 4，Mac 上是 8\n", (unsigned)sizeof(long));
    printf("float  : %u\n", (unsigned)sizeof(float));
    printf("double : %u\n", (unsigned)sizeof(double));
    printf("指针   : %u   <-- VC2010 是 4，Mac 上是 8\n", (unsigned)sizeof(void *));

    /* 整数除法 */
    printf("\n--- 整数除法 ---\n");
    printf("7 / 2   = %d\n", 7 / 2);
    printf("7 %% 2   = %d\n", 7 % 2);
    printf("-7 / 2  = %d\n", -7 / 2);   /* 向零取整，不是向下取整 */
    printf("7.0 / 2 = %.2f\n", 7.0 / 2);

    /* 类型转换 */
    printf("\n--- 类型转换 ---\n");
    printf("(int)3.99 = %d\n", (int)3.99);       /* 砍掉小数，不是四舍五入 */
    printf("(double)7 / 2 = %.2f\n", (double)7 / 2);

    /* 浮点数不精确：这不是 bug */
    printf("\n--- 浮点误差 ---\n");
    printf("0.1 + 0.2 = %.20f\n", 0.1 + 0.2);

    /* 字符就是小整数 */
    printf("\n--- 字符与 ASCII ---\n");
    printf("'A' = %c, 码值 = %d\n", 'A', 'A');
    printf("'a' = %c, 码值 = %d\n", 'a', 'a');
    printf("'A' + 32 = %c\n", 'A' + 32);        /* 大写转小写 */

    /* 未初始化的变量（不要学！这里只是演示危险） */
    printf("\n--- 对比 ---\n");
    {
        int good = 0;
        printf("初始化过的: %d   （具体值取决于编译器，别依赖）\n", good);
    }

    return 0;
}
