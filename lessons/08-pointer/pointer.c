/* 第 8 课：指针
 * 编译运行: ./工具/run.sh lessons/08-pointer/pointer.c
 */

#include <stdio.h>

void swapWrong(int a, int b)          /* 值传递：换的是副本 */
{
    int t = a;
    a = b;
    b = t;
}

void swapRight(int *a, int *b)        /* 传地址：换的是真身 */
{
    int t = *a;
    *a = *b;
    *b = t;
}

void addOne(int *p)
{
    *p = *p + 1;
}

int myStrlen(char *s)
{
    int n = 0;
    while (*s != '\0')
    {
        s++;
        n++;
    }
    return n;
}

int main(void)
{
    int a = 42;
    int *p = &a;
    int i;

    printf("=== 一、取地址与解引用 ===\n");
    printf("a  的值        = %d\n", a);
    printf("&a  a 的地址   = %p\n", (void *)&a);
    printf("p   存的东西   = %p   （就是 a 的地址）\n", (void *)p);
    printf("*p  顺着 p 取  = %d   （就是 a 的值）\n", *p);
    printf("&p  p 自己的地址 = %p\n", (void *)&p);
    printf("指针本身占 %u 字节  <-- VC2010 是 4，Mac 上是 8\n", (unsigned)sizeof(p));

    printf("\n=== 二、通过指针改值 ===\n");
    *p = 100;
    printf("执行 *p = 100 之后，a = %d  <-- a 真的被改了\n", a);

    printf("\n=== 三、swap：值传递 vs 传地址 ===\n");
    {
        int x = 3;
        int y = 5;

        printf("初始: x=%d y=%d\n", x, y);
        swapWrong(x, y);
        printf("swapWrong 之后: x=%d y=%d   <-- 没换（只换了副本）\n", x, y);

        swapRight(&x, &y);
        printf("swapRight 之后: x=%d y=%d   <-- 换了（传的是地址）\n", x, y);
    }

    printf("\n=== 四、指针和数组 ===\n");
    {
        int arr[5] = {10, 20, 30, 40, 50};
        int *q = arr;              /* 等价于 &arr[0] */

        printf("arr[2]     = %d\n", arr[2]);
        printf("*(arr + 2) = %d   <-- 和上面完全一样\n", *(arr + 2));
        printf("q[2]       = %d   <-- 指针也能用下标\n", q[2]);

        printf("arr 的地址 = %p\n", (void *)arr);
        printf("arr+1      = %p   <-- 加了 4 字节，不是 1 字节\n", (void *)(arr + 1));

        printf("用指针遍历: ");
        for (q = arr; q < arr + 5; q++)
        {
            printf("%d ", *q);
        }
        printf("\n");

        /* 指针相减 = 中间隔了几个元素 */
        printf("&arr[4] - &arr[0] = %d  <-- 隔了 4 个元素\n",
               (int)(&arr[4] - &arr[0]));
    }

    printf("\n=== 五、用指针处理字符串 ===\n");
    {
        char *s = "hello, pointer";
        char *t = s;

        printf("逐个字符: ");
        while (*t != '\0')
        {
            printf("%c", *t);
            t++;
        }
        printf("\n");

        printf("自己写的 strlen = %d\n", myStrlen(s));
    }

    printf("\n=== 六、NULL：空指针要先检查 ===\n");
    {
        int *np = NULL;

        if (np == NULL)
        {
            printf("np 是空指针，不能解引用，先判断再决定怎么办\n");
        }

        /* 试着解引用 NULL 会崩溃，所以这里不演示
         *   *np = 1;   -> 段错误 / 访问冲突
         */
    }

    printf("\n=== 七、用指针改数组元素 ===\n");
    {
        int nums[4] = {1, 2, 3, 4};
        for (i = 0; i < 4; i++)
        {
            addOne(&nums[i]);
        }
        printf("每个元素加 1 之后: ");
        for (i = 0; i < 4; i++)
        {
            printf("%d ", nums[i]);
        }
        printf("\n");
    }

    return 0;
}
