# 第 6 课：函数

## 这一课要建立什么直觉

函数是**给一段代码起个名字，然后反复使用它**。

没有函数时，你想算三次最大值就得把那段 `if` 抄三遍。抄三遍意味着：改一个 bug 要改三处，漏一处就留下隐患。

函数解决两件事：**复用**和**分解**（把一个大问题拆成几个小问题）。

## 三样东西：声明、定义、调用

```c
#include <stdio.h>

/* 声明（prototype）：告诉编译器"有这么个函数，长这样" */
int add(int a, int b);

int main(void)
{
    int r;
    r = add(3, 4);      /* 调用：真的用一次 */
    printf("%d\n", r);
    return 0;
}

/* 定义：函数到底干什么 */
int add(int a, int b)
{
    return a + b;       /* return 把结果交回调用处 */
}
```

**为什么需要声明？** 因为 C 编译器从上往下读文件。`main` 里用到 `add` 时，如果还没见过它，编译器就不知道 `add` 要几个参数、返回什么类型。

**三种处理方式**：

1. `add` 的定义写在 `main` **前面** → 不用声明（因为定义本身就是声明）
2. `add` 写在 `main` **后面** → 必须在 `main` 前加声明
3. 写进头文件 → 以后讲多文件编程时用

**规矩：一律在文件顶部写声明**，函数定义顺序随便排。这样改代码时不用来回挪。

## 参数是"复印件"，不是原件

这是 C 最重要的观念之一，也叫**值传递**：

```c
void tryChange(int x)
{
    x = 100;           /* 改的只是副本 */
}

int main(void)
{
    int a = 5;
    tryChange(a);
    printf("%d\n", a);  /* 还是 5！ */
    return 0;
}
```

**调用函数时，实参的值被复制一份给形参。** 函数里怎么改，都改不到外面那个变量。

想让函数改动外面的变量，只有两条路：

1. **`return` 一个值回来**（最常用，优先用这个）
2. **传地址**（指针）——第 8 课讲

```c
/* 返回新值，调用者自己接收 —— 推荐 */
int doubled(int x) { return x * 2; }
a = doubled(a);

/* 传地址，函数直接改外面 —— 第 8 课 */
void doubleIt(int *p) { *p = *p * 2; }
```

## return 的两件事

```c
int max(int a, int b)
{
    if (a > b)
    {
        return a;       /* 1. 立刻结束函数     2. 把这个值交回去 */
    }
    return b;
}
```

- `return` **执行到就立刻结束函数**，后面的代码不再执行
- 非 `void` 函数**每条路径都必须有 return**。漏了，返回值是垃圾

```c
int bad(int x)
{
    if (x > 0) { return 1; }
    /* ❌ x <= 0 时没有 return，返回垃圾值 */
}
```

编译器不一定报错，但结果是随机的。**这种 bug 极难查。**

## 作用域：变量的可见范围

```c
int g = 10;              /* 全局变量：整个文件都能用 */

int main(void)
{
    int a = 1;           /* 局部变量：只在 main 的 {} 内有效 */

    {
        int a = 2;       /* 内层的 a 把外层的遮住了（shadowing） */
        printf("%d\n", a);   /* 2 */
    }

    printf("%d\n", a);       /* 1 —— 内层的 a 已经没了 */
    printf("%d\n", g);       /* 10 */
    return 0;
}
```

规则：
- **局部变量在离开 `{}` 时就消失了。** 它的内存可能马上被别的函数占用。
- **`static` 局部变量特殊**：它只初始化一次，函数返回后值还留着。

```c
void counter(void)
{
    static int calls = 0;    /* 只在第一次调用时初始化 */
    calls++;
    printf("第 %d 次调用\n", calls);
}
```

- **全局变量能不用就不用**。它让"谁改了它"变得难查。几百行的程序里，全局变量是 bug 温床。

## 递归：函数调用自己

```c
int factorial(int n)
{
    if (n <= 1) { return 1; }      /* 1. 终止条件，必须有 */
    return n * factorial(n - 1);   /* 2. 把问题缩小一点，再交给自己 */
}
```

`factorial(4)` 的过程：

```
factorial(4) = 4 * factorial(3)
             = 4 * 3 * factorial(2)
             = 4 * 3 * 2 * factorial(1)
             = 4 * 3 * 2 * 1
             = 24
```

**递归的两条铁律**：
1. **必须有终止条件**，否则无限递归 → 栈溢出 → 程序崩溃
2. **每次调用必须让问题更接近终止条件**（这里 `n - 1`）

递归不是必须的——任何递归都能改写成循环。但有些问题（树的遍历、汉诺塔）用递归写出来短得多、清楚得多。

## 一个好函数的四个特征

1. **只做一件事**，名字能说清这件事（`isPrime`、`average`、`printMenu`）
2. **参数少**（超过 4 个就该想想是不是该拆了）
3. **不偷偷改全局变量**
4. **空输入/边界有处理**（传进来 0 会怎样？）

## 跑一下

```bash
./工具/run.sh lessons/06-func/func.c
```

`func.c` 演示了：声明与定义分开、值传递改不了外面、`return` 早退、递归阶乘和斐波那契、`static` 计数器。

## 练习

1. 写 `int max3(int a, int b, int c)` 返回三个数里最大的。**内部调用 `max`**，不要写三遍。
2. 写 `int isPrime(int n)` 返回 1 或 0，然后在 `main` 里打印 1–100 的所有素数。
3. 写 `double average(int a, int b, int c)`。
4. 写 `int power(int base, int exp)` 计算 `base` 的 `exp` 次方（用循环）。
5. 写 `void printLine(int n, char c)` 打印 n 个字符 c 组成的一行，用它画一个 5 行的三角形。
6. 写递归 `int sumTo(int n)` 求 1+2+...+n，和循环版本对比。
7. **踩坑题**：下面的 `swap` 为什么不起作用？
   ```c
   void swap(int a, int b) { int t = a; a = b; b = t; }
   ```
   先想清楚原因，第 8 课我们用指针把它修好。
8. **踩坑题**：`factorial(13)` 用 `int` 算出来是多少？为什么会错？

<details>
<summary>第 1 题答案（先自己试）</summary>

```c
int max(int a, int b)
{
    return (a > b) ? a : b;
}

int max3(int a, int b, int c)
{
    return max(max(a, b), c);
}
```
</details>

## 这一课要记住的三句话

1. **顶部写声明，函数随便排；一个函数只做一件事。**
2. **参数是复印件，函数改不到外面——想改就 return，或者传地址。**
3. **递归必须有终止条件，并且每次更接近它。**
