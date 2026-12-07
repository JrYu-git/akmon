/* 第 7 课：数组、排序、二维数组、字符串
 * 编译运行: ./工具/run.sh lessons/07-array/array.c
 */

#include <stdio.h>
#include <string.h>

void printArray(int arr[], int n)
{
    int i;
    for (i = 0; i < n; i++)
    {
        printf("%d ", arr[i]);
    }
    printf("\n");
}

int main(void)
{
    int a[5] = {3, 1, 4, 1, 5};
    int i;
    int j;
    int t;
    int sum = 0;
    int max;

    printf("=== 一、基本操作 ===\n");
    printf("数组内容: ");
    printArray(a, 5);
    printf("sizeof(a) = %u 字节，元素个数 = %u\n",
           (unsigned)sizeof(a), (unsigned)(sizeof(a) / sizeof(a[0])));

    for (i = 0; i < 5; i++)
    {
        sum += a[i];
    }
    printf("和 = %d，平均 = %.2f\n", sum, (double)sum / 5);

    max = a[0];                 /* 初值用 a[0]，不用 0 */
    for (i = 1; i < 5; i++)
    {
        if (a[i] > max) { max = a[i]; }
    }
    printf("最大值 = %d\n", max);

    printf("\n=== 二、倒序打印 ===\n");
    for (i = 4; i >= 0; i--)
    {
        printf("%d ", a[i]);
    }
    printf("\n");

    printf("\n=== 三、冒泡排序 ===\n");
    {
        int b[8] = {5, 3, 8, 1, 9, 2, 7, 4};
        printf("排序前: ");
        printArray(b, 8);

        for (i = 0; i < 8 - 1; i++)
        {
            for (j = 0; j < 8 - 1 - i; j++)
            {
                if (b[j] > b[j + 1])
                {
                    t = b[j];               /* 交换必须借临时变量 */
                    b[j] = b[j + 1];
                    b[j + 1] = t;
                }
            }
        }

        printf("排序后: ");
        printArray(b, 8);
    }

    printf("\n=== 四、二维数组 ===\n");
    {
        int m[2][3] = { {1, 2, 3}, {4, 5, 6} };
        for (i = 0; i < 2; i++)
        {
            for (j = 0; j < 3; j++)
            {
                printf("%d ", m[i][j]);
            }
            printf("\n");
        }
        printf("二维数组在内存里是平铺的，总共 %u 个元素\n",
               (unsigned)(sizeof(m) / sizeof(m[0][0])));
    }

    printf("\n=== 五、字符串 ===\n");
    {
        char s1[] = "hello";
        char s2[6] = { 'h', 'e', 'l', 'l', 'o', '\0' };
        char buf[32];

        printf("s1 = %s\n", s1);
        printf("s2 = %s\n", s2);
        printf("sizeof(s1) = %u  <-- 含 \\0\n", (unsigned)sizeof(s1));
        printf("strlen(s1) = %u  <-- 不含 \\0\n", (unsigned)strlen(s1));

        /* 自己实现一遍 strlen */
        {
            int len = 0;
            while (s1[len] != '\0')
            {
                len++;
            }
            printf("自己数的长度 = %d\n", len);
        }

        /* 逐个字符看，能看见 \0 */
        printf("逐字符: ");
        for (i = 0; i < 6; i++)
        {
            if (s1[i] == '\0')
            {
                printf("[\\0]");
            }
            else
            {
                printf("[%c]", s1[i]);
            }
        }
        printf("\n");

        printf("\n=== 六、字符串函数 ===\n");
        strcpy(buf, "world");
        printf("strcpy 之后 buf = %s\n", buf);

        printf("strcmp(\"abc\", \"abc\") = %d  <-- 0 表示相等\n", strcmp("abc", "abc"));
        printf("strcmp(\"abc\", \"abd\") = %d  <-- 负数表示前面小\n", strcmp("abc", "abd"));

        /* 字符串不能用 == 比较 */
        if (strcmp(s1, "hello") == 0)
        {
            printf("s1 就是 hello\n");
        }
    }

    printf("\n=== 七、越界会发生什么（危险，只是演示） ===\n");
    {
        int small[3] = {10, 20, 30};
        int bad = 3;            /* 用变量做下标，编译器就看不出来了 */
        printf("small[0..2] = %d %d %d\n", small[0], small[1], small[2]);
        printf("small[%d] = %d  <-- 这不是 small 的地盘，读到的是别人的数据\n",
               bad, small[bad]);
        printf("（C 不会拦你，值每次可能不同；往这里写就会破坏别的变量）\n");
    }

    return 0;
}
