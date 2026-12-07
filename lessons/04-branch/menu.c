/* 第 4 课：用 switch 做一个小计算器（会读输入）
 * 编译运行: ./工具/run.sh lessons/04-branch/menu.c
 *
 * 运行时输入形如:  3 + 4
 * 也可以非交互测试:
 *   echo "6 * 7" | /tmp/menu
 */

#include <stdio.h>

int main(void)
{
    double a;
    double b;
    char op;
    int n;

    printf("输入算式（例如 3 + 4）: ");
    fflush(stdout);

    n = scanf("%lf %c %lf", &a, &op, &b);
    if (n != 3)
    {
        printf("格式不对，要写成: 数字 运算符 数字\n");
        return 1;
    }

    switch (op)
    {
    case '+':
        printf("%.2f + %.2f = %.2f\n", a, b, a + b);
        break;
    case '-':
        printf("%.2f - %.2f = %.2f\n", a, b, a - b);
        break;
    case '*':
        printf("%.2f * %.2f = %.2f\n", a, b, a * b);
        break;
    case '/':
        if (b == 0.0)                  /* 除数是 0 必须先拦住，否则程序崩 */
        {
            printf("错误：除数不能为 0\n");
        }
        else
        {
            printf("%.2f / %.2f = %.2f\n", a, b, a / b);
        }
        break;
    default:
        printf("不认识的运算符: %c\n", op);
        break;
    }

    return 0;
}
