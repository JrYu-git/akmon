/* 第 1 课演示：printf 是格式化输出，不是简单打印
 * 编译运行: ./工具/run.sh lessons/01-hello/demo.c
 */

#include <stdio.h>

int main(void)
{
    int age = 18;
    double height = 1.75;

    /* %d 和 %f 是占位符，被后面的参数依次填上 */
    printf("我今年 %d 岁，身高 %.1f 米\n", age, height);

    /* 多个 % 按顺序对应多个参数 */
    printf("%d + %d = %d\n", 3, 5, 3 + 5);

    /* 转义字符 */
    printf("制表符:\tA\tB\tC\n");
    printf("反斜杠: \\ \n");
    printf("双引号: \" \n");
    printf("百分号: 100%% 正确\n");

    /* 两条语句可以写在一行，但不要这么干，可读性差 */
    printf("第一行\n"); printf("第二行\n");

    return 0;
}
