/* 第 2 课：用 scanf 读输入
 * 编译运行: ./工具/run.sh lessons/02-vars/input.c
 * 运行时程序会停下来等你输入，输入完按回车。
 *
 * 也可以不用交互，用管道喂数据：
 *   clang -std=c89 -o /tmp/input lessons/02-vars/input.c
 *   echo "18 1.75" | /tmp/input
 */

#include <stdio.h>

int main(void)
{
    int    age;
    double height;
    int    n;

    printf("请输入年龄和身高（空格分开）: ");
    fflush(stdout);                     /* 确保提示语先显示出来 */

    /* scanf 的返回值 = 成功读到的个数。判断它，就不会在输入乱写时崩掉 */
    n = scanf("%d %lf", &age, &height);
    if (n != 2)
    {
        printf("输入格式不对，应该输入 18 1.75 这样的两个数\n");
        return 1;
    }

    printf("你 %d 岁，身高 %.2f 米\n", age, height);

    return 0;
}
