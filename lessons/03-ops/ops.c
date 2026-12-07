/* 第 3 课：表达式、运算符、优先级、溢出
 * 编译运行: ./工具/run.sh lessons/03-ops/ops.c
 */

#include <stdio.h>

int main(void)
{
    int a = 7;
    int b = 2;

    printf("--- 算术 ---\n");
    printf("a + b = %d\n", a + b);
    printf("a - b = %d\n", a - b);
    printf("a * b = %d\n", a * b);
    printf("a / b = %d   <-- 整数除法，小数被砍掉\n", a / b);
    printf("a %% b = %d\n", a % b);

    printf("\n--- 组合运算的顺序 ---\n");
    printf("a / b * 2   = %d   <-- 先 a/b=3, 再 *2\n", a / b * 2);
    printf("a / (b * 2) = %d   <-- 括号改变顺序\n", a / (b * 2));
    printf("a / 2.0     = %.2f  <-- 有一个是小数，结果就是小数\n", a / 2.0);

    printf("\n--- 负数除法与取余 ---\n");
    printf("-7 / 2 = %d    (向零取整)\n", -7 / 2);
    printf("-7 %% 2 = %d\n", -7 % 2);

    printf("\n--- 自增 ---\n");
    /* 后置：先取 a 的值当表达式的结果，再让 a 加 1 */
    a = 5;
    printf("a = %d\n", a);
    printf("(a++) 这个表达式的值 = %d\n", a++);
    printf("之后 a = %d\n", a);

    /* 前置：先让 a 加 1，再取 a 的值当结果 */
    a = 5;
    printf("(++a) 这个表达式的值 = %d\n", ++a);
    printf("之后 a = %d\n", a);

    /* 反面教材：下面这种写法是未定义行为，不同编译器结果不同，永远不要写
     *   printf("%d %d\n", a++, a++);
     * 规则：++/-- 单独占一行，不要塞进别的表达式里。
     */

    printf("\n--- 复合赋值 ---\n");
    b = 10;
    b += 5;  printf("b += 5  -> %d\n", b);
    b -= 3;  printf("b -= 3  -> %d\n", b);
    b *= 2;  printf("b *= 2  -> %d\n", b);
    b /= 4;  printf("b /= 4  -> %d\n", b);
    b %= 3;  printf("b %%= 3  -> %d\n", b);

    printf("\n--- 关系与逻辑 ---\n");
    printf("(3 > 2) = %d\n", 3 > 2);
    printf("(3 == 2) = %d\n", 3 == 2);
    printf("(1 && 0) = %d\n", 1 && 0);
    printf("(1 || 0) = %d\n", 1 || 0);
    printf("!0 = %d\n", !0);
    printf("非零即真: if (5) 会执行, if (-1) 也会执行, if (0) 不会\n");

    printf("\n--- 优先级 ---\n");
    printf("1 + 2 * 3 = %d          (* 比 + 高)\n", 1 + 2 * 3);
    printf("(1 + 2) * 3 = %d\n", (1 + 2) * 3);
    printf("1 + 2 * 3 - 4 / 2 = %d\n", 1 + 2 * 3 - 4 / 2);
    printf("5 & 3 = %d              (二进制 101 & 011)\n", 5 & 3);
    printf("5 | 3 = %d              (101 | 011)\n", 5 | 3);
    printf("5 ^ 3 = %d              (101 ^ 011)\n", 5 ^ 3);
    printf("1 << 3 = %d             (2 的 3 次方)\n", 1 << 3);

    printf("\n--- 整数溢出 ---\n");
    {
        int big = 2147483647;       /* int 能表示的最大值 */
        printf("big     = %d\n", big);
        big = big + 1;
        printf("big + 1 = %d   <-- 绕回到最小值了\n", big);
        printf("（有符号溢出在 C 标准里是未定义行为，这里只是让你看到常见结果）\n");
    }

    printf("\n--- 短路求值 ---\n");
    {
        int i = 0;
        int r;
        r = 0 && i++;               /* 左边是 0，右边根本不执行 */
        printf("0 && i++ 的结果 = %d, 此时 i = %d\n", r, i);
        r = 1 || i++;               /* 左边是 1，右边也不执行 */
        printf("1 || i++ 的结果 = %d, 此时 i = %d\n", r, i);
    }

    return 0;
}
