/* 第 4 课：if / else-if / switch / 三元运算
 * 编译运行: ./工具/run.sh lessons/04-branch/branch.c
 * 这一份不读输入，把结果直接打出来，方便你看清每种写法的效果。
 */

#include <stdio.h>

int main(void)
{
    int score;
    int n;
    char grade;

    printf("=== 一、双分支 ===\n");
    score = 75;
    if (score >= 60)
    {
        printf("%d 分：及格\n", score);
    }
    else
    {
        printf("%d 分：不及格\n", score);
    }

    printf("\n=== 二、多分支（从上往下，命中就跳出） ===\n");
    score = 85;
    if (score >= 90)
    {
        printf("%d 分：A\n", score);
    }
    else if (score >= 80)
    {
        printf("%d 分：B\n", score);
    }
    else if (score >= 70)
    {
        printf("%d 分：C\n", score);
    }
    else if (score >= 60)
    {
        printf("%d 分：D\n", score);
    }
    else
    {
        printf("%d 分：F\n", score);
    }

    printf("\n=== 三、switch 基本用法 ===\n");
    grade = 'B';
    switch (grade)
    {
    case 'A':
        printf("优秀\n");
        break;
    case 'B':
        printf("良好\n");
        break;
    case 'C':
        printf("及格\n");
        break;
    default:
        printf("未知等级\n");
        break;
    }

    printf("\n=== 四、故意的贯穿：多个 case 共用一段代码 ===\n");
    n = 4;
    printf("%d 月有 ", n);
    switch (n)
    {
    case 1: case 3: case 5: case 7: case 8: case 10: case 12:
        printf("31 天\n");
        break;
    case 4: case 6: case 9: case 11:
        printf("30 天\n");
        break;
    case 2:
        printf("28 天（闰年 29 天）\n");
        break;
    default:
        printf("?? 不是合法月份\n");
        break;
    }

    printf("\n=== 五、忘了 break 会怎样（bug 演示） ===\n");
    n = 1;
    printf("n = 1, 走 case 1 但没 break：\n");
    switch (n)
    {
    case 1:
        printf("  打出了 1\n");
        /* 这里故意漏掉 break */
    case 2:
        printf("  又打出了 2  <- 这就是贯穿，通常是 bug\n");
        break;
    }

    printf("\n=== 六、三元运算符 ===\n");
    {
        int a = 7;
        int b = 12;
        int max;
        max = (a > b) ? a : b;
        printf("a=%d b=%d, 大的是 %d\n", a, b, max);
        printf("%d 是%s\n", a, (a % 2 == 0) ? "偶数" : "奇数");
    }

    printf("\n=== 七、非零即真 ===\n");
    if (5)   { printf("if (5) 执行了\n"); }
    if (-1)  { printf("if (-1) 也执行了（负数也是真）\n"); }
    if (0)   { printf("if (0) 这句永远看不到\n"); }

    return 0;
}
