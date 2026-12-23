/* 三套独立题池。解析与知识点随题走，续考按 ID 恢复。
   [[答案]] 标记填空，[[正确写法|错误写法]] 标记修改。每个标记独占一行。 */
const programPools = (() => {
  const pools = [[], [], []];
  function task(t, id, title, question, tags, hint, body, expected) {
    const n = [30,20,8][t], example = expected(n);
    const rules = ['3 ≤ n ≤ 500。只替换三个编号下划线，保留行数与 found 注释。',
      '5 ≤ n ≤ 49。将结果按要求依次写入数组 a，返回个数。只改三个 found 注释各自紧接的下一行。',
      '2 ≤ n ≤ 100。只编辑 fun 的函数体，保留 main 和 NONO。保存并运行，生成 out.dat。'];
    const sample = t === 1 ? '写入 ' + (example.join('、') || '空序列') + '，返回 ' + example.length :
      '返回 ' + (t === 2 ? example.toFixed(6) : example);
    const description = '<b>' + title + '</b>　' + names[t] + '.c<br>' + question +
      '<br>例如 n = ' + n + ' 时，' + sample + '。<br>' + rules[t];
    let src, solved;
    if (t === 2) {
      src = baseInitial[2];
      solved = src.replace('\n    \n', '\n' + body + '\n');
    } else {
      const suffix = baseInitial[t].slice(baseInitial[t].indexOf('int main(void)'));
      let count = 0;
      const lines = body.split('\n').map(line => {
        if (!line.includes('[[')) return line;
        const indent = line.match(/^ */)[0];
        return indent + '/**********found**********/\n' + line;
      });
      const template = head + 'int fun(int n' + (t ? ', int a[]' : '') + ')\n{\n' +
        lines.join('\n') + '\n}\n' + suffix;
      const token = /\[\[(.*?)\]\]/g;
      src = template.replace(token, (_,x) => {
        count++;
        return t ? x.slice(x.indexOf('|') + 1) : '___' + count + '___';
      });
      if (count !== 3) throw Error(id);
      solved = template.replace(token, (_,x) => x.split('|')[0]);
    }
    pools[t].push({ id, title, description, src, solved, tags: tags.split(' '), hint, expected });
  }
  const seq = n => Array.from({length:n}, (_,i) => i+1);
  const sum = a => a.reduce((x,y) => x+y,0);
  const count = (n, test) => seq(n).filter(test).length;
  const blank = (...args) => task(0, ...args);
  const fix = (...args) => task(1, ...args);
  const design = (...args) => task(2, ...args);

  blank('divisors','正因数计数','统计 n 的正因数个数，包括 1 和 n 本身。','循环 取余','从 1 枚举到 n，整除时计数一次。',`    int i,k=0;
    for (i=1; i<=[[n]]; i++)
        if (n % [[i]] == 0)
            [[k++]];
    return k;`,n=>count(n,i=>n%i===0));
  blank('palindrome','回文数','统计 1 到 n 中十进制表示正读、反读相同的整数个数，个位数也计入。','循环 取余 整数除法','每次取出末位，追加到逆序数的末尾，再去掉原数末位。',`    int i,x,r,k=0;
    for (i=1;i<=n;i++) {
        r=0;
        for (x=i; x>0; x/=[[10]])
            r=r*10+[[x%10]];
        if (r==[[i]]) k++;
    }
    return k;`,n=>count(n,i=>String(i)===[...String(i)].reverse().join('')));
  blank('popcount','二进制中的 1','统计正整数 n 的二进制表示里 1 的个数。','位运算 循环','每轮取最低一位后右移一位，直到所有位处理完。',`    int k=[[0]];
    while (n>0) {
        k+=n & [[1]];
        n=n >> [[1]];
    }
    return k;`,n=>n.toString(2).split('1').length-1);
  blank('squares','完全平方数','求区间 [1,n] 中完全平方数的个数，包含端点。','循环 循环边界','只需枚举正整数平方根，平方等于上限时也要计入。',`    int i,k=0;
    i=[[1]];
    while ([[i*i]]<=n) {
        k++;
        [[i++]];
    }
    return k;`,n=>Math.floor(Math.sqrt(n)));
  blank('coprime','互素的正整数','统计 1 到 n 中与 n 的最大公约数为 1 的数有几个。','循环 取余 嵌套循环','用辗转相除法，把两个数替换成除数和余数，最后非零的除数就是最大公约数。',`    int i,a,b,r,k=0;
    for (i=1;i<=n;i++) {
        a=n; b=i;
        while (b!=0) {
            r=[[a%b]];
            a=b;
            b=[[r]];
        }
        if (a==[[1]]) k++;
    }
    return k;`,n=>count(n,i=>{for(let j=2;j<=i;j++) if(i%j===0&&n%j===0)return false;return true;}));
  blank('threes','数字 3 出现次数','把 1 到 n 所有整数写成十进制，统计字符 3 出现的总次数。33 贡献两次。','循环 取余 嵌套循环','内层循环逐位判断，同一个数中可能有多个目标数字。',`    int i,x,k=0;
    for (i=1;i<=[[n]];i++) {
        x=i;
        while (x) {
            if ([[x%10]]==3) k++;
            x/=[[10]];
        }
    }
    return k;`,n=>seq(n).join('').split('3').length-1);
  blank('peak','局部峰值','生成 n 项数组，a[i]=(7i+3) 对 13 取余，下标从 0 开始。统计严格大于左右两个邻居的元素数，首尾不计。','数组 循环边界','从第二项到倒数第二项依次判断，两侧必须同时更小。',`    int a[500],i,k=0;
    for (i=0;i<n;i++) a[i]=(7*i+3)%13;
    for (i=1;i<[[n-1]];i++)
        if (a[i]>a[ [[i-1]] ] && a[i]>a[i+1])
            [[k++]];
    return k;`,n=>{
      const a=seq(n).map(i=>(7*i-4)%13);return a.filter((v,i)=>v>a[i-1]&&v>a[i+1]).length;
    });
  blank('letters','循环取字符','反复读取字符串 "abacad"，取前 n 个字符，统计字符 a 的个数。','字符串 循环 取余','先找字符串长度，再将每个下标映射回一个周期。',`    char s[]="abacad";
    int i,len=0,k=[[0]];
    while (s[len]!=[[0]]) len++;
    for (i=0;i<n;i++)
        if (s[i % len]==[['a']]) k++;
    return k;`,n=>'abacad'.repeat(Math.ceil(n/6)).slice(0,n).split('a').length-1);
  blank('threshold','越过阈值','从 1 开始累加连续正整数，求首次使和严格大于 n 时已累加的项数。','循环 循环边界','只要当前和仍小于等于 n 就继续，先更新项号再累加。',`    int s=0,k=[[0]];
    while (s<=[[n]]) {
        k++;
        s+=[[k]];
    }
    return k;`,n=>Math.floor((Math.sqrt(8*n+1)-1)/2)+1);
  blank('unique','互异数字','统计 1 到 n 中各位数字互不相同的正整数个数，例如 10 计入，11 不计入。','数组 数组初始化 取余','每个数重新清空标记数组，一旦某位已出现过就停止检查。',`    int i,x,d,k=0;
    for (i=1;i<=n;i++) {
        int seen[10]={0};
        x=i;
        while (x>0) {
            d=[[x%10]];
            if (seen[d]) break;
            seen[d]=[[1]];
            x/=10;
        }
        if (x==[[0]]) k++;
    }
    return k;`,n=>count(n,i=>new Set(String(i)).size===String(i).length));

  fix('odd','逆序取奇数','从 n 到 1 降序取出所有奇数。','循环 分支 取余','从 n 开始递减，余数为 1 时写入当前值，写完后再移动下标。',`    int i,k=0;
    for (i=[[n|n-1]];i>=1;i--) {
        if (i%2==[[1|0]])
            a[k++]=[[i|i+1]];
    }
    return k;`,n=>seq(n).filter(i=>i%2).reverse());
  fix('factors','成对积','对于 1 到 n 的每个 i，依次写入 i 与 n+1−i 的乘积。','数组 循环边界','两端向中间配对，相乘后保存，循环包含 n。',`    int i,x,k=0;
    for (i=1;i[[<=|<]]n;i++) {
        x=[[n+1-i|n-i]];
        a[k++]=[[i*x|i+x]];
    }
    return k;`,n=>seq(n).map(i=>i*(n+1-i)));
  fix('records','打破纪录','对 i=1 到 n，令 x 为 11i 对 17 的余数。按出现顺序取出严格大于此前所有值的 x，首项必取。','分支 数组 循环','记录当前最大值。只有出现新纪录时才写入并更新最大值。',`    int i,x,best=-1,k=0;
    for (i=1;i<=n;i++) {
        x=(11*i)[[%|/]]17;
        if (x[[>|<]]best) {
            a[k++]=x;
            best=[[x|i]];
        }
    }
    return k;`,n=>seq(n).map(i=>11*i%17).filter((x,i,a)=>x>Math.max(-1,...a.slice(0,i))));
  fix('prefix','平方的前缀和','对 i 从 1 到 n，依次写入从 1² 加到 i² 的和。','循环 数组 赋值运算符','每轮把当前平方累加到总和，写入前缀和而非当前项。',`    int i,s=0,k=0;
    for (i=1;i[[<=|<]]n;i++) {
        s[[+=|=]]i*i;
        a[k++]=[[s|i]];
    }
    return k;`,n=>seq(n).map(i=>i*(i+1)*(2*i+1)/6));
  fix('twos','二的幂','从小到大写入不超过 n 的所有 2 的非负整数次幂，从 1 开始。','循环 循环边界','初值为 1，每轮乘 2，等于 n 时仍然保留。',`    int x=[[1|2]],k=0;
    while (x[[<=|<]]n) {
        a[k++]=x;
        x[[*=|+=]]2;
    }
    return k;`,n=>seq(n).filter(i=>(i&(i-1))===0));
  fix('zigzag','正负交替','将 1、−2、3、−4、… 的前 n 项按原顺序写入。','循环 数组 赋值运算符','符号从正开始，每写入一项才反转一次。',`    int i,sign=[[1|-1]],k=0;
    for (i=1;i<=n;i++) {
        a[k++]=[[sign*i|sign+i]];
        sign=[[-sign|1]];
    }
    return k;`,n=>seq(n).map(i=>i%2?i:-i));
  fix('exclude','避开 3 和 5','从 1 到 n 升序筛选既不能被 3 整除，也不能被 5 整除的数。','循环 逻辑运算 取余','两个余数都必须非零，不能用逻辑或代替逻辑与。',`    int i,k=0;
    for (i=1;i[[<=|<]]n;i++)
        if (i%3!=0 [[&&|||]] i%5!=0)
            a[k++]=[[i|i+1]];
    return k;`,n=>seq(n).filter(i=>i%3&&i%5));
  fix('diff','相邻差','数列首项为 1，第 i 项为 i³。依次写入第 2 项到第 n 项各自减前一项的差值。','循环 数组','循环从 2 开始，每次先求差再保存当前立方供下一次使用。',`    int i,x,last=[[1|0]],k=0;
    for (i=2;i<=n;i++) {
        x=i*i*i;
        a[k++]=[[x-last|last-x]];
        last=[[x|i]];
    }
    return k;`,n=>seq(n-1).map(i=>3*i*i+3*i+1));
  fix('sort','升序整理','生成 n 个数，第 i 个数为 7i 对 19 取余（i 从 1 开始）。用冒泡排序将它们按非降序写入，保留重复值。','数组 排序 嵌套循环','生成时下标从 0 开始。每趟比较相邻元素，将较大项向右交换，并保存好临时值。',`    int i,j,t;
    for (i=0;i<n;i++)
        a[i]=[[7*(i+1)%19|7*i%19]];
    for (i=0;i<n-1;i++)
        for (j=0;j<n-1-i;j++)
            if (a[j] [[>|<]] a[j+1]) {
                t=a[j];
                a[j]=a[j+1];
                a[j+1]=[[t|a[j] ]];
            }
    return n;`,n=>seq(n).map(i=>7*i%19).sort((a,b)=>a-b));
  fix('hail','折半轨迹','从 n 开始依次写入当前值，然后做整数除以 2，直到写入 1 为止。例如 7 得到 7、3、1。','整数除法 循环','先记录当前值，再整除 2，直到商变为零。',`    int x=n,k=0;
    while (x>[[0|1]]) {
        a[k++]=[[x|n]];
        x/=[[2|3]];
    }
    return k;`,n=>seq(Math.floor(Math.log2(n))+1).map(i=>Math.floor(n/2**(i-1))));

  design('telescope','相邻乘积的倒数','计算从 i=1 到 n 的 1/(i×(i+1)) 之和。','浮点 循环','分子用 1.0，避免整数相除。每一项可拆成 1/i 减 1/(i+1)。',`    int i;
    double s=0;
    for (i=1;i<=n;i++) s+=1.0/(i*(i+1));
    return s;`,n=>n/(n+1));
  design('factorial','阶乘倒数和','计算 1/1! + 1/2! + … + 1/n!，不包含 0!。','浮点 循环','令当前项从 1 开始逐次除以 i，可避免整型阶乘溢出。',`    int i;
    double s=0,t=1;
    for (i=1;i<=n;i++) {
        t/=i;
        s+=t;
    }
    return s;`,n=>sum(seq(n).map(i=>1/seq(i).reduce((a,b)=>a*b,1))));
  design('bounce','小球路程','小球从 100 米高处落下，每次反弹到上次高度的一半。求第 n 次触地时经过的总路程，单位为米。','循环 浮点','第一次只下落。之后每次反弹的高度都要计算上升与下降两段。',`    int i;
    double h=100,s=100;
    for (i=2;i<=n;i++) {
        h/=2;
        s+=2*h;
    }
    return s;`,n=>300-200/2**(n-1));
  design('weighted','加权平均','有 n 个样本，第 i 个样本的值为 i，权重为 i+1（i 从 1 开始）。返回加权和除以权重之和。','浮点 循环','用两个累加器分别求分子与分母，最后做浮点除法。',`    int i;
    double s=0,w=0;
    for (i=1;i<=n;i++) {
        s+=i*(i+1);
        w+=i+1;
    }
    return s/w;`,n=>(n*(n+1)*(n+2)/3)/(n*(n+3)/2));
  design('fibratio','相邻项比值','数列以 1、2 开始，以后每项为前两项之和。求 2/1 + 3/2 + 5/3 + … 的前 n 项和。','浮点 循环','用两个 double 保存相邻项。先将比值加入总和，再用临时变量推进数列。',`    int i;
    double a=1,b=2,t,s=0;
    for (i=0;i<n;i++) {
        s+=b/a;
        t=a+b;
        a=b;
        b=t;
    }
    return s;`,n=>{let x=2,s=0;for(let i=0;i<n;i++){s+=x;x=1+1/x;}return s;});
  design('variance','总体方差','求整数 1、2、…、n 的总体方差，即各项与平均数之差的平方和除以 n。','循环 浮点','均值为 (n+1)/2.0。先求平方偏差的和，再除以样本总数。',`    int i;
    double m=(n+1)/2.0,s=0;
    for (i=1;i<=n;i++) s+=(i-m)*(i-m);
    return s/n;`,n=>(n*n-1)/12);
  design('diagonal','主对角线','一个 n 阶方阵按行依次填入 1 到 n²。求主对角线元素之和，左上角和右下角都计入。','二维数组 循环','从 1 开始，每次向右下方移动一格，数值增加 n+1。',`    int i;
    double s=0;
    for (i=0;i<n;i++) s+=1+i*(n+1);
    return s;`,n=>n*(n*n+1)/2);
  design('gcdsum','最大公约数之和','对 i=1 到 n 分别计算 i 与 n 的最大公约数，将这些最大公约数相加并返回。','嵌套循环 取余','在外层循环中重新初始化两个操作数，在内层用余数递推到 0。',`    int i,a,b,r,s=0;
    for (i=1;i<=n;i++) {
        a=n; b=i;
        while (b) {
            r=a%b;
            a=b;
            b=r;
        }
        s+=a;
    }
    return s;`,n=>sum(seq(n).map(i=>seq(i).reverse().find(j=>i%j===0&&n%j===0))));
  design('filtermean','筛选平均值','求 1 到 n 中所有不能被 3 整除的整数的算术平均值。','循环 取余 浮点','累加与计数应使用同一个筛选条件，最后除以入选个数。',`    int i,k=0;
    double s=0;
    for (i=1;i<=n;i++) if (i%3!=0) {
        s+=i;
        k++;
    }
    return s/k;`,n=>{const a=seq(n).filter(i=>i%3);return sum(a)/a.length;});
  design('horner','多项式求值','求 1 + 2×0.5 + 3×0.5² + … + n×0.5<sup>n−1</sup> 的值，共 n 项。','循环 浮点','从最高次项的系数开始，每轮把当前结果乘以 0.5 再加上下一个系数。',`    int i;
    double s=0;
    for (i=n;i>=1;i--) s=s*0.5+i;
    return s;`,n=>sum(seq(n).map(i=>i*0.5**(i-1))));
  return pools;
})();

function activatePrograms(ids, wrong) {
  useVariant(wrong);
  if (!ids) return [];
  const chosen = ids.map((id,t) => programPools[t].find(item => item.id === id));
  if (chosen.length !== 3 || chosen.some(x => !x)) throw Error('程序题版本不兼容，请使用原版本续考。');
  desc = chosen.map(x => x.description);
  initial = chosen.map(x => x.src);
  solution = chosen.map(x => x.solved);
  return chosen;
}
