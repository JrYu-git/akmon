/* 第 5 课：for / while / do-while / break / continue / 嵌套
 * 编译运行: ./工具/run.sh lessons/05-loop/loop.c
 */

#include <stdio.h>

int main(void)
{
    int i;
    int j;
    int n;
    int sum;

    printf("=== 一、for：知道次数时用 ===\n");
    for (i = 1; i <= 5; i++)
    {
        printf("第 %d 轮，i = %d\n", i, i);
    }
    printf("循环结束后 i = %d  <-- 注意是 6，不是 5\n", i);

    printf("\n=== 二、while：条件成立就继续 ===\n");
    n = 12345;
    printf("%d 的各位数字（从个位开始）: ", n);
    while (n > 0)
    {
        printf("%d ", n % 10);
        n = n / 10;
    }
    printf("\n");

    printf("\n=== 三、do-while：至少执行一次 ===\n");
    n = 100;                    /* 条件一开始就是假的 */
    do
    {
        printf("这一句只执行了一次（n = %d），因为 do-while 先做后判\n", n);
        n++;
    } while (n < 0);

    printf("\n=== 四、break 和 continue ===\n");
    printf("continue 跳过 5, break 到 8 停: ");
    for (i = 1; i <= 10; i++)
    {
        if (i == 5) { continue; }
        if (i == 8) { break; }
        printf("%d ", i);
    }
    printf("\n");

    printf("\n=== 五、99 乘法表（嵌套循环） ===\n");
    for (i = 1; i <= 9; i++)
    {
        for (j = 1; j <= i; j++)
        {
            printf("%d*%d=%-2d ", j, i, j * i);
        }
        printf("\n");
    }

    printf("\n=== 六、累加：注意类型 ===\n");
    sum = 0;
    for (i = 1; i <= 100; i++)
    {
        sum = sum + i;
    }
    printf("1 到 100 的和 = %d\n", sum);

    printf("\n=== 七、素数判断 ===\n");
    n = 97;
    {
        int isPrime = 1;
        if (n < 2) { isPrime = 0; }
        for (i = 2; i * i <= n; i++)     /* 只试到根号 n 就够 */
        {
            if (n % i == 0)
            {
                isPrime = 0;
                break;
            }
        }
        printf("%d %s素数\n", n, isPrime ? "是" : "不是");
    }

    printf("\n=== 八、斐波那契前 15 项 ===\n");
    {
        int a = 1;
        int b = 1;
        int t;
        printf("%d %d ", a, b);
        for (i = 3; i <= 15; i++)
        {
            t = a + b;
            printf("%d ", t);
            a = b;
            b = t;
        }
        printf("\n");
    }

    printf("\n=== 九、循环跑满 10 次的样子（把 i++ 注释掉，程序会永远停不下来） ===\n");
    i = 0;
    while (i < 10)
    {
        printf("i = %d\n", i);
        i++;                        /* 把这行注释掉，程序就永远停不下来 */
    }

    return 0;
}
