/*
 * miniC —— 一个够用于《C程序设计》前 10 章的 C 子集解释器
 *
 * 为什么要有它：网页里不可能临时装一个真编译器。所以我自己写了一个
 * 词法 → 语法 → 求值 的解释器，覆盖课程第 1~8 课（含指针）。
 * 遇到不支持的语法（结构体、文件、malloc）会明确报错，绝不瞎猜。
 *
 * 语义按 VC++ 2010 (Win32, 32 位) 来：
 *   sizeof(int)=4 sizeof(double)=8 sizeof(char)=1 sizeof(指针)=4
 *   int 是 32 位，溢出按补码绕回
 * 这样和"VC2010 外壳"是一致的；在 Mac 上用 clang 跑会有个别差异
 * （指针 8 字节、long 8 字节），界面上会提示。
 */
(function (root) {
  'use strict';

  /* ============================ 词法分析 ============================ */

  var KEYWORDS = {
    int: 1, char: 1, double: 1, float: 1, void: 1, long: 1, short: 1,
    unsigned: 1, signed: 1, const: 1,
    if: 1, else: 1, while: 1, do: 1, for: 1, switch: 1, case: 1, default: 1,
    break: 1, continue: 1, return: 1, sizeof: 1, struct: 1, typedef: 1,
    static: 1, extern: 1, enum: 1, union: 1, goto: 1, bool: 1, _Bool: 1
  };

  function Lexer(src) {
    this.src = src;
    this.i = 0;
    this.line = 1;
    this.tokens = [];
    this.notes = [];        // 非致命提示（比如 // 注释）
  }

  Lexer.prototype.error = function (msg, code, hint) {
    throw { cError: msg, line: this.line, phase: '语法', code: code || '', hint: hint || '' };
  };

  Lexer.prototype.run = function () {
    var s = this.src;
    var n = s.length;
    while (this.i < n) {
      var c = s[this.i];

      if (c === '\n') { this.line++; this.i++; continue; }
      if (c === ' ' || c === '\t' || c === '\r') { this.i++; continue; }

      // 注释
      if (c === '/' && s[this.i + 1] === '*') {
        var startLine = this.line;
        this.i += 2;
        while (this.i < n && !(s[this.i] === '*' && s[this.i + 1] === '/')) {
          if (s[this.i] === '\n') this.line++;
          this.i++;
        }
        if (this.i >= n) { this.line = startLine; this.error('注释 /* 没有闭合'); }
        this.i += 2;
        continue;
      }
      if (c === '/' && s[this.i + 1] === '/') {
        this.notes.push({ line: this.line, text: '用了 // 注释。VC2010 认得（微软扩展），但严格 C89 不认，考试写 /* */ 更稳。' });
        while (this.i < n && s[this.i] !== '\n') this.i++;
        continue;
      }

      // 数字
      if (c >= '0' && c <= '9') {
        var start = this.i;
        var isFloat = false;
        while (this.i < n && /[0-9]/.test(s[this.i])) this.i++;
        if (s[this.i] === '.') {
          isFloat = true;
          this.i++;
          while (this.i < n && /[0-9]/.test(s[this.i])) this.i++;
        }
        if (s[this.i] === 'e' || s[this.i] === 'E') {
          isFloat = true;
          this.i++;
          if (s[this.i] === '+' || s[this.i] === '-') this.i++;
          while (this.i < n && /[0-9]/.test(s[this.i])) this.i++;
        }
        var text = s.slice(start, this.i);
        if (s[this.i] === 'f' || s[this.i] === 'F') {
          this.i++;
          isFloat = true;
        }
        this.tokens.push({
          type: isFloat ? 'dnum' : 'num',
          value: parseFloat(text),
          text: text,
          line: this.line
        });
        continue;
      }

      // 标识符 / 关键字
      if (/[A-Za-z_]/.test(c)) {
        var st = this.i;
        while (this.i < n && /[A-Za-z0-9_]/.test(s[this.i])) this.i++;
        var word = s.slice(st, this.i);
        this.tokens.push({
          type: KEYWORDS[word] ? 'kw' : 'id',
          value: word,
          line: this.line
        });
        continue;
      }

      // 字符常量
      if (c === "'") {
        this.i++;
        var ch;
        if (s[this.i] === '\\') {
          ch = this.readEscape();
        } else {
          ch = s[this.i];
          this.i++;
        }
        if (s[this.i] !== "'") this.error('常量中有换行符',
          'C2001',
          "字符常量要成对的单引号，比如 'A'。少一个就是 C2001。");
        this.i++;
        this.tokens.push({ type: 'char', value: ch.charCodeAt(0), line: this.line });
        continue;
      }

      // 字符串常量
      if (c === '"') {
        this.i++;
        var buf = '';
        while (this.i < n && s[this.i] !== '"') {
          if (s[this.i] === '\\') {
            buf += this.readEscape();
          } else {
            if (s[this.i] === '\n') this.error('常量中有换行符',
              'C2001',
              '字符串少了一个右边的双引号。检查这一行的 \" 是不是配对了。');
            buf += s[this.i];
            this.i++;
          }
        }
        if (this.i >= n) this.error('常量中有换行符',
          'C2001',
          '字符串一直没闭合到文件结尾，检查少了哪个 \"。');
        this.i++;
        this.tokens.push({ type: 'str', value: buf, line: this.line });
        continue;
      }

      // 运算符
      var ops3 = ['<<=', '>>='];
      var ops2 = ['==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=',
        '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', '->'];
      var three = s.substr(this.i, 3);
      var two = s.substr(this.i, 2);
      if (ops3.indexOf(three) >= 0) {
        this.tokens.push({ type: 'op', value: three, line: this.line });
        this.i += 3;
        continue;
      }
      if (ops2.indexOf(two) >= 0) {
        this.tokens.push({ type: 'op', value: two, line: this.line });
        this.i += 2;
        continue;
      }
      if ('+-*/%(){}[];,<>=!&|^~?:.'.indexOf(c) >= 0) {
        this.tokens.push({ type: 'op', value: c, line: this.line });
        this.i++;
        continue;
      }

      this.error('未知字符“' + c + '”',
        'C2018',
        '多半是中文输入法打出来的标点（；，（）“”）或者全角空格。切到英文输入再打一遍。');
    }
    this.tokens.push({ type: 'eof', value: '<结束>', line: this.line });
    return this.tokens;
  };

  Lexer.prototype.readEscape = function () {
    // 调用时 this.i 指向反斜杠
    var s = this.src;
    this.i++;
    var e = s[this.i];
    this.i++;
    switch (e) {
      case 'n': return '\n';
      case 't': return '\t';
      case 'r': return '\r';
      case '0': return '\0';
      case '\\': return '\\';
      case "'": return "'";
      case '"': return '"';
      case 'a': return '\x07';
      case 'b': return '\b';
      case 'f': return '\f';
      case 'v': return '\v';
      default: return e;
    }
  };

  /* ============================ 语法分析 ============================ */

  var TYPE_WORDS = {
    int: 1, char: 1, double: 1, float: 1, void: 1, long: 1, short: 1,
    unsigned: 1, signed: 1, const: 1
  };

  function Parser(tokens) {
    this.t = tokens;
    this.p = 0;
    this.lint = [];      // C89 相关问题
    this.structs = {};   // 结构体名 -> {name, fields:[{name,type}]}
    this.typedefs = { FILE: { base: 'void', tag: null } };  // 头文件里的 FILE 当类型用
    this.enums = {};     // 枚举常量名 -> 值
    this.anonCount = 0;
    this.funcDefs = {};  // 已经定义过主体的函数名（查 C2084）
  }

  Parser.prototype.peek = function (k) { return this.t[this.p + (k || 0)]; };
  Parser.prototype.line = function () { return this.t[this.p].line; };

  Parser.prototype.error = function (msg, code, hint) {
    var tok = this.t[this.p];
    throw {
      cError: msg + '（卡在 "' + tok.value + '"）',
      line: tok.line,
      phase: '语法',
      code: code || '',
      hint: hint || ''
    };
  };

  Parser.prototype.at = function (v) {
    var tok = this.t[this.p];
    return (tok.type === 'op' || tok.type === 'kw') && tok.value === v;
  };

  Parser.prototype.eat = function (v) {
    if (this.at(v)) { this.p++; return true; }
    return false;
  };

  Parser.prototype.expect = function (v) {
    if (!this.at(v)) {
      if (v === ';') {
        this.error('语法错误: 缺少“;”', 'C2143',
          '上一行末尾少了分号。注意：报的行号常常是"下一行"，因为编译器读到下一行才发现上一句没结束。');
      }
      this.error('这里应该是 "' + v + '"', 'C2059', '括号或符号没配对，从这一行往上找最近的一个开括号。');
    }
    this.p++;
  };

  Parser.prototype.isTypeStart = function () {
    var tok = this.t[this.p];
    if (tok.type === 'id') return !!(this.typedefs && this.typedefs[tok.value]);
    if (tok.type !== 'kw') return false;
    return TYPE_WORDS[tok.value] === 1 || tok.value === 'struct' || tok.value === 'enum';
  };

  // 解析类型说明符，返回 {base, ptr, dims}
  Parser.prototype.parseType = function () {
    /* typedef 出来的别名 */
    if (this.peek().type === 'id' && this.typedefs && this.typedefs[this.peek().value]) {
      var al = this.typedefs[this.peek().value];
      this.p++;
      return { base: al.base, tag: al.tag, ptr: 0, dims: [] };
    }

    /* struct 类型：struct 名字 / struct 名字 { ... } / struct { ... } */
    if (this.at('struct')) {
      this.p++;
      var tag = null;
      if (this.peek().type === 'id') { tag = this.peek().value; this.p++; }
      if (this.at('{')) {
        var def = this.parseFields(tag);
        this.structs[def.name] = def;
        return { base: 'struct', tag: def.name, ptr: 0, dims: [] };
      }
      if (!tag) this.error('struct 后面要写名字，或者直接跟 { }');
      return { base: 'struct', tag: tag, ptr: 0, dims: [] };
    }

    /* enum 类型：常量直接登记，类型当 int 用 */
    if (this.at('enum')) {
      this.p++;
      if (this.peek().type === 'id') this.p++;
      if (this.at('{')) {
        this.p++;
        var val = 0;
        while (!this.at('}')) {
          var nm = this.peek().value;
          if (this.peek().type !== 'id') this.error('枚举元素名');
          this.p++;
          if (this.eat('=')) {
            var e0 = this.parseAssign();
            if (e0.k === 'num') val = e0.v;
          }
          this.enums[nm] = val;
          val++;
          if (!this.eat(',')) break;
        }
        this.expect('}');
      }
      return { base: 'int', ptr: 0, dims: [] };
    }

    var base = null;
    var sawLong = 0;
    var sawSign = false;
    var sawShort = false;
    var sawFloat = false;
    while (this.isTypeStart()) {
      var w = this.t[this.p].value;
      this.p++;
      if (w === 'long') { sawLong++; continue; }
      if (w === 'short') { sawShort = true; continue; }
      if (w === 'unsigned' || w === 'signed' || w === 'const') { sawSign = true; continue; }
      if (w === 'float') { base = 'double'; sawFloat = true; continue; }
      if (base === null) base = w;
    }
    if (!base) {
      if (sawSign || sawLong > 0 || sawShort || sawFloat) base = 'int';
      else this.error('这里应该有一个类型（int / char / double / void）');
    }
    if (sawLong >= 2) {
      this.lint.push({ line: this.line(), text: 'long long 是 C99 的，VC2010 的 C 模式要写 __int64。' });
    }
    var ty = { base: base, ptr: 0, dims: [], sawShort: sawShort, sawFloat: sawFloat };
    if (sawLong >= 1 && base === 'int') ty.isLong = true;
    if (sawShort) ty.isShort = true;
    if (sawFloat) ty.isFloat = true;
    return ty;
  };

  /* 解析结构体成员列表 */
  Parser.prototype.parseFields = function (tag) {
    this.expect('{');
    var fields = [];
    if (!tag) { this.anonCount++; tag = 'anon' + this.anonCount; }
    while (!this.at('}')) {
      var t = this.parseType();
      while (this.at('*')) { this.p++; t.ptr++; }
      while (true) {
        if (this.peek().type !== 'id') this.error('结构体成员名');
        var nm = this.peek().value;
        this.p++;
        var dims = [];
        while (this.at('[')) {
          this.p++;
          var sz = this.parseAssign();
          this.expect(']');
          dims.push(constEval(sz, this.enums));
        }
        fields.push({ name: nm, type: { base: t.base, tag: t.tag, ptr: t.ptr, dims: dims } });
        if (!this.eat(',')) break;
      }
      this.expect(';');
    }
    this.expect('}');
    return { name: tag, fields: fields };
  };

  Parser.prototype.parseProgram = function () {
    var decls = [];
    while (this.t[this.p].type !== 'eof') {
      decls.push(this.parseTopLevel());
    }
    if (!this.funcDefs.main) {
      throw {
        cError: '无法解析的外部符号 _main，该符号在函数 ___tmainCRTStartup 中被引用（LNK2019）',
        line: 1, phase: '链接', code: 'LNK2019',
        hint: '没有 main 函数，程序不知道从哪儿开始跑。检查是不是拼成了 mian，或者根本没写 main。'
      };
    }
    return { k: 'program', decls: decls };
  };

  Parser.prototype.parseTopLevel = function () {
    var line = this.line();
    if (this.at('union')) {
      this.error('共用体（union）暂不支持，第 9 章里是选学内容');
    }
    if (this.at('typedef')) {
      this.p++;
      var ty0 = this.parseType();
      if (this.peek().type !== 'id') this.error('typedef 后面要写新的类型名');
      var alias = this.peek().value;
      this.p++;
      if (ty0.base === 'struct') this.structs[alias] = this.structs[ty0.tag];
      this.typedefs[alias] = { base: ty0.base, tag: ty0.tag };
      this.expect(';');
      return { k: 'nop', line: line };
    }
    if (this.at('struct') || this.at('enum')) {
      var ty1 = this.parseType();
      if (this.at(';')) { this.p++; return { k: 'nop', line: line }; }
      var tok0 = this.peek();
      if (tok0.type !== 'id') this.error('这里应该是变量名');
      this.p++;
      var d0 = this.parseDeclarators(ty1, tok0.value, line);
      this.expect(';');
      return { k: 'gvar', decls: d0, line: line };
    }
    // C89 允许省略返回类型，默认 int。考试资料里几乎全是 `main()` / `fun()` 这种写法。
    var type;
    if (!this.isTypeStart() && this.peek().type === 'id' && this.peek(1).value === '(') {
      type = { base: 'int', ptr: 0, dims: [], implicit: true };
    } else {
      type = this.parseType();
    }

    // 多个指针
    while (this.at('*')) {
      this.p++;
      type.ptr++;
    }

    var tok = this.peek();
    if (tok.type !== 'id') this.error('这里应该是函数名或变量名');
    var name = tok.value;
    this.p++;

    // 函数
    if (this.at('(')) {
      this.p++;
      var params = this.parseParams();
      if (this.at(';')) {
        this.p++;
        return { k: 'proto', name: name, type: type, params: params, line: line };
      }
      if (!this.at('{')) this.error('函数 ' + name + ' 后面应该是 {');
      if (this.funcDefs[name]) {
        this.error('函数“' + name + '”已有主体', 'C2084',
          '同一个函数写了两遍实现。要么删掉一个，要么改名——注意 C 里声明可以重复，但实现只能有一份。');
      }
      this.funcDefs[name] = true;
      var body = this.parseBlock();
      return { k: 'func', name: name, type: type, params: params, body: body, line: line };
    }

    // 全局变量
    var decls = this.parseDeclarators(type, name, line);
    this.expect(';');
    return { k: 'gvar', decls: decls, line: line };
  };

  Parser.prototype.parseParams = function () {
    var params = [];
    if (this.at('void') && this.peek(1).value === ')') {
      this.p += 2;
      return params;
    }
    if (this.at(')')) { this.p++; return params; }
    while (true) {
      var line = this.line();
      var type = this.parseType();
      while (this.at('*')) { this.p++; type.ptr++; }

      // 指向数组的指针形参：int (*a)[N]。矩阵题的标准写法，
      // 运行时靠实参自己带的 dims 走索引，所以这里只要把声明解析掉。
      if (this.at('(') && this.t[this.p + 1] && this.t[this.p + 1].value === '*') {
        this.p += 2;
        var nm2 = null;
        if (this.peek().type === 'id') { nm2 = this.peek().value; this.p++; }
        while (this.at('*')) { this.p++; type.ptr++; }
        this.expect(')');
        if (this.at('[')) {
          this.p++;
          if (!this.at(']')) this.parseExpr();
          this.expect(']');
        }
        type.ptr++;
        params.push({ name: nm2, type: type, line: line });
        if (this.eat(',')) continue;
        break;
      }

      var name = null;
      if (this.peek().type === 'id') { name = this.peek().value; this.p++; }
      // 数组形参：int a[] 或 int a[10]，都退化成指针
      if (this.at('[')) {
        while (this.at('[')) {
          this.p++;
          if (!this.at(']')) this.parseExpr();
          this.expect(']');
        }
        type.ptr++;
        type.paramArray = true;
      }
      params.push({ name: name, type: type, line: line });
      if (this.eat(',')) continue;
      break;
    }
    this.expect(')');
    return params;
  };

  // 已经读到第一个变量名，继续读逗号分隔的其余声明
  Parser.prototype.parseDeclarators = function (baseType, firstName, line) {
    var out = [];
    var name = firstName;
    var type = baseType;
    while (true) {
      var dims = [];
      while (this.at('[')) {
        var l2 = this.line();
        this.p++;
        if (this.at(']')) {
          dims.push(null);          // 由初始化列表推断
          this.expect(']');
        } else {
          var sizeExpr = this.parseAssign();
          this.expect(']');
          if (sizeExpr.k !== 'num') {
            this.lint.push({ line: l2, text: '数组长度必须是常量，变长数组（VLA）是 C99 的，VC2010 不支持。' });
          }
          dims.push(constEval(sizeExpr, this.enums));
        }
      }
      var init = null;
      if (this.eat('=')) {
        init = this.parseInitializer();
      }
      out.push({
        name: name,
        type: { base: type.base, tag: type.tag, ptr: type.ptr, dims: dims },
        init: init, line: line
      });

      if (!this.eat(',')) break;
      // 新变量可以带自己的星号：星号只作用于本个声明符，不能从上一个继承
      // （int *a, b; 里 b 是 int，不是指针）
      var t2 = { base: baseType.base, tag: baseType.tag, ptr: 0, dims: [] };
      while (this.at('*')) { this.p++; t2.ptr++; }
      name = this.peek().value;
      if (this.peek().type !== 'id') this.error('逗号后面应该是变量名');
      this.p++;
      type = t2;
      line = this.line();
    }
    return out;
  };

  Parser.prototype.parseInitializer = function () {
    if (this.at('{')) return this.parseInitList();
    return this.parseAssign();
  };

  Parser.prototype.parseInitList = function () {
    this.expect('{');
    var items = [];
    while (!this.at('}')) {
      if (this.at('{')) items.push(this.parseInitList());
      else items.push(this.parseAssign());
      if (!this.eat(',')) break;
    }
    this.expect('}');
    return { k: 'initList', items: items };
  };

  Parser.prototype.parseBlock = function () {
    var line = this.line();
    this.expect('{');
    var stmts = [];
    var sawStatement = false;
    while (!this.at('}')) {
      if (this.t[this.p].type === 'eof') this.error('语法错误: 文件在扫描到匹配的“}”前结束',
        'C2059', '少了一个右大括号 }。缩进对齐着数一遍最外层的大括号。');
      var isDecl = this.at('static') || (this.isTypeStart() && !this.looksLikeCastOrExpr());
      if (isDecl) {
        if (sawStatement) {
          this.lint.push({
            line: this.line(),
            text: '变量声明写在了语句后面。VC2010 会报 error C2275 —— C89 要求声明全部放在块的开头。'
          });
        }
        stmts.push(this.parseLocalDecl());
      } else {
        sawStatement = true;
        stmts.push(this.parseStatement());
      }
    }
    this.expect('}');
    return { k: 'block', stmts: stmts, line: line };
  };

  // 区分 "int x;" 和 "(int)x" 这类：简单起见，类型词开头就当声明
  Parser.prototype.looksLikeCastOrExpr = function () { return false; };

  Parser.prototype.parseLocalDecl = function () {
    var line = this.line();
    var isStatic = this.eat('static');
    var type = this.parseType();
    while (this.at('*')) { this.p++; type.ptr++; }
    var tok = this.peek();
    if (tok.type !== 'id') this.error('这里应该是变量名');
    this.p++;
    var decls = this.parseDeclarators(type, tok.value, line);
    this.expect(';');
    return { k: 'decl', decls: decls, isStatic: isStatic, line: line };
  };

  Parser.prototype.parseStatement = function () {
    var line = this.line();
    var tok = this.peek();

    if (this.at('{')) return this.parseBlock();

    if (this.at(';')) { this.p++; return { k: 'empty', line: line }; }

    if (tok.type === 'kw') {
      switch (tok.value) {
        case 'else': {
          this.error('非法的 else', 'C2181',
            '这个 else 前面没有配对的 if。多半是上面的 if 后面多写了一个分号，把 if 和 else 拆开了。');
          break;
        }
        case 'if': {
          this.p++;
          this.expect('(');
          var cond = this.parseExpr();
          this.expect(')');
          var then = this.parseStatement();
          var els = null;
          if (this.eat('else')) els = this.parseStatement();
          return { k: 'if', cond: cond, then: then, els: els, line: line };
        }
        case 'while': {
          this.p++;
          this.expect('(');
          var c2 = this.parseExpr();
          this.expect(')');
          return { k: 'while', cond: c2, body: this.parseStatement(), line: line };
        }
        case 'do': {
          this.p++;
          var body = this.parseStatement();
          this.expect('while');
          this.expect('(');
          var c3 = this.parseExpr();
          this.expect(')');
          this.expect(';');
          return { k: 'dowhile', cond: c3, body: body, line: line };
        }
        case 'for': {
          this.p++;
          this.expect('(');
          var init = null;
          var declMode = false;
          if (this.isTypeStart()) {
            // for (int i = 0; ...) 是 C99 写法
            this.lint.push({ line: line, text: 'for 里面声明变量是 C99 写法，VC2010 会报 error C2143。改成在 for 前面写 int i;' });
            declMode = true;
            var t4 = this.parseType();
            var nm = this.peek().value;
            this.p++;
            var ds = this.parseDeclarators(t4, nm, line);
            init = { k: 'decl', decls: ds, line: line };
          } else if (!this.at(';')) {
            init = this.parseExpr();
          }
          this.expect(';');
          var cond2 = this.at(';') ? null : this.parseExpr();
          this.expect(';');
          var step = this.at(')') ? null : this.parseExpr();
          this.expect(')');
          var body2 = this.parseStatement();
          return { k: 'for', init: init, cond: cond2, step: step, body: body2, line: line };
        }
        case 'switch': {
          this.p++;
          this.expect('(');
          var sub = this.parseExpr();
          this.expect(')');
          return this.parseSwitchBody(sub, line);
        }
        case 'return': {
          this.p++;
          var val = null;
          if (!this.at(';')) val = this.parseExpr();
          this.expect(';');
          return { k: 'return', value: val, line: line };
        }
        case 'break': this.p++; this.expect(';'); return { k: 'break', line: line };
        case 'continue': this.p++; this.expect(';'); return { k: 'continue', line: line };
        case 'case':
        case 'default':
          this.error('case / default 只能写在 switch 里面');
          break;
        case 'goto':
          this.error('本模拟器暂不支持 goto（别用 goto，用循环和函数）');
          break;
      }
    }

    var e = this.parseExpr();
    this.expect(';');
    return { k: 'expr', expr: e, line: line };
  };

  Parser.prototype.parseSwitchBody = function (sub, line) {
    this.expect('{');
    var cases = [];        // {value: number|null(default), stmts: []}
    var cur = null;
    while (!this.at('}')) {
      if (this.at('case')) {
        this.p++;
        var ce = this.parseAssign();
        if (ce.k !== 'num' && ce.k !== 'char') {
          this.error('case 后面必须是整数常量');
        }
        this.expect(':');
        cur = { value: ce.k === 'num' ? ce.v : ce.v, stmts: [], line: this.line() };
        cases.push(cur);
        continue;
      }
      if (this.at('default')) {
        this.p++;
        this.expect(':');
        cur = { value: null, stmts: [], line: this.line() };
        cases.push(cur);
        continue;
      }
      if (!cur) this.error('switch 里第一条语句之前必须有 case 或 default');
      if (this.isTypeStart()) cur.stmts.push(this.parseLocalDecl());
      else cur.stmts.push(this.parseStatement());
    }
    this.expect('}');
    return { k: 'switch', sub: sub, cases: cases, line: line };
  };

  /* -------- 表达式 -------- */

  Parser.prototype.parseExpr = function () {
    // 逗号表达式
    var e = this.parseAssign();
    while (this.at(',')) {
      this.p++;
      var r = this.parseAssign();
      e = { k: 'comma', l: e, r: r, line: e.line };
    }
    return e;
  };

  Parser.prototype.parseAssign = function () {
    var left = this.parseTernary();
    var ops = ['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='];
    var tok = this.peek();
    if (tok.type === 'op' && ops.indexOf(tok.value) >= 0) {
      var LV = ['id', 'index', 'un', 'member', 'paren'];
      if (tok.value === '=' && LV.indexOf(left.k) < 0) {
        this.error('“=” : 左操作数必须为左值', 'C2106',
          '等号左边必须是能“装东西”的变量、数组元素或 *p，不能是数字、表达式或者函数名。');
      }
      this.p++;
      var right = this.parseAssign();     // 右结合
      return { k: 'assign', op: tok.value, l: left, r: right, line: tok.line };
    }
    return left;
  };

  Parser.prototype.parseTernary = function () {
    var cond = this.parseBin(0);
    if (this.at('?')) {
      var line = this.line();
      this.p++;
      var a = this.parseExpr();
      this.expect(':');
      var b = this.parseAssign();
      return { k: 'cond', c: cond, a: a, b: b, line: line };
    }
    return cond;
  };

  var BIN_LEVELS = [
    ['||'],
    ['&&'],
    ['|'],
    ['^'],
    ['&'],
    ['==', '!='],
    ['<', '>', '<=', '>='],
    ['<<', '>>'],
    ['+', '-'],
    ['*', '/', '%']
  ];

  Parser.prototype.parseBin = function (level) {
    if (level >= BIN_LEVELS.length) return this.parseUnary();
    var left = this.parseBin(level + 1);
    while (true) {
      var tok = this.peek();
      if (tok.type === 'op' && BIN_LEVELS[level].indexOf(tok.value) >= 0) {
        this.p++;
        var right = this.parseBin(level + 1);
        left = { k: 'bin', op: tok.value, l: left, r: right, line: tok.line };
      } else {
        break;
      }
    }
    return left;
  };

  Parser.prototype.parseUnary = function () {
    var tok = this.peek();
    var line = tok.line;

    if (tok.type === 'op') {
      if (tok.value === '!') { this.p++; return { k: 'un', op: '!', e: this.parseUnary(), line: line }; }
      if (tok.value === '-') { this.p++; return { k: 'un', op: '-', e: this.parseUnary(), line: line }; }
      if (tok.value === '+') { this.p++; return { k: 'un', op: '+', e: this.parseUnary(), line: line }; }
      if (tok.value === '~') { this.p++; return { k: 'un', op: '~', e: this.parseUnary(), line: line }; }
      if (tok.value === '*') { this.p++; return { k: 'un', op: '*', e: this.parseUnary(), line: line }; }
      if (tok.value === '&') { this.p++; return { k: 'un', op: '&', e: this.parseUnary(), line: line }; }
      if (tok.value === '++') { this.p++; return { k: 'un', op: 'pre++', e: this.parseUnary(), line: line }; }
      if (tok.value === '--') { this.p++; return { k: 'un', op: 'pre--', e: this.parseUnary(), line: line }; }
      if (tok.value === '(') {
        // 可能是强制类型转换
        if (this.looksLikeTypeCast()) {
          this.p++;
          var ty = this.parseType();
          while (this.at('*')) { this.p++; ty.ptr++; }
          this.expect(')');
          return { k: 'cast', type: ty, e: this.parseUnary(), line: line };
        }
      }
    }

    if (tok.type === 'kw' && tok.value === 'sizeof') {
      this.p++;
      if (this.at('(') && this.looksLikeTypeCast()) {
        this.p++;
        var ty2 = this.parseType();
        while (this.at('*')) { this.p++; ty2.ptr++; }
        this.expect(')');
        return { k: 'sizeofType', type: ty2, line: line };
      }
      var inner = this.parseUnary();
      return { k: 'sizeof', e: inner, line: line };
    }

    return this.parsePostfix();
  };

  // 判断 '(' 后面是不是类型名：是的话就是强制转换
  Parser.prototype.looksLikeTypeCast = function () {
    // 当前在 '('
    var n1 = this.peek(1);
    if (!n1) return false;
    if (n1.type === 'kw') {
      return TYPE_WORDS[n1.value] === 1 || n1.value === 'struct' || n1.value === 'enum';
    }
    if (n1.type === 'id' && this.typedefs && this.typedefs[n1.value]) return true;
    return false;
  };

  Parser.prototype.parsePostfix = function () {
    var e = this.parsePrimary();
    while (true) {
      if (this.at('[')) {
        var line = this.line();
        this.p++;
        var idx = this.parseExpr();
        this.expect(']');
        e = { k: 'index', arr: e, idx: idx, line: line };
        continue;
      }
      if (this.at('(')) {
        var line2 = this.line();
        this.p++;
        var args = [];
        if (!this.at(')')) {
          while (true) {
            args.push(this.parseAssign());
            if (!this.eat(',')) break;
          }
        }
        this.expect(')');
        e = { k: 'call', callee: e, args: args, line: line2 };
        continue;
      }
      if (this.at('++')) {
        var line3 = this.line();
        this.p++;
        e = { k: 'post', op: 'post++', e: e, line: line3 };
        continue;
      }
      if (this.at('--')) {
        var line4 = this.line();
        this.p++;
        e = { k: 'post', op: 'post--', e: e, line: line4 };
        continue;
      }
      if (this.at('.') || this.at('->')) {
        var arrow = this.at('->');
        var l5 = this.line();
        this.p++;
        if (this.peek().type !== 'id') this.error('成员名');
        var mname = this.peek().value;
        this.p++;
        e = { k: 'member', obj: e, name: mname, arrow: arrow, line: l5 };
        continue;
      }
      break;
    }
    return e;
  };

  Parser.prototype.parsePrimary = function () {
    var tok = this.peek();
    var line = tok.line;

    if (tok.type === 'num') { this.p++; return { k: 'num', v: tok.value | 0, line: line }; }
    if (tok.type === 'dnum') { this.p++; return { k: 'dbl', v: tok.value, line: line }; }
    if (tok.type === 'char') { this.p++; return { k: 'num', v: tok.value, isChar: true, line: line }; }
    if (tok.type === 'str') {
      this.p++;
      // 相邻字符串自动拼接（C89 允许）
      var s = tok.value;
      while (this.peek().type === 'str') {
        s += this.peek().value;
        this.p++;
      }
      return { k: 'str', v: s, line: line };
    }
    if (tok.type === 'id') {
      this.p++;
      return { k: 'id', name: tok.value, line: line };
    }
    if (this.at('(')) {
      this.p++;
      var e = this.parseExpr();
      this.expect(')');
      return { k: 'paren', e: e, line: line };
    }
    if (tok.type === 'kw' && TYPE_WORDS[tok.value]) {
      this.error('这里出现了类型名 ' + tok.value + '，像是漏了括号或者把声明写错了位置');
    }
    this.error('这里应该是一个值（数字、变量名、函数调用或括号表达式）');
  };

  /* ============================ 对外接口 ============================ */

  root.MiniC = {
    Lexer: Lexer,
    Parser: Parser,
    KEYWORDS: KEYWORDS,
    TYPE_WORDS: TYPE_WORDS
  };

  var MiniC = root.MiniC;
  /* ============================ 预处理 ============================ */
  /* 只处理三种：#include（记录下来，函数库里已备好）、#define（简单对象宏）、
     以及把其他 # 开头的行报成"不支持"但继续跑。 */

  function preprocess(src) {
    var lines = src.split('\n');
    var out = [];
    var macros = {};
    var includes = [];
    var notes = [];

    for (var i = 0; i < lines.length; i++) {
      var raw = lines[i];
      var m = /^\s*#\s*(\w+)(.*)$/.exec(raw);
      if (!m) { out.push(raw); continue; }
      var dir = m[1];
      var rest = m[2].trim();

      if (dir === 'include') {
        var h = /^[<"]([^>"]+)[>"]$/.exec(rest);
        if (h) includes.push(h[1]);
        out.push('');               // 保留行号
        continue;
      }
      if (dir === 'define') {
        var d = /^([A-Za-z_]\w*)\s*(.*)$/.exec(rest);
        if (!d) { out.push(''); continue; }
        if (d[1] && rest.indexOf('(') === d[1].length) {
          notes.push({ line: i + 1, text: '带参数的宏（#define ' + d[1] + '(x)）本模拟器不支持，请用真编译器或改成函数。' });
          out.push('');
          continue;
        }
        macros[d[1]] = d[2].replace(/\s*\/\/.*$/, '').trim();
        out.push('');
        continue;
      }
      if (dir === 'pragma' || dir === 'ifndef' || dir === 'endif' || dir === 'ifdef') {
        out.push('');
        continue;
      }
      notes.push({ line: i + 1, text: '预处理指令 #' + dir + ' 本模拟器不处理，已跳过。' });
      out.push('');
    }

    var body = out.join('\n');

    // 简单对象宏：做一次全词替换（不含字符串内部，够用）
    var names = Object.keys(macros);
    if (names.length) {
      names.forEach(function (n) {
        var re = new RegExp('\\b' + n + '\\b', 'g');
        body = body.replace(re, '(' + macros[n] + ')');
      });
    }

    return { src: body, includes: includes, macros: macros, notes: notes };
  }

  /* ============================ 运行时 ============================ */

  var SIZES = { int: 4, char: 1, double: 8, void: 1 };

  /* ---------- 结构体布局 ----------
     把结构体展平成一串连续的格子：int 1 格、char 1 格、double 1 格、
     成员数组 n 格。成员访问 = 数组下标 + 偏移量，这样指针、数组都不用另起一套。 */

  function cellSizeOf(type, types) {
    if (type.ptr > 0) return 1;
    if (type.dims && type.dims.length) {
      var n = 1;
      for (var i = 0; i < type.dims.length; i++) n *= (type.dims[i] || 1);
      return n * cellSizeOf({ base: type.base, tag: type.tag, ptr: 0, dims: [] }, types);
    }
    if (type.base === 'struct') {
      var def = types[type.tag];
      if (!def) throw CErr('结构体 ' + type.tag + ' 没有定义过', 0);
      return layoutOf(def, types).size;
    }
    return 1;
  }

  function layoutOf(def, types) {
    if (def._layout) return def._layout;
    var off = 0;
    var fields = [];
    def._layout = { size: 0, fields: fields };
    for (var i = 0; i < def.fields.length; i++) {
      var f = def.fields[i];
      var n = cellSizeOf(f.type, types);
      fields.push({ name: f.name, type: f.type, offset: off, cells: n });
      off += n;
    }
    def._layout.size = off;
    return def._layout;
  }

  // 真实的字节数（给 sizeof 用；不做内存对齐，教材例子用不到）
  function byteSizeOf(type, types) {
    if (type.ptr > 0) return 4;
    if (type.dims && type.dims.length) {
      var n = 1;
      for (var i = 0; i < type.dims.length; i++) n *= (type.dims[i] || 1);
      return n * byteSizeOf({ base: type.base, tag: type.tag, ptr: 0, dims: [] }, types);
    }
    if (type.base === 'struct') {
      var lay = layoutOf(types[type.tag], types);
      var sum = 0;
      for (var k = 0; k < lay.fields.length; k++) sum += byteSizeOf(lay.fields[k].type, types);
      return sum;
    }
    if (type.base === 'char') return 1;
    if (type.base === 'double') return 8;
    return 4;
  }

  function typeSize(ty) {
    if (ty.ptr > 0) return 4;                 // VC2010 Win32 指针 4 字节
    if (ty.dims && ty.dims.length) {
      var n = 1;
      for (var i = 0; i < ty.dims.length; i++) n *= (ty.dims[i] || 0);
      return n * typeSize({ base: ty.base, ptr: 0, dims: [], isShort: ty.isShort, isFloat: ty.isFloat });
    }
    if (ty.isShort) return 2;
    if (ty.isFloat) return 4;
    return SIZES[ty.base] || 4;
  }

  function typeName(ty) {
    var s = ty.base;
    if (ty.ptr > 0) s += new Array(ty.ptr + 1).join('*');
    if (ty.dims && ty.dims.length) s += '[' + ty.dims.join('][') + ']';
    return s;
  }

  function isPtr(ty) { return ty.ptr > 0; }

  // 值：int/char → JS number；double → {d:n}；指针 → {p:{arr,idx,dims}|null}
  function mkDbl(n) { return { d: n }; }
  function mkPtr(arr, idx, dims) { return { p: { arr: arr, idx: idx, dims: dims || [] } }; }
  function nullPtr() { return { p: null }; }

  function isDblVal(v) { return v !== null && typeof v === 'object' && v.d !== undefined; }
  function isPtrVal(v) { return v !== null && typeof v === 'object' && v.hasOwnProperty('p'); }

  /* 数组维度里的常量表达式：数字、括号、宏展开后的 (4)、2*3、(M)*(N) 等。
     以前只认裸数字，`#define N 4` + `int a[M][N]` 会被算成 0 个元素。 */
  function constEval(node, enums) {
    if (!node) return 0;
    if (node.k === 'num') return node.v;
    if (node.k === 'paren') return constEval(node.e, enums);
    if (node.k === 'un') {
      var a = constEval(node.e, enums);
      if (node.op === '-') return -a;
      if (node.op === '~') return ~a;
      if (node.op === '!') return a ? 0 : 1;
      return a;
    }
    if (node.k === 'bin') {
      var l = constEval(node.l, enums), r = constEval(node.r, enums);
      switch (node.op) {
        case '+': return l + r;
        case '-': return l - r;
        case '*': return l * r;
        case '/': return r ? Math.trunc(l / r) : 0;
        case '%': return r ? l % r : 0;
        case '<<': return l << r;
        case '>>': return l >> r;
      }
      return 0;
    }
    if (node.k === 'id' && enums && enums[node.name] !== undefined) return enums[node.name];
    return 0;
  }

  function prodDims(dims) {
    var n = 1;
    for (var i = 0; i < dims.length; i++) n *= dims[i];
    return n;
  }

  function CErr(msg, line, code, hint) {
    return { cError: msg, line: line, phase: '运行', code: code || '', hint: hint || '' };
  }

  function Interpreter() {
    this.out = [];
    this.warnings = [];
    this.steps = 0;
    this.maxSteps = 3000000;
    this.input = '';
    this.inputPos = 0;
    this.globals = { vars: Object.create(null), parent: null };
    this.funcs = Object.create(null);
    this.protos = Object.create(null);
    this.strCache = new Map();
    this.staticStore = Object.create(null);
    this.types = {};          // 结构体定义（由 Parser 传进来）
    this.tracing = false;
    this.trace = [];
    this.traceLimit = 20000;
    this.callStack = [];
    this.curFn = 'main';
    this.warned = Object.create(null);
  }

  Interpreter.prototype.write = function (s) { this.out.push(s); };

  Interpreter.prototype.collectFiles = function () {
    var out = [];
    if (this.files) {
      for (var name in this.files) {
        out.push({ name: name, content: this.files[name].content });
      }
    }
    return out;
  };

  Interpreter.prototype.warn = function (text, line, key) {
    var k = key || text;
    if (this.warned[k]) return;
    this.warned[k] = 1;
    this.warnings.push({ line: line, text: text });
  };

  Interpreter.prototype.tick = function (line) {
    this.steps++;
    if (this.steps > this.maxSteps) {
      throw CErr('程序跑了 ' + this.maxSteps + ' 步还没结束，大概率是死循环。检查 while / for 的条件和自增。', line);
    }
  };

  /* ---------- 存储 ---------- */

  // 标量：{kind:'cell', type, cell:{v}}
  // 数组：{kind:'arr', elemType, dims:[..], cells:[{v}...], name}
  Interpreter.prototype.mkCell = function (base) {
    return { kind: 'cell', type: base, cell: { v: 0 } };
  };

  Interpreter.prototype.mkStruct = function (type, count, name) {
    var def = this.types[type.tag];
    if (!def) throw CErr('结构体 ' + type.tag + ' 没有定义过', 0);
    var lay = layoutOf(def, this.types);
    var total = lay.size * count;
    var cells = [];
    for (var i = 0; i < total; i++) cells.push({ v: 0 });
    return {
      kind: 'struct', info: def, layout: lay, count: count,
      cells: cells, dims: (type.dims || []).slice(), name: name, _views: {}
    };
  };

  // 成员数组（比如 name[20]）在结构体里是连续的几格，做一个共享格子的视图
  Interpreter.prototype.fieldView = function (st, off, field) {
    var key = off + ':' + field.name;
    if (!st._views[key]) {
      var n = cellSizeOf(field.type, this.types);
      st._views[key] = {
        kind: 'arr', elemType: field.type.base, dims: field.type.dims.slice(),
        cells: st.cells.slice(off, off + n), name: (st.name || '') + '.' + field.name
      };
    }
    return st._views[key];
  };

  Interpreter.prototype.copyStructCells = function (dstSt, dstIdx, srcSt, srcIdx, line) {
    if (dstSt.layout.size !== srcSt.layout.size) {
      throw CErr('两个结构体类型不一样，不能整体赋值', line);
    }
    for (var i = 0; i < dstSt.layout.size; i++) {
      dstSt.cells[dstIdx + i].v = srcSt.cells[srcIdx + i].v;
    }
  };

  Interpreter.prototype.structOf = function (node, env) {
    if (node.k === 'paren') return this.structOf(node.e, env);
    if (node.k === 'id') {
      var b = this.lookup(node.name, env, node.line);
      if (b.storage && b.storage.kind === 'struct') return { st: b.storage, idx: 0 };
      throw CErr('"' + node.name + '" 不是结构体变量', node.line);
    }
    if (node.k === 'index' || (node.k === 'un' && node.op === '*')) {
      var pv = this.evalExpr(node, env);
      if (pv && pv.s) return { st: pv.s, idx: pv.idx };          // (*p) 这类已经是结构体值
      if (isPtrVal(pv) && pv.p && pv.p.arr && pv.p.arr.kind === 'struct') {
        return { st: pv.p.arr, idx: pv.p.idx };
      }
      throw CErr('这里需要一个结构体', node.line);
    }
    if (node.k === 'member') {
      var m = this.memberRef(node, env);
      if (m.field.type.base === 'struct') {
        return { st: m.st, idx: m.off };
      }
      throw CErr('嵌套结构体暂不支持', node.line);
    }
    throw CErr('这里需要一个结构体变量', node.line);
  };

  Interpreter.prototype.memberRef = function (node, env) {
    var st, base;
    if (node.arrow) {
      var pv = this.evalExpr(node.obj, env);
      if (!isPtrVal(pv)) throw CErr('-> 左边必须是结构体指针', node.line);
      if (!pv.p) throw CErr('对空指针用 -> 会让程序崩溃', node.line);
      if (!pv.p.arr || pv.p.arr.kind !== 'struct') throw CErr('-> 左边必须是指向结构体的指针', node.line);
      st = pv.p.arr;
      base = pv.p.idx;
    } else {
      var r = this.structOf(node.obj, env);
      st = r.st;
      base = r.idx;
    }
    var f = null;
    for (var i = 0; i < st.layout.fields.length; i++) {
      if (st.layout.fields[i].name === node.name) { f = st.layout.fields[i]; break; }
    }
    if (!f) {
      throw CErr('结构体 ' + st.info.name + ' 里没有成员 "' + node.name + '"', node.line);
    }
    return { st: st, off: base + f.offset, field: f };
  };

  Interpreter.prototype.mkArray = function (type, dims, name) {
    var total = prodDims(dims);
    var cells = [];
    for (var i = 0; i < total; i++) cells.push({ v: 0 });
    return { kind: 'arr', elemType: type.base, dims: dims, cells: cells, name: name };
  };

  Interpreter.prototype.coerceToStore = function (type, v, line) {
    if (type === 'double') {
      if (isDblVal(v)) return v.d;
      if (typeof v === 'number') return v;
      throw CErr('不能把指针存进 double', line);
    }
    if (type === 'char') {
      if (isDblVal(v)) return Math.trunc(v.d);
      if (typeof v === 'number') return v;
      throw CErr('不能把指针存进 char', line);
    }
    // int
    if (typeof v === 'number') return v | 0;
    if (isDblVal(v)) return Math.trunc(v.d) | 0;
    throw CErr('不能把指针存进整数（要存地址请用指针变量）', line);
  };

  Interpreter.prototype.readCell = function (arr, idx, line, what) {
    if (idx < 0 || idx >= arr.cells.length) {
      if (what === 'write') {
        throw CErr('数组越界写！' + (arr.name ? ('"' + arr.name + '"') : '数组') +
          ' 只有 ' + arr.cells.length + ' 个元素，你却访问了第 ' + idx + ' 个。\n' +
          '真实 C 不会拦你，它会去改旁边别人的内存——这正是缓冲区溢出的来源。', line);
      }
      this.warn('读到越界内存：' + (arr.name || '数组') + ' 只有 ' + arr.cells.length +
        ' 个元素，[ ' + idx + ' ] 已经在数组外面。真实 C 读到的是不确定的垃圾值（这里给你 0）。', line, 'oob' + line + ':' + idx);
      return arr.elemType === 'double' ? mkDbl(0) : 0;
    }
    var raw = arr.cells[idx].v;
    return arr.elemType === 'double' ? mkDbl(raw) : raw;
  };

  Interpreter.prototype.writeCell = function (arr, idx, val, line) {
    if (idx < 0 || idx >= arr.cells.length) {
      throw CErr('数组越界写！' + (arr.name ? ('"' + arr.name + '"') : '数组') +
        ' 只有 ' + arr.cells.length + ' 个元素，你却写了第 ' + idx + ' 个。\n' +
        '真实 C 不会拦你，它会覆盖旁边的内存，症状可能出现在完全无关的地方。', line);
    }
    arr.cells[idx].v = this.coerceToStore(arr.elemType, val, line);
  };

  /* ---------- 字符串 ---------- */

  Interpreter.prototype.readCString = function (ptr, line) {
    if (!ptr || !ptr.p) return '(空指针)';
    var p = ptr.p;
    var s = '';
    for (var i = p.idx; i < p.arr.cells.length; i++) {
      var c = p.arr.cells[i].v;
      if (c === 0) break;
      s += String.fromCharCode(c);
    }
    return s;
  };

  Interpreter.prototype.makeCString = function (s, line) {
    var arr = { kind: 'arr', elemType: 'char', dims: [s.length + 1], cells: [], name: '"' + s + '"' };
    for (var i = 0; i < s.length; i++) arr.cells.push({ v: s.charCodeAt(i) });
    arr.cells.push({ v: 0 });
    return mkPtr(arr, 0, []);
  };

  /* ---------- 类型与可寻址性 ---------- */

  Interpreter.prototype.lvalueOf = function (node, env, line) {
    switch (node.k) {
      case 'member': {
        var mm = this.memberRef(node, env);
        if (mm.field.type.ptr > 0) {
          return {
            get: function () { return { p: mm.st.cells[mm.off].v }; },
            set: function (val) {
              if (!isPtrVal(val)) throw CErr('"' + mm.field.name + '" 是指针成员，只能存地址', node.line);
              mm.st.cells[mm.off].v = val.p;
            }
          };
        }
        if (mm.field.type.dims && mm.field.type.dims.length) {
          throw CErr('结构体里的数组成员不能整体赋值（用 strcpy 或逐个元素赋值）', node.line);
        }
        var selfM = this;
        var ft = mm.field.type.base;
        return {
          get: function () {
            var raw2 = mm.st.cells[mm.off].v;
            return ft === 'double' ? mkDbl(raw2) : raw2;
          },
          set: function (val2) {
            mm.st.cells[mm.off].v = selfM.coerceToStore(ft, val2, node.line);
          }
        };
      }
      case 'id': {
        var b = this.lookup(node.name, env, node.line);
        if (b.special) throw CErr('不能给 ' + node.name + ' 赋值', node.line);
        if (b.storage.kind === 'struct') {
          var selfS = this;
          return {
            get: function () { return { s: b.storage, idx: 0 }; },
            set: function (val3) {
              if (!val3 || !val3.s) throw CErr('不能把普通值赋给结构体变量', node.line);
              selfS.copyStructCells(b.storage, 0, val3.s, val3.idx, node.line);
            }
          };
        }
        if (b.storage.kind === 'arr') {
          throw CErr('"' + node.name + '" 是数组，整个数组不能当左值赋值（要逐个元素赋值，或用 strcpy）', node.line);
        }
        var it0 = this;
        return {
          get: function () {
            if (b.storage.kind === 'ptr') return { p: b.storage.ptr };
            return b.storage.type === 'double' ? mkDbl(b.storage.cell.v) : b.storage.cell.v;
          },
          set: function (val) {
            if (b.storage.kind === 'ptr') {
              if (val && val.s) val = mkPtr(val.s, val.idx, []);
              if (!isPtrVal(val)) {
                throw CErr('"' + node.name + '" 是"指针"，只能存地址（&x 或数组名），不能存数字', line);
              }
              b.storage.ptr = val.p;
              return;
            }
            b.storage.cell.v = it0.coerceToStore(b.storage.type, val, line);
          }
        };
      }
      case 'paren':
        return this.lvalueOf(node.e, env, node.line);
      case 'index': {
        var target = this.evalExpr(node.arr, env);
        if (target && target.s) target = mkPtr(target.s, target.idx, []);
        var idxVal = this.evalExpr(node.idx, env);
        if (!isPtrVal(target)) {
          if (typeof target === 'number' && !isPtrVal(target)) {
            throw CErr('对不是数组/指针的东西用了 [ ] 下标', node.line);
          }
          throw CErr('对不是数组/指针的东西用了 [ ] 下标', node.line);
        }
        var res = this.indexPtr(target, idxVal, node.line);
        if (!res.cell) {
          // 还剩下多维，取下标后又给了个"指针"，不能直接赋值
          throw CErr('多维数组必须一直索引到最后一个维度才能赋值', node.line);
        }
        var self2 = this;
        var cellRef = res.cell;
        return {
          get: function () { return self2.readCell(cellRef.arr, cellRef.idx, node.line); },
          set: function (val) { self2.writeCell(cellRef.arr, cellRef.idx, val, node.line); }
        };
      }
      case 'un': {
        if (node.op !== '*') break;
        var pv = this.evalExpr(node.e, env);
        if (!isPtrVal(pv)) throw CErr('* 只能用在指针上，这个值是 ' + this.describe(pv), node.line);
        if (!pv.p) throw CErr('对空指针（NULL）解引用 —— 真实 C 里这会让程序直接崩溃', node.line);
        var arr = pv.p.arr, idx = pv.p.idx;
        var self3 = this;
        return {
          get: function () { return self3.readCell(arr, idx, node.line); },
          set: function (val) { self3.writeCell(arr, idx, val, node.line); }
        };
      }
    }
    throw CErr('这一坨不能放在 = 的左边（它不是可以赋值的东西）', node.line);
  };

  Interpreter.prototype.indexPtr = function (target, idxVal, line) {
    var i = this.toInt(idxVal, line);
    var p = target.p;
    if (!p) throw CErr('对空指针用了 [ ]', line);
    if (p.arr && p.arr.kind === 'struct') {
      var strideS = p.arr.layout.size;
      return { cell: null, structPtr: { arr: p.arr, idx: p.idx + i * strideS } };
    }
    var dims = p.dims || [];
    if (dims.length > 1) {
      var stride = prodDims(dims.slice(1));
      return { ptr: { arr: p.arr, idx: p.idx + i * stride, dims: dims.slice(1) } };
    }
    return { cell: { arr: p.arr, idx: p.idx + i }, ptr: null };
  };

  Interpreter.prototype.describe = function (v) {
    if (isPtrVal(v)) return v.p ? '指针' : '空指针';
    if (isDblVal(v)) return 'double';
    if (typeof v === 'number') return '整数';
    return '未知值';
  };

  /* ---------- 数值转换 ---------- */

  Interpreter.prototype.toInt = function (v, line) {
    if (typeof v === 'number') return v | 0;
    if (isDblVal(v)) return Math.trunc(v.d) | 0;
    if (isPtrVal(v)) {
      if (!v.p) return 0;
      throw CErr('指针不能直接当整数用（要转请写 (int)(long)p，考试一般不需要）', line);
    }
    throw CErr('这里需要一个整数', line);
  };

  Interpreter.prototype.toNum = function (v, line) {
    if (typeof v === 'number') return v;
    if (isDblVal(v)) return v.d;
    if (isPtrVal(v)) {
      if (!v.p) return 0;
      throw CErr('这里需要一个数，你给了指针', line);
    }
    throw CErr('这里需要一个数', line);
  };

  Interpreter.prototype.truthy = function (v, line) {
    if (typeof v === 'number') return v !== 0;
    if (isDblVal(v)) return v.d !== 0;
    if (isPtrVal(v)) return !!v.p;
    return false;
  };

  Interpreter.prototype.isIntLike = function (v) { return typeof v === 'number'; };

  /* ---------- 调试：把某一刻的变量抓成快照 ---------- */

  Interpreter.prototype.fmtScalar = function (type, v) {
    if (type === 'char') {
      var c = v & 0xff;
      if (c >= 32 && c < 127) return "'" + String.fromCharCode(c) + "'";
      return String(c);
    }
    if (type === 'double') {
      var d = Number(v);
      return Number.isInteger(d) ? String(d) : String(Number(d.toFixed(6)));
    }
    return String(v | 0);
  };

  Interpreter.prototype.fmtBinding = function (b) {
    var st = b.storage;
    if (!st) return { type: '?', text: '?' };

    if (st.kind === 'ptr') {
      if (!st.ptr) return { type: '指针', text: 'NULL' };
      return { type: '指针', text: this.addrOf(st.ptr.arr, st.ptr.idx) };
    }

    if (st.kind === 'struct') {
      var parts = [];
      var flds = st.layout.fields;
      for (var fi = 0; fi < flds.length && fi < 6; fi++) {
        var fd = flds[fi];
        var shown;
        if (fd.type.dims && fd.type.dims.length) {
          var vw = this.fieldView(st, fd.offset, fd);
          if (fd.type.base === 'char') {
            var str2 = '';
            for (var ci = 0; ci < vw.cells.length; ci++) {
              var cc = vw.cells[ci].v;
              if (!cc) break;
              str2 += String.fromCharCode(cc);
            }
            shown = '"' + str2 + '"';
          } else {
            shown = '{' + vw.cells.length + ' 个}';
          }
        } else {
          shown = this.fmtScalar(fd.type.base, st.cells[fd.offset].v);
        }
        parts.push(fd.name + '=' + shown);
      }
      return {
        type: st.info.name,
        text: '{' + parts.join(', ') + (flds.length > 6 ? ', …' : '') + '}'
      };
    }

    if (st.kind === 'arr') {
      var limit = Math.min(st.cells.length, 8);
      var vals = [];
      var allChar = st.elemType === 'char';
      var str = '';
      for (var i = 0; i < limit; i++) {
        var cell = st.cells[i].v;
        if (allChar) {
          str += (cell === 0 ? '\\0' : String.fromCharCode(cell));
        } else {
          vals.push(this.fmtScalar(st.elemType, cell));
        }
      }
      var text;
      if (allChar) {
        text = '"' + str + '"' + (st.cells.length > limit ? '…' : '');
      } else {
        text = '{' + vals.join(', ') + (st.cells.length > limit ? ', …' : '') + '}';
      }
      return {
        type: st.elemType + '[' + prodDims(st.dims) + ']',
        text: text,
        array: true
      };
    }

    return { type: st.type, text: this.fmtScalar(st.type, st.cell.v) };
  };

  Interpreter.prototype.snapLocals = function (env) {
    var out = [];
    var seen = Object.create(null);
    var frames = [];
    var e = env;
    while (e) { frames.push(e); e = e.parent; }
    for (var i = 0; i < frames.length; i++) {
      var f = frames[i];
      if (!f.vars) continue;
      var scopeName = i === 0 ? '局部' : (f.__fn ? f.__fn : (f === this.globals ? '全局' : '外层'));
      for (var k in f.vars) {
        if (seen[k]) continue;
        seen[k] = 1;
        var shown = this.fmtBinding(f.vars[k]);
        out.push({ name: k, type: shown.type, value: shown.text, scope: scopeName, isArray: !!shown.array });
      }
    }
    return out;
  };

  // 每一步都拍一张：行号、函数名、调用深度、变量值
  Interpreter.prototype.snapStep = function (node, env) {
    if (!this.tracing) return;
    this.trace.push({
      n: this.trace.length + 1,
      line: node.line,
      fn: this.curFn,
      depth: this.callStack.length + 1,
      locals: this.snapLocals(env),
      stack: this.callStack.map(function (f) { return { name: f.name, line: f.line }; })
    });
    if (this.trace.length >= this.traceLimit) {
      throw CErr('程序太长了，调试器只记录前 ' + this.traceLimit + ' 步。把循环次数改小一点再单步。', node.line);
    }
  };

  /* ---------- 作用域 ---------- */

  Interpreter.prototype.lookup = function (name, env, line) {
    var e = env;
    while (e) {
      if (e.vars[name]) return e.vars[name];
      e = e.parent;
    }
    if (name === 'NULL') return { type: { base: 'void', ptr: 1, dims: [] }, special: 'null' };
    if (name === 'stdin' || name === 'stdout') return { type: { base: 'void', ptr: 1, dims: [] }, special: name };
    if (name === 'EOF') return { constVal: -1 };
    throw CErr('变量 "' + name + '" 没有声明过（拼错了？或者忘了定义？）', line);
  };

  /* ============================ 求值 ============================ */

  Interpreter.prototype.evalExpr = function (node, env) {
    var line = node.line;
    switch (node.k) {
      case 'num': return node.v | 0;
      case 'dbl': return mkDbl(node.v);
      case 'str': {
        if (!this.strCache.has(node)) this.strCache.set(node, this.makeCString(node.v, line));
        return this.strCache.get(node);
      }
      case 'paren': return this.evalExpr(node.e, env);
      case 'id': {
        var b = this.lookup(node.name, env, line);
        if (b.constVal !== undefined) return b.constVal;
        if (b.special === 'null') return nullPtr();
        if (b.special) return { file: b.special };
        if (b.storage.kind === 'arr') {
          return mkPtr(b.storage, 0, b.storage.dims.length > 1 ? b.storage.dims.slice() : []);
        }
        if (b.storage.kind === 'ptr') return { p: b.storage.ptr };
        if (b.storage.kind === 'struct') return { s: b.storage, idx: 0 };
        return b.storage.type === 'double' ? mkDbl(b.storage.cell.v) : b.storage.cell.v;
      }
      case 'index': {
        var target = this.evalExpr(node.arr, env);
        if (target && target.s) target = mkPtr(target.s, target.idx, []);
        var iv = this.evalExpr(node.idx, env);
        if (!isPtrVal(target)) throw CErr('对不是数组的东西用 [ ] 下标', line);
        var res = this.indexPtr(target, iv, line);
        if (res.cell) return this.readCell(res.cell.arr, res.cell.idx, line);
        if (res.structPtr) return mkPtr(res.structPtr.arr, res.structPtr.idx, []);
        return mkPtr(res.ptr.arr, res.ptr.idx, res.ptr.dims);
      }
      case 'member': {
        var mref = this.memberRef(node, env);
        if (mref.field.type.ptr > 0) {
          return { p: mref.st.cells[mref.off].v };
        }
        if (mref.field.type.dims && mref.field.type.dims.length) {
          return mkPtr(this.fieldView(mref.st, mref.off, mref.field), 0, []);
        }
        if (mref.field.type.base === 'struct') throw CErr('嵌套结构体暂不支持', line);
        var raw = mref.st.cells[mref.off].v;
        return mref.field.type.base === 'double' ? mkDbl(raw) : raw;
      }
      case 'un': return this.evalUnary(node, env);
      case 'post': {
        var lv = this.lvalueOf(node.e, env, line);
        var old = lv.get();
        var delta = node.op === 'post++' ? 1 : -1;
        lv.set(this.addVals(old, delta, line));
        return old;
      }
      case 'bin': return this.evalBin(node, env);
      case 'assign': {
        var left = this.lvalueOf(node.l, env, line);
        if (node.op === '=') {
          var rv = this.evalExpr(node.r, env);
          left.set(rv);
          return left.get();
        }
        var cur = left.get();
        var rhs = this.evalExpr(node.r, env);
        var binop = node.op.slice(0, -1);
        var out = this.binOp(binop, cur, rhs, line);
        left.set(out);
        return left.get();
      }
      case 'cond': {
        return this.truthy(this.evalExpr(node.c, env), line)
          ? this.evalExpr(node.a, env)
          : this.evalExpr(node.b, env);
      }
      case 'comma': {
        this.evalExpr(node.l, env);
        return this.evalExpr(node.r, env);
      }
      case 'cast': {
        /* 教材里的动态结点写法：(struct X *)malloc(sizeof(struct X))
           我们按"分配一个 X"来实现，这是模拟器里唯一支持的 malloc 形状。 */
        if (node.type.ptr > 0 && node.type.base === 'struct' &&
            node.e.k === 'call' && node.e.callee.k === 'id' && node.e.callee.name === 'malloc') {
          var stNew = this.mkStruct({ base: 'struct', tag: node.type.tag, ptr: 0, dims: [] }, 1, 'malloc');
          this.heapCount = (this.heapCount || 0) + 1;
          return mkPtr(stNew, 0, []);
        }
        var v = this.evalExpr(node.e, env);
        if (node.type.ptr > 0) {
          if (isPtrVal(v)) return v;
          throw CErr('强制转换成指针只支持从指针转（(char *)p 这种）', line);
        }
        if (node.type.base === 'double') return mkDbl(this.toNum(v, line));
        if (node.type.base === 'char') return this.toInt(v, line);
        return this.toInt(v, line);
      }
      case 'sizeof': {
        var tgt = node.e;
        while (tgt.k === 'paren') tgt = tgt.e;
        /* sizeof("abcd") 是 5：字符串字面量的类型是 char[5]，不是指针 */
        if (tgt.k === 'str') return (tgt.v || '').length + 1;
        if (tgt.k === 'id' && !tgt.__isMacro) {
          var b2 = this.lookup(tgt.name, env, tgt.line);
          if (b2.special) return 4;
          if (b2.storage && b2.storage.kind === 'struct') {
            return byteSizeOf(b2.type, this.types);
          }
          if (b2.storage && b2.storage.kind === 'arr') {
            return typeSize({ base: b2.storage.elemType, ptr: 0, dims: b2.storage.dims });
          }
          if (b2.storage && b2.storage.kind === 'ptr') return 4;
          if (b2.storage) return SIZES[b2.storage.type] || 4;
        }
        var ty = this.inferType(node.e, env);
        if (ty.base === 'struct') return byteSizeOf(ty, this.types);
        return typeSize(ty);
      }
      case 'sizeofType':
        if (node.type.base === 'struct') return byteSizeOf(node.type, this.types);
        return typeSize(node.type);
      case 'call': return this.evalCall(node, env);
    }
    throw CErr('模拟器不认识这种表达式', line);
  };

  Interpreter.prototype.evalUnary = function (node, env) {
    var line = node.line;
    switch (node.op) {
      case '!': return this.truthy(this.evalExpr(node.e, env), line) ? 0 : 1;
      case '-': {
        var v = this.evalExpr(node.e, env);
        if (isDblVal(v)) return mkDbl(-v.d);
        if (isPtrVal(v)) throw CErr('指针不能取负', line);
        return (-v) | 0;
      }
      case '+': return this.evalExpr(node.e, env);
      case '~': return (~this.toInt(this.evalExpr(node.e, env), line)) | 0;
      case '*': {
        var pv = this.evalExpr(node.e, env);
        if (!isPtrVal(pv)) throw CErr('* 只能用在指针上，这里却是 ' + this.describe(pv) + '（想乘两个数请写成 a * b）', line);
        if (!pv.p) throw CErr('对空指针（NULL）解引用 —— 真实 C 里会直接崩溃', line);
        if (pv.p.arr && pv.p.arr.kind === 'struct') {
          return { s: pv.p.arr, idx: pv.p.idx };
        }
        return this.readCell(pv.p.arr, pv.p.idx, line);
      }
      case '&': {
        // 只支持 &变量 / &数组元素
        if (node.e.k === 'id') {
          var b = this.lookup(node.e.name, env, node.e.line);
          if (b.special) throw CErr('不能对 ' + node.e.name + ' 取地址', line);
          if (b.storage.kind === 'arr') {
            return mkPtr(b.storage, 0, b.storage.dims.length > 1 ? b.storage.dims.slice() : []);
          }
          if (b.storage.kind === 'struct') {
            return mkPtr(b.storage, 0, []);
          }
          if (!b.addrArr) {
            b.addrArr = {
              kind: 'arr', elemType: b.storage.type, dims: [1],
              cells: [b.storage.cell], name: node.e.name
            };
          }
          return mkPtr(b.addrArr, 0, []);
        }
        if (node.e.k === 'index') {
          var lv = this.lvalueOf(node.e, env, line);
          // 借助一次读取来拿到底层数组：重新算一遍下标
          var tgt = this.evalExpr(node.e.arr, env);
          var iv = this.evalExpr(node.e.idx, env);
          var res = this.indexPtr(tgt, iv, line);
          if (res.structPtr) return mkPtr(res.structPtr.arr, res.structPtr.idx, []);
          if (!res.cell) throw CErr('多维数组要索引到最后一维才能取地址', line);
          return mkPtr(res.cell.arr, res.cell.idx, []);
        }
        if (node.e.k === 'un' && node.e.op === '*') {
          return this.evalExpr(node.e.e, env);   // &*p 就是 p
        }
        throw CErr('& 只能用在变量名或数组元素上（&a、&a[i]）', line);
      }
      case 'pre++':
      case 'pre--': {
        var lv2 = this.lvalueOf(node.e, env, line);
        var nv = this.addVals(lv2.get(), node.op === 'pre++' ? 1 : -1, line);
        lv2.set(nv);
        return lv2.get();
      }
    }
    throw CErr('不支持的运算符 ' + node.op, line);
  };

  Interpreter.prototype.addVals = function (a, b, line) {
    if (isPtrVal(a)) {
      if (!a.p) throw CErr('空指针不能做算术', line);
      var delta = this.toInt(b, line);
      var dims = a.p.dims || [];
      var stride = dims.length ? prodDims(dims) : 1;
      /* 结构体指针走一步要跨过整个结构体，不是一格 */
      if (!dims.length && a.p.arr && a.p.arr.kind === 'struct' && a.p.arr.layout) {
        stride = a.p.arr.layout.size;
      }
      return mkPtr(a.p.arr, a.p.idx + delta * stride, dims);
    }
    if (isDblVal(a) || isDblVal(b)) return mkDbl(this.toNum(a, line) + this.toNum(b, line));
    return (a + b) | 0;
  };

  Interpreter.prototype.binOp = function (op, l, r, line) {
    var self = this;
    switch (op) {
      case '+': return this.addVals(l, r, line);
      case '-': {
        if (isPtrVal(l) && isPtrVal(r)) {
          if (!l.p || !r.p) return 0;
          var stride = (l.p.dims && l.p.dims.length) ? prodDims(l.p.dims) : 1;
          return Math.trunc((l.p.idx - r.p.idx) / stride) | 0;
        }
        if (isPtrVal(l)) {
          if (!l.p) throw CErr('空指针不能做算术', line);
          var d2 = this.toInt(r, line);
          var st2 = (l.p.dims && l.p.dims.length) ? prodDims(l.p.dims) : 1;
          return mkPtr(l.p.arr, l.p.idx - d2 * st2, l.p.dims);
        }
        if (isDblVal(l) || isDblVal(r)) return mkDbl(this.toNum(l, line) - this.toNum(r, line));
        return (l - r) | 0;
      }
      case '*': {
        if (isDblVal(l) || isDblVal(r)) return mkDbl(this.toNum(l, line) * this.toNum(r, line));
        var big = l * r;
        if (Math.abs(big) > 2147483647) {
          this.warn('整数乘法溢出了（' + l + ' * ' + r + ' 超出 int 范围），结果绕回。真实 C 里这属于未定义行为。', line, 'ovf' + line);
        }
        return big | 0;
      }
      case '/': {
        if (isDblVal(l) || isDblVal(r)) {
          var dr = this.toNum(r, line);
          if (dr === 0) throw CErr('除以 0 了。真实 C 里这会让程序崩溃（整数）或者得到 inf（浮点）。', line);
          return mkDbl(this.toNum(l, line) / dr);
        }
        var ir = this.toInt(r, line);
        if (ir === 0) throw CErr('整数除以 0 了！真实 C 里程序会在这里崩溃（"除数为零"）。先判断 b == 0 再除。', line);
        return Math.trunc(this.toInt(l, line) / ir) | 0;
      }
      case '%': {
        var m = this.toInt(r, line);
        if (m === 0) throw CErr('% 的右边是 0，取余运算没有意义，真实 C 会崩溃', line);
        return (this.toInt(l, line) % m) | 0;
      }
      case '<<': return (this.toInt(l, line) << this.toInt(r, line)) | 0;
      case '>>': return (this.toInt(l, line) >> this.toInt(r, line)) | 0;
      case '&': return (this.toInt(l, line) & this.toInt(r, line)) | 0;
      case '|': return (this.toInt(l, line) | this.toInt(r, line)) | 0;
      case '^': return (this.toInt(l, line) ^ this.toInt(r, line)) | 0;
      case '==': return this.compare(l, r, line) === 0 ? 1 : 0;
      case '!=': return this.compare(l, r, line) !== 0 ? 1 : 0;
      case '<': return this.compare(l, r, line) < 0 ? 1 : 0;
      case '>': return this.compare(l, r, line) > 0 ? 1 : 0;
      case '<=': return this.compare(l, r, line) <= 0 ? 1 : 0;
      case '>=': return this.compare(l, r, line) >= 0 ? 1 : 0;
      case '&&': return this.truthy(l, line) && this.truthy(r, line) ? 1 : 0;
      case '||': return this.truthy(l, line) || this.truthy(r, line) ? 1 : 0;
    }
    throw CErr('不支持的运算符 ' + op, line);
  };

  Interpreter.prototype.compare = function (l, r, line) {
    if (isPtrVal(l) || isPtrVal(r)) {
      if (isPtrVal(l) && typeof r === 'number' && r === 0) return l.p ? 1 : 0;
      if (isPtrVal(r) && typeof l === 'number' && l === 0) return r.p ? -1 : 0;
      if (isPtrVal(l) && isPtrVal(r)) {
        if (!l.p && !r.p) return 0;
        if (!l.p) return -1;
        if (!r.p) return 1;
        if (l.p.arr === r.p.arr) return l.p.idx - r.p.idx;
        return l.p.arr.__id - r.p.arr.__id;
      }
      throw CErr('指针和普通数字不能这样比较（除非是和 0 比）', line);
    }
    var a = this.toNum(l, line);
    var b = this.toNum(r, line);
    return a < b ? -1 : (a > b ? 1 : 0);
  };

  Interpreter.prototype.evalBin = function (node, env) {
    // 短路求值：&& || 必须惰性
    if (node.op === '&&') {
      if (!this.truthy(this.evalExpr(node.l, env), node.line)) return 0;
      return this.truthy(this.evalExpr(node.r, env), node.line) ? 1 : 0;
    }
    if (node.op === '||') {
      if (this.truthy(this.evalExpr(node.l, env), node.line)) return 1;
      return this.truthy(this.evalExpr(node.r, env), node.line) ? 1 : 0;
    }
    var l = this.evalExpr(node.l, env);
    var r = this.evalExpr(node.r, env);
    /* 结构体数组名参与算术/比较时，按首元素地址处理（s + 5、p < s + 5） */
    if (l && l.s) l = mkPtr(l.s, l.idx, []);
    if (r && r.s) r = mkPtr(r.s, r.idx, []);
    return this.binOp(node.op, l, r, node.line);
  };

  /* ---------- 函数调用 ---------- */

  Interpreter.prototype.evalCall = function (node, env) {
    var line = node.line;
    if (node.callee.k !== 'id') throw CErr('只能直接调用函数名（不支持函数指针）', line);
    var name = node.callee.name;

    var bi = BUILTINS[name];
    if (bi) {
      var args = node.args.map(function (a) { return this.evalExpr(a, env); }, this);
      return bi.call(this, args, line, env, node);
    }

    var fn = this.funcs[name];
    if (!fn) {
      var hint = '';
      if (name === 'malloc' || name === 'free') hint = '\n（动态内存是后面的内容，这个模拟器没实现。用真编译器练。）';
      if (name === 'pow' || name === 'sqrt' || name === 'fabs') hint = '\n（提示：这些数学函数要 #include <math.h>）';
      throw CErr('调用了没定义过的函数 "' + name + '"' + hint, line);
    }

    var vals = node.args.map(function (a) { return this.evalExpr(a, env); }, this);
    if (vals.length !== fn.params.length) {
      throw CErr('“' + name + '”: 函数不接受 ' + vals.length + ' 个参数',
        line, 'C2660',
        '这个函数定义了 ' + fn.params.length + ' 个参数。数一下括号里的逗号——每多一个逗号就多一个参数。');
    }

    var frame = { vars: Object.create(null), parent: this.globals, __fn: name };
    for (var i = 0; i < fn.params.length; i++) {
      var p = fn.params[i];
      var v = vals[i];
      var pname = p.name || ('__arg' + i);
      if (p.type.base === 'struct' && p.type.ptr === 0) {
        if (!v || !v.s) throw CErr('函数 ' + name + ' 的第 ' + (i + 1) + ' 个参数要一个结构体', line);
        var stArg = this.mkStruct(p.type, 1, pname);
        this.copyStructCells(stArg, 0, v.s, v.idx, line);
        frame.vars[pname] = { type: p.type, storage: stArg };
        continue;
      }
      if (p.type.ptr > 0 || p.type.paramArray) {
        if (!isPtrVal(v)) throw CErr('函数 ' + name + ' 的第 ' + (i + 1) + ' 个参数要一个地址（传 &x 或数组名）', line);
        frame.vars[pname] = { type: p.type, storage: { kind: 'ptr', ptr: v.p } };
        frame.vars[pname].isPtrParam = true;
      } else {
        var st = this.mkCell(p.type.base);
        st.cell.v = this.coerceToStore(p.type.base, v, line);
        frame.vars[pname] = { type: p.type, storage: st };
      }
    }

    var prevFn = this.curFn;
    this.curFn = name;
    this.callStack.push({ name: name, line: line });
    try {
      this.execBlock(fn.body, frame);
    } catch (sig) {
      if (sig && sig.__return) {
        var rv = sig.value;
        if (fn.type.base === 'void') return undefined;
        if (rv === undefined) return fn.type.base === 'double' ? mkDbl(0) : 0;
        return rv;
      }
      throw sig;
    } finally {
      this.callStack.pop();
      this.curFn = prevFn;
    }
    if (fn.type.base === 'void') return undefined;
    this.warn('函数 ' + name + ' 执行完了却没有 return，返回值是不确定的（这里给 0）', line, 'noret' + name);
    return fn.type.base === 'double' ? mkDbl(0) : 0;
  };

  /* 指针形参：storage.kind === 'ptr'，读它得到指针值 */
  Interpreter.prototype.readBinding = function (b, line) {
    if (b.storage.kind === 'ptr') return { p: b.storage.ptr };
    if (b.storage.kind === 'arr') {
      return mkPtr(b.storage, 0, b.storage.dims.length > 1 ? b.storage.dims.slice() : []);
    }
    return b.storage.type === 'double' ? mkDbl(b.storage.cell.v) : b.storage.cell.v;
  };

  /* ---------- 语句执行 ---------- */

  Interpreter.prototype.execBlock = function (block, env) {
    var scope = { vars: Object.create(null), parent: env };
    this.execStmts(block.stmts, scope);
  };

  Interpreter.prototype.execStmts = function (stmts, env) {
    for (var i = 0; i < stmts.length; i++) {
      this.execStmt(stmts[i], env);
    }
  };

  Interpreter.prototype.execStmt = function (node, env) {
    this.tick(node.line);
    var line = node.line;
    if (node.k !== 'block' && node.k !== 'empty') this.snapStep(node, env);
    switch (node.k) {
      case 'empty': return;
      case 'nop': return;
      case 'block': return this.execBlock(node, env);
      case 'decl': return this.execDecl(node, env);
      case 'expr': this.evalExpr(node.expr, env); return;
      case 'if': {
        if (this.truthy(this.evalExpr(node.cond, env), line)) this.execStmt(node.then, env);
        else if (node.els) this.execStmt(node.els, env);
        return;
      }
      case 'while': {
        while (this.truthy(this.evalExpr(node.cond, env), line)) {
          this.tick(line);
          try { this.execStmt(node.body, env); }
          catch (sig) {
            if (sig === BREAK) break;
            if (sig === CONTINUE) continue;
            throw sig;
          }
        }
        return;
      }
      case 'dowhile': {
        do {
          this.tick(line);
          try { this.execStmt(node.body, env); }
          catch (sig) {
            if (sig === BREAK) break;
            if (sig === CONTINUE) { /* 继续判断条件 */ }
            else throw sig;
          }
        } while (this.truthy(this.evalExpr(node.cond, env), line));
        return;
      }
      case 'for': {
        var loopEnv = { vars: Object.create(null), parent: env };
        if (node.init) {
          if (node.init.k === 'decl') this.execDecl(node.init, loopEnv);
          else this.evalExpr(node.init, loopEnv);
        }
        while (node.cond === null || this.truthy(this.evalExpr(node.cond, loopEnv), line)) {
          this.tick(line);
          try { this.execStmt(node.body, loopEnv); }
          catch (sig) {
            if (sig === BREAK) break;
            if (sig !== CONTINUE) throw sig;
          }
          if (node.step) this.evalExpr(node.step, loopEnv);
        }
        return;
      }
      case 'switch': {
        var v = this.toInt(this.evalExpr(node.sub, env), line);
        var startIdx = -1;
        var defIdx = -1;
        for (var i2 = 0; i2 < node.cases.length; i2++) {
          if (node.cases[i2].value === null) defIdx = i2;
          else if (node.cases[i2].value === v && startIdx < 0) startIdx = i2;
        }
        if (startIdx < 0) startIdx = defIdx;
        if (startIdx < 0) return;
        try {
          for (var j = startIdx; j < node.cases.length; j++) {
            this.execStmts(node.cases[j].stmts, env);
          }
        } catch (sig2) {
          if (sig2 === BREAK) return;
          throw sig2;
        }
        return;
      }
      case 'break': throw BREAK;
      case 'continue': throw CONTINUE;
      case 'return': {
        var val = node.value ? this.evalExpr(node.value, env) : undefined;
        throw { __return: true, value: val };
      }
    }
    throw CErr('模拟器不认识这种语句', line);
  };

  var BREAK = { __break: true };
  var CONTINUE = { __continue: true };

  Interpreter.prototype.execDecl = function (node, env) {
    var statics = null;
    if (node.isStatic) {
      var fnName = env.__fn || '__global';
      if (!this.staticStore[fnName]) this.staticStore[fnName] = Object.create(null);
      statics = this.staticStore[fnName];
    }
    for (var i = 0; i < node.decls.length; i++) {
      var d = node.decls[i];
      var ty = d.type;
      if (statics && statics[d.name]) {
        env.vars[d.name] = statics[d.name];   // 复用上次的值
        continue;
      }

      if (ty.ptr > 0) {
        var st = { kind: 'ptr', ptr: null };
        env.vars[d.name] = { type: ty, storage: st };
        if (statics) statics[d.name] = env.vars[d.name];
        if (d.init) {
          var iv = this.evalExpr(d.init, env);
          if (!isPtrVal(iv)) throw CErr('"' + d.name + '" 是指针，但初始化的东西不是地址（要写 &x 或数组名）', d.line);
          st.ptr = iv.p;
        }
        continue;
      }

      if (ty.base === 'struct') {
        var sdims = ty.dims ? ty.dims.slice() : [];
        var scount = sdims.length ? prodDims(sdims) : 1;
        var stx = this.mkStruct(ty, scount, d.name);
        env.vars[d.name] = { type: ty, storage: stx };
        if (statics) statics[d.name] = env.vars[d.name];
        if (d.init) this.fillStruct(stx, d.init, env, d.line);
        continue;
      }

      var dims = ty.dims ? ty.dims.slice() : [];
      // 从初始化列表/字符串推断未知维度
      if (dims.length && dims[0] === null) {
        if (d.init && d.init.k === 'initList') dims[0] = d.init.items.length;
        else if (d.init && d.init.k === 'str') dims[0] = d.init.v.length + 1;
        else dims[0] = 0;
      }

      if (dims.length) {
        var arr = this.mkArray({ base: ty.base, ptr: 0, dims: dims }, dims, d.name);
        env.vars[d.name] = { type: ty, storage: arr };
        if (statics) statics[d.name] = env.vars[d.name];
        if (d.init) this.fillArray(arr, d.init, env, d.line, ty.base);
        continue;
      }

      var cell = this.mkCell(ty.base);
      env.vars[d.name] = { type: ty, storage: cell };
      if (statics) statics[d.name] = env.vars[d.name];
      if (d.init) {
        cell.cell.v = this.coerceToStore(ty.base, this.evalExpr(d.init, env), d.line);
      }
    }
  };

  Interpreter.prototype.fillStruct = function (st, init, env, line) {
    if (init.k !== 'initList') throw CErr('结构体初始化要用 { } 包起来', line);
    var items = init.items;
    if (st.count > 1) {
      for (var i = 0; i < items.length && i < st.count; i++) {
        if (items[i].k === 'initList') this.fillOneStruct(st, i, items[i], env, line);
      }
    } else {
      this.fillOneStruct(st, 0, init, env, line);
    }
  };

  Interpreter.prototype.fillOneStruct = function (st, idx, initList, env, line) {
    var base = idx * st.layout.size;
    var fields = st.layout.fields;
    for (var f = 0; f < initList.items.length && f < fields.length; f++) {
      var fld = fields[f];
      var it = initList.items[f];
      if (fld.type.dims && fld.type.dims.length) {
        if (it.k === 'str') {
          var str = it.v;
          var view = this.fieldView(st, base + fld.offset, fld);
          for (var k = 0; k < str.length && k < view.cells.length; k++) {
            view.cells[k].v = str.charCodeAt(k);
          }
        } else if (it.k === 'initList') {
          var view2 = this.fieldView(st, base + fld.offset, fld);
          for (var k2 = 0; k2 < it.items.length && k2 < view2.cells.length; k2++) {
            view2.cells[k2].v = this.coerceToStore(fld.type.base, this.evalExpr(it.items[k2], env), line);
          }
        }
        continue;
      }
      if (fld.type.base === 'struct') continue;   // 嵌套结构体暂不支持
      var v = this.evalExpr(it, env);
      st.cells[base + fld.offset].v = this.coerceToStore(fld.type.base, v, line);
    }
  };

  Interpreter.prototype.fillArray = function (arr, init, env, line, base) {
    var self = this;
    function fillFlat(flat) {
      for (var i = 0; i < flat.length && i < arr.cells.length; i++) {
        arr.cells[i].v = self.coerceToStore(arr.elemType, self.evalExpr(flat[i], env), line);
      }
    }
    if (init.k === 'str') {
      if (arr.elemType !== 'char') throw CErr('只有 char 数组才能用字符串初始化', line);
      var s = init.v;
      for (var i = 0; i < s.length && i < arr.cells.length; i++) arr.cells[i].v = s.charCodeAt(i);
      return;
    }
    if (init.k !== 'initList') {
      arr.cells[0].v = this.coerceToStore(arr.elemType, this.evalExpr(init, env), line);
      return;
    }
    // 二维的嵌套列表要摊平
    function flatten(list, out) {
      for (var k = 0; k < list.items.length; k++) {
        var it = list.items[k];
        if (it.k === 'initList') flatten(it, out);
        else out.push(it);
      }
      return out;
    }
    var flat = arr.dims && arr.dims.length > 1 ? flatten(init, []) : init.items;
    fillFlat(flat);
  };

  /* ============================ 内置函数 ============================ */

  var BUILTINS = Object.create(null);

  Interpreter.prototype.formatArgs = function (args, line) {
    if (!args.length) throw CErr('printf 至少要一个格式串', line);
    var fmt = this.readCString(args[0], line);
    var self = this;
    var out = '';
    var ai = 1;
    var i = 0;
    while (i < fmt.length) {
      var c = fmt[i];
      if (c !== '%') { out += c; i++; continue; }
      if (fmt[i + 1] === '%') { out += '%'; i += 2; continue; }

      var j = i + 1;
      var flags = '';
      while (j < fmt.length && '-+ 0#'.indexOf(fmt[j]) >= 0) { flags += fmt[j]; j++; }
      var width = '';
      while (j < fmt.length && /[0-9]/.test(fmt[j])) { width += fmt[j]; j++; }
      if (fmt[j] === '*') { throw CErr('printf 的 * 宽度暂不支持', line); }
      var prec = null;
      if (fmt[j] === '.') {
        j++;
        var p = '';
        while (j < fmt.length && /[0-9]/.test(fmt[j])) { p += fmt[j]; j++; }
        prec = p === '' ? 0 : parseInt(p, 10);
      }
      // 长度修饰符
      var lenMod = '';
      while (j < fmt.length && 'lh'.indexOf(fmt[j]) >= 0) { lenMod += fmt[j]; j++; }
      if (fmt.substr(j, 3) === 'I64') { lenMod = 'I64'; j += 3; }
      var conv = fmt[j];
      if (conv === undefined) throw CErr('printf 的格式串以 % 结尾了', line);
      j++;

      if (ai >= args.length) {
        throw CErr('printf 里 %' + conv + ' 需要一个参数，但后面没有给了。占位符个数和参数个数必须一致。', line);
      }
      var v = args[ai++];
      var text;

      switch (conv) {
        case 'd':
        case 'i':
          if (isDblVal(v)) this.warn('用 %d 打印 double 会得到垃圾值（真实 C 也一样），要用 %f 或 %lf', line, 'fmt' + line);
          text = String(isDblVal(v) ? (Math.trunc(v.d) | 0) : this.toInt(v, line));
          break;
        case 'u':
          text = String((isDblVal(v) ? (Math.trunc(v.d) | 0) : this.toInt(v, line)) >>> 0);
          break;
        case 'x':
          text = ((isDblVal(v) ? (Math.trunc(v.d) | 0) : this.toInt(v, line)) >>> 0).toString(16);
          break;
        case 'X':
          text = ((isDblVal(v) ? (Math.trunc(v.d) | 0) : this.toInt(v, line)) >>> 0).toString(16).toUpperCase();
          break;
        case 'o':
          text = ((isDblVal(v) ? (Math.trunc(v.d) | 0) : this.toInt(v, line)) >>> 0).toString(8);
          break;
        case 'c':
          if (isPtrVal(v)) throw CErr('%c 要一个字符（整数），你给了指针', line);
          text = String.fromCharCode(this.toInt(v, line));
          break;
        case 's':
          if (!isPtrVal(v)) throw CErr('%s 要一个字符串（或 char 数组名），你给了' + this.describe(v) + '。字符串要用双引号或者 char 数组。', line);
          text = this.readCString(v, line);
          break;
        case 'f':
        case 'F': {
          var num = this.toNum(v, line);
          text = num.toFixed(prec === null ? 6 : prec);
          break;
        }
        case 'e':
        case 'E': {
          var num2 = this.toNum(v, line);
          text = num2.toExponential(prec === null ? 6 : prec);
          if (conv === 'E') text = text.toUpperCase();
          break;
        }
        case 'g':
        case 'G': {
          var num3 = this.toNum(v, line);
          text = trimNum(num3, prec === null ? 6 : (prec || 1));
          if (conv === 'G') text = text.toUpperCase();
          break;
        }
        case 'p': {
          if (!isPtrVal(v)) throw CErr('%p 要一个指针', line);
          text = v.p ? this.addrOf(v.p.arr, v.p.idx) : '00000000';
          break;
        }
        default:
          throw CErr('printf 里有不认识的格式符 %' + conv, line);
      }

      if (width) {
        var w = parseInt(width, 10);
        while (text.length < w) {
          if (flags.indexOf('-') >= 0) text = text + ' ';
          else if (flags.indexOf('0') >= 0 && 'dfFeEgGuxXo'.indexOf(conv) >= 0 && text[0] !== '-') text = '0' + text;
          else text = ' ' + text;
        }
      }
      out += text;
      i = j;
    }
    return out;
  };

  BUILTINS.printf = function (args, line) {
    var out = this.formatArgs(args, line);
    this.write(out);
    return out.length;
  };

  function trimNum(x, prec) {
    if (x === 0) return '0';
    var s = x.toPrecision(prec);
    if (s.indexOf('e') >= 0) return s;
    if (s.indexOf('.') >= 0) {
      s = s.replace(/0+$/, '').replace(/\.$/, '');
    }
    return s;
  }

  // 模拟的 32 位地址：稳定、看起来像 VC2010 的栈地址
  Interpreter.prototype.addrOf = function (arr, idx) {
    if (!arr.__base) {
      Interpreter.__nextBase = (Interpreter.__nextBase || 0x0012FE00) + 0x100;
      arr.__base = Interpreter.__nextBase;
      arr.__id = (Interpreter.__nextId = (Interpreter.__nextId || 0) + 1);
    }
    var a = (arr.__base + idx * (SIZES[arr.elemType] || 4)) >>> 0;
    return '0x' + ('0000000' + a.toString(16).toUpperCase()).slice(-8);
  };

  /* ---------- 虚拟磁盘 ----------
     没有真的磁盘，文件放在内存里：{名字 -> {content, pos, mode}}。
     跑完之后界面会把文件列出来，可以导出成真的 .txt。 */

  Interpreter.prototype.getFile = function (v, line, fname) {
    if (!isPtrVal(v) || !v.p || !v.p.file) {
      throw CErr((fname || 'fopen') + ' 的第一个参数必须是文件指针（FILE *）', line);
    }
    return v.p.file;
  };

  Interpreter.prototype.fileAt = function (f, line) {
    if (!f.readable) throw CErr('这个文件是用 "' + f.mode + '" 打开的，不能读', line);
    return f;
  };

  BUILTINS.fopen = function (args, line) {
    var name = this.readCString(args[0], line);
    var mode = this.readCString(args[1], line) || 'r';
    if (!name) throw CErr('fopen 的文件名不能是空字符串', line);

    if (!this.files) this.files = Object.create(null);
    var f = this.files[name];

    if (mode.indexOf('r') === 0) {
      if (!f || !f.exists) {
        this.warn('fopen("' + name + '", "' + mode + '") 失败了，因为文件不存在 —— 真实 C 里也是返回 NULL 的。',
          line, 'nofile' + name);
        return nullPtr();
      }
      f.pos = 0;
      f.readable = true;
      f.writable = mode.indexOf('+') >= 0;
      f.mode = mode;
      return { p: { file: f } };
    }

    if (mode.indexOf('w') === 0) {
      if (!f) { f = { name: name, content: '', pos: 0 }; this.files[name] = f; }
      f.content = '';
      f.pos = 0;
      f.exists = true;
      f.readable = mode.indexOf('+') >= 0;
      f.writable = true;
      f.mode = mode;
      return { p: { file: f } };
    }

    if (mode.indexOf('a') === 0) {
      if (!f) { f = { name: name, content: '', pos: 0 }; this.files[name] = f; }
      f.pos = f.content.length;
      f.exists = true;
      f.readable = mode.indexOf('+') >= 0;
      f.writable = true;
      f.mode = mode;
      return { p: { file: f } };
    }

    throw CErr('fopen 的方式 "' + mode + '" 不认识（应该是 r / w / a，可加 b 或 +）', line);
  };

  BUILTINS.fclose = function (args, line) {
    var f = this.getFile(args[0], line, 'fclose');
    f.closed = true;
    return 0;
  };

  BUILTINS.fputc = function (args, line) {
    var ch = this.toInt(args[0], line);
    var f = this.getFile(args[1], line, 'fputc');
    if (!f.writable) throw CErr('这个文件不是用写方式打开的，不能写', line);
    this.fileSplice(f, String.fromCharCode(ch & 0xff), line);
    return ch;
  };

  BUILTINS.fgetc = function (args, line) {
    var f = this.getFile(args[0], line, 'fgetc');
    if (f.pos >= f.content.length) return -1;      /* EOF */
    var code = f.content.charCodeAt(f.pos);
    f.pos++;
    return code;
  };

  BUILTINS.fputs = function (args, line) {
    var s = this.readCString(args[0], line);
    var f = this.getFile(args[1], line, 'fputs');
    this.fileSplice(f, s, line);
    return 0;
  };

  /* fgets 既能读文件，也能读 stdin（fgets(s, n, stdin)） */
  BUILTINS.fgets = function (args, line) {
    var buf = args[0];
    var n = this.toInt(args[1], line);
    if (!isPtrVal(buf) || !buf.p) throw CErr('fgets 第一个参数要是 char 数组', line);

    var src = args[2];
    var isFile = isPtrVal(src) && src.p && src.p.file;
    var text = isFile ? src.p.file.content : this.input;
    var pos = isFile ? src.p.file.pos : this.inputPos;

    if (pos >= text.length) {
      if (isFile) return nullPtr();
      return nullPtr();
    }

    var count = 0;
    while (count < n - 1 && pos < text.length) {
      var ch = text[pos];
      pos++;
      this.writeCell(buf.p.arr, buf.p.idx + count, ch.charCodeAt(0), line);
      count++;
      if (ch === '\n') break;
    }
    this.writeCell(buf.p.arr, buf.p.idx + count, 0, line);

    if (isFile) src.p.file.pos = pos;
    else this.inputPos = pos;
    return buf;
  };

  /* gets：从 stdin 读一整行，去掉换行，写进 char 数组。谭浩强的书里到处是它 */
  BUILTINS.gets = function (args, line) {
    var buf = args[0];
    if (!isPtrVal(buf) || !buf.p) throw CErr('gets 的参数要是一个 char 数组', line);
    var text = this.input || '';
    var pos = this.inputPos || 0;
    var count = 0;
    while (pos < text.length && text[pos] !== '\n') {
      this.writeCell(buf.p.arr, buf.p.idx + count, text.charCodeAt(pos), line);
      pos++; count++;
    }
    if (pos < text.length && text[pos] === '\n') pos++;
    this.writeCell(buf.p.arr, buf.p.idx + count, 0, line);
    this.inputPos = pos;
    return buf;
  };

  BUILTINS.fprintf = function (args, line) {
    var f = this.getFile(args[0], line, 'fprintf');
    if (!f.writable) throw CErr('这个文件不是用写方式打开的，不能写', line);
    var s = this.formatArgs(args.slice(1), line);
    this.fileSplice(f, s, line);
    return s.length;
  };

  BUILTINS.fscanf = function (args, line) {
    var f = this.getFile(args[0], line, 'fscanf');
    var oldIn = this.input;
    var oldPos = this.inputPos;
    this.input = f.content;
    this.inputPos = f.pos;
    try {
      return BUILTINS.scanf.call(this, args.slice(1), line);
    } finally {
      f.pos = this.inputPos;
      this.input = oldIn;
      this.inputPos = oldPos;
    }
  };

  BUILTINS.feof = function (args, line) {
    var f = this.getFile(args[0], line, 'feof');
    return f.pos >= f.content.length ? 1 : 0;
  };

  BUILTINS.rewind = function (args, line) {
    var f = this.getFile(args[0], line, 'rewind');
    f.pos = 0;
    return undefined;
  };

  Interpreter.prototype.fileSplice = function (f, str, line) {
    var c = f.content;
    f.content = c.slice(0, f.pos) + str + c.slice(f.pos);
    f.pos += str.length;
    f.exists = true;
  };

  // 随机数：教材里猜数字要用
  BUILTINS.srand = function (args, line) {
    this.randSeed = this.toInt(args[0], line) >>> 0;
    return undefined;
  };

  BUILTINS.rand = function () {
    this.randSeed = (this.randSeed === undefined ? 1 : this.randSeed);
    this.randSeed = (this.randSeed * 1103515245 + 12345) & 0x7fffffff;
    return this.randSeed % 32768;
  };

  BUILTINS.putchar = function (args, line) {
    var c = this.toInt(args[0], line);
    this.write(String.fromCharCode(c));
    return c;
  };

  BUILTINS.puts = function (args, line) {
    var s = this.readCString(args[0], line);
    this.write(s + '\n');
    return 0;
  };

  BUILTINS.fflush = function () { return 0; };

  BUILTINS.exit = function (args, line) {
    throw { __exit: true, code: this.toInt(args[0], line) };
  };

  BUILTINS.malloc = function (args, line) {
    this.warn('malloc 只在表达式 (struct X *)malloc(sizeof(struct X)) 里被支持（教材的结点写法）。' +
      '写成别的形式，模拟器只能给你一块空白内存。', line, 'malloc');
    return mkPtr(this.mkStruct({ base: 'struct', tag: '__raw', ptr: 0, dims: [] }, 1, 'malloc'), 0, []);
  };

  BUILTINS.free = function () { return undefined; };

  BUILTINS.abs = function (args, line) { return Math.abs(this.toInt(args[0], line)) | 0; };
  BUILTINS.fabs = function (args, line) { return mkDbl(Math.abs(this.toNum(args[0], line))); };
  BUILTINS.sqrt = function (args, line) {
    var x = this.toNum(args[0], line);
    if (x < 0) throw CErr('sqrt 的参数是负数，结果是 nan', line);
    return mkDbl(Math.sqrt(x));
  };
  BUILTINS.pow = function (args, line) {
    return mkDbl(Math.pow(this.toNum(args[0], line), this.toNum(args[1], line)));
  };

  BUILTINS.strlen = function (args, line) {
    if (!isPtrVal(args[0])) throw CErr('strlen 要一个字符串（char 指针）', line);
    return this.readCString(args[0], line).length;
  };

  BUILTINS.strcpy = function (args, line) {
    var dst = args[0], src = args[1];
    if (!isPtrVal(dst) || !isPtrVal(src) || !dst.p || !src.p) throw CErr('strcpy 的两个参数都要是字符串', line);
    var s = this.readCString(src, line);
    for (var i = 0; i < s.length; i++) this.writeCell(dst.p.arr, dst.p.idx + i, s.charCodeAt(i), line);
    this.writeCell(dst.p.arr, dst.p.idx + s.length, 0, line);
    return dst;
  };

  BUILTINS.strcat = function (args, line) {
    var dst = args[0], src = args[1];
    if (!isPtrVal(dst) || !isPtrVal(src) || !dst.p || !src.p) throw CErr('strcat 的两个参数都要是字符串', line);
    var base = this.readCString(dst, line);
    var add = this.readCString(src, line);
    for (var i = 0; i < add.length; i++) this.writeCell(dst.p.arr, dst.p.idx + base.length + i, add.charCodeAt(i), line);
    this.writeCell(dst.p.arr, dst.p.idx + base.length + add.length, 0, line);
    return dst;
  };

  BUILTINS.strcmp = function (args, line) {
    var a = this.readCString(args[0], line);
    var b = this.readCString(args[1], line);
    if (a < b) return -1;
    if (a > b) return 1;
    return 0;
  };

  BUILTINS.getchar = function () {
    if (this.inputPos >= this.input.length) return -1;
    var c = this.input.charCodeAt(this.inputPos);
    this.inputPos++;
    return c;
  };

  BUILTINS.scanf = function (args, line) {
    if (!args.length) throw CErr('scanf 至少要一个格式串', line);
    var fmt = this.readCString(args[0], line);
    var ai = 1;
    var got = 0;
    var i = 0;
    var self = this;

    function skipSpace() {
      while (self.inputPos < self.input.length && /\s/.test(self.input[self.inputPos])) self.inputPos++;
    }

    while (i < fmt.length) {
      var c = fmt[i];
      if (/\s/.test(c)) { i++; skipSpace(); continue; }
      if (c !== '%') {
        // 普通字符必须匹配
        if (this.input[this.inputPos] !== c) break;
        this.inputPos++; i++; continue;
      }
      i++;
      if (fmt[i] === '%') { i++; continue; }
      var lenMod = '';
      while (i < fmt.length && 'lh'.indexOf(fmt[i]) >= 0) { lenMod += fmt[i]; i++; }
      if (fmt.substr(i, 3) === 'I64') { lenMod = 'I64'; i += 3; }
      var conv = fmt[i]; i++;

      if (ai >= args.length) throw CErr('scanf 里 %' + conv + ' 缺少对应的地址参数', line);

      var target = args[ai++];
      if (!isPtrVal(target)) {
        throw CErr('scanf 的第二个参数必须是地址！%' + conv + ' 这里你给的是值，要在变量前面加 &，写成 &' +
          '变量名。（这题里最常见的是漏了 &）', line);
      }
      if (!target.p) throw CErr('scanf 收到了空指针', line);

      if (conv !== 'c') skipSpace();

      if (this.inputPos >= this.input.length) break;   // 输入没了

      var start = this.inputPos;
      var text = '';

      if (conv === 'd' || conv === 'i' || conv === 'u') {
        var m = /^[+-]?\d+/.exec(this.input.slice(this.inputPos));
        if (!m) break;
        text = m[0];
        this.inputPos += text.length;
        this.writeCell(target.p.arr, target.p.idx, parseInt(text, 10) | 0, line);
        got++;
      } else if (conv === 'f' || conv === 'e' || conv === 'g') {
        var mf = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(this.input.slice(this.inputPos));
        if (!mf) break;
        text = mf[0];
        this.inputPos += text.length;
        var dv = parseFloat(text);
        if (target.p.arr.elemType === 'double') {
          this.writeCell(target.p.arr, target.p.idx, mkDbl(dv), line);
        } else {
          this.writeCell(target.p.arr, target.p.idx, dv, line);
        }
        got++;
      } else if (conv === 'c') {
        var ch = this.input[this.inputPos];
        this.inputPos++;
        this.writeCell(target.p.arr, target.p.idx, ch.charCodeAt(0), line);
        got++;
      } else if (conv === 's') {
        var ms = /^\S+/.exec(this.input.slice(this.inputPos));
        if (!ms) break;
        text = ms[0];
        this.inputPos += text.length;
        if (target.p.arr.elemType !== 'char') throw CErr('%s 需要一个 char 数组来接', line);
        for (var k = 0; k <= text.length; k++) {
          this.writeCell(target.p.arr, target.p.idx + k, k < text.length ? (text.charCodeAt(k)) : 0, line);
        }
        got++;
      } else {
        throw CErr('scanf 里不认识的格式符 %' + conv, line);
      }
    }
    return got;
  };

  /* ============================ 入口 ============================ */

  Interpreter.prototype.inferType = function (node, env) {
    switch (node.k) {
      case 'num': return { base: 'int', ptr: 0, dims: [] };
      case 'dbl': return { base: 'double', ptr: 0, dims: [] };
      case 'str': return { base: 'char', ptr: 1, dims: [] };
      case 'paren': return this.inferType(node.e, env);
      case 'id': {
        try {
          var b = this.lookup(node.name, env, node.line);
          if (b.storage && b.storage.kind === 'arr') {
            return { base: b.storage.elemType, ptr: 0, dims: b.storage.dims };
          }
          if (b.storage && b.storage.kind === 'ptr') {
            return { base: (b.type && b.type.base) || 'void', ptr: 1, dims: [] };
          }
          if (b.type) return b.type;
        } catch (e) { /* ignore */ }
        return { base: 'int', ptr: 0, dims: [] };
      }
      case 'index': {
        var t = this.inferType(node.arr, env);
        return { base: t.base, tag: t.tag, ptr: 0, dims: [] };
      }
      case 'member': {
        try {
          var mr = this.memberRef(node, env);
          return mr.field.type;
        } catch (e) { return { base: 'int', ptr: 0, dims: [] }; }
      }
      case 'un': {
        if (node.op === '&') {
          var t2 = this.inferType(node.e, env);
          return { base: t2.base, ptr: t2.ptr + 1, dims: [] };
        }
        if (node.op === '*') {
          var t3 = this.inferType(node.e, env);
          return { base: t3.base, ptr: Math.max(0, t3.ptr - 1), dims: [] };
        }
        return this.inferType(node.e, env);
      }
      case 'bin': {
        var a = this.inferType(node.l, env);
        var b2 = this.inferType(node.r, env);
        if (['==', '!=', '<', '>', '<=', '>=', '&&', '||'].indexOf(node.op) >= 0) {
          return { base: 'int', ptr: 0, dims: [] };
        }
        if (a.ptr > 0) return a;
        if (b2.ptr > 0) return b2;
        if (a.base === 'double' || b2.base === 'double') return { base: 'double', ptr: 0, dims: [] };
        return { base: 'int', ptr: 0, dims: [] };
      }
      case 'assign': return this.inferType(node.l, env);
      case 'cond': return this.inferType(node.a, env);
      case 'cast': return node.type;
      case 'sizeof': case 'sizeofType': return { base: 'int', ptr: 0, dims: [] };
      case 'call': {
        if (node.callee.k === 'id') {
          var f = this.funcs[node.callee.name];
          if (f) return f.type;
        }
        return { base: 'int', ptr: 0, dims: [] };
      }
    }
    return { base: 'int', ptr: 0, dims: [] };
  };

  MiniC.run = function (src, opts) {
    opts = opts || {};
    var result = {
      ok: false, out: '', error: null, lint: [], notes: [], warnings: [],
      steps: 0, exitCode: 0
    };

    var pre;
    try {
      pre = preprocess(src);
    } catch (e) {
      result.error = { cError: '预处理失败', line: 0, phase: '预处理' };
      return result;
    }
    result.notes = pre.notes;
    result.includes = pre.includes;

    var parser;
    try {
      var lx = new Lexer(pre.src);
      var tokens = lx.run();
      parser = new Parser(tokens);
      var ast = parser.parseProgram();
      result.lint = parser.lint.concat(lx.notes.map(function (n) {
        return { line: n.line, text: n.text, info: true };
      }));
      result.ast = ast;
    } catch (e2) {
      if (e2 && e2.cError) {
        result.error = e2;
        if (parser) result.lint = parser.lint;
        return result;
      }
      throw e2;
    }

    var it = new Interpreter();
    it.types = (parser && parser.structs) || {};
    if (opts.files) {
      it.files = Object.create(null);
      for (var fn0 in opts.files) {
        it.files[fn0] = {
          name: fn0, content: String(opts.files[fn0] == null ? '' : opts.files[fn0]),
          pos: 0, exists: true, readable: true, writable: true, mode: 'r+'
        };
      }
    }
    it.input = opts.input || '';
    if (parser && parser.enums) {
      for (var ek in parser.enums) {
        it.globals.vars[ek] = {
          type: { base: 'int', ptr: 0, dims: [] },
          storage: { kind: 'cell', type: 'int', cell: { v: parser.enums[ek] } }
        };
      }
    }
    if (opts.trace) {
      it.tracing = true;
      it.traceLimit = opts.traceLimit || 20000;
    }
    it.inputPos = 0;

    var mainFn = null;
    try {
      for (var i = 0; i < result.ast.decls.length; i++) {
        var d = result.ast.decls[i];
        if (d.k === 'func') {
          if (it.funcs[d.name]) {
            throw CErr('函数 ' + d.name + ' 定义了两次', d.line);
          }
          it.funcs[d.name] = d;
          if (d.name === 'main') mainFn = d;
        } else if (d.k === 'proto') {
          it.protos[d.name] = d;
        } else if (d.k === 'gvar') {
          it.execDecl({ k: 'decl', decls: d.decls, line: d.line }, it.globals);
        }
      }

      if (!mainFn) {
        throw CErr('程序里没有 main 函数。C 程序从 main 开始执行，一定要有 int main(void) { ... }', 1);
      }

      // main 的作用域单独起一个，并打上名字，这样调试时变量表能显示 "main"
      var mainScope = { vars: Object.create(null), parent: it.globals, __fn: 'main' };
      try {
        it.execStmts(mainFn.body.stmts, mainScope);
      } catch (sig) {
        if (sig && sig.__return) {
          result.exitCode = it.toInt(sig.value === undefined ? 0 : sig.value, mainFn.line);
        } else if (sig && sig.__exit) {
          result.exitCode = sig.code;
        } else if (sig === BREAK || sig === CONTINUE) {
          throw CErr('break / continue 不在循环里（这是语法错误，不是运行时错误）', 1);
        } else {
          throw sig;
        }
      }
    } catch (e3) {
      if (e3 && e3.cError) {
        result.error = e3;
        result.out = it.out.join('');
        result.warnings = it.warnings;
        result.steps = it.steps;
        result.trace = it.trace;
        result.files = it.collectFiles();
        return result;
      }
      throw e3;
    }

    result.ok = true;
    result.out = it.out.join('');
    result.warnings = it.warnings;
    result.steps = it.steps;
    result.trace = it.trace;
    result.files = it.collectFiles();
    if (result.warnings.length) {
      result.notes = result.notes.concat(result.warnings.map(function (w) {
        return { line: w.line, text: w.text };
      }));
    }
    return result;
  };


  /* ============================ 静态名字检查 ============================ */
  /* 真 VC2010 在"编译期"就会报未声明的变量（C2065），而不是等运行。
     这里做一个轻量的作用域遍历，尽量只报确定的问题，不产生误报。 */

  var BUILTIN_NAMES = Object.keys(BUILTINS);
  var IMPLICIT_OK = { NULL: 1, EOF: 1, stdin: 1, stdout: 1 };

  function checkNames(ast) {
    var errors = [];
    var warns = [];
    var globals = Object.create(null);
    var funcs = Object.create(null);
    var i, j, d;

    for (i = 0; i < ast.decls.length; i++) {
      d = ast.decls[i];
      if (d.k === 'func' || d.k === 'proto') funcs[d.name] = d;
      if (d.k === 'gvar') {
        for (j = 0; j < d.decls.length; j++) globals[d.decls[j].name] = true;
      }
    }

    function has(name, scopes) {
      if (IMPLICIT_OK[name]) return true;
      if (globals[name]) return true;
      for (var s = scopes.length - 1; s >= 0; s--) {
        if (scopes[s][name]) return true;
      }
      return false;
    }

    function walkExpr(node, scopes) {
      if (!node) return;
      switch (node.k) {
        case 'id':
          if (!has(node.name, scopes)) {
            errors.push({
              line: node.line,
              text: '变量 "' + node.name + '" 没有声明过（VC2010 会报 error C2065）。检查拼写，或者是不是忘了 int 声明。'
            });
          }
          return;
        case 'call':
          if (node.callee.k === 'id') {
            var fn = node.callee.name;
            if (!funcs[fn] && BUILTIN_NAMES.indexOf(fn) < 0) {
              warns.push({
                line: node.line,
                text: '函数 "' + fn + '" 没有定义过（VC2010 会给 warning C4013，链接时会报 LNK2019 找不到符号）。'
              });
            }
          } else {
            walkExpr(node.callee, scopes);
          }
          for (var a = 0; a < node.args.length; a++) walkExpr(node.args[a], scopes);
          return;
        case 'paren': walkExpr(node.e, scopes); return;
        case 'un': case 'post': walkExpr(node.e, scopes); return;
        case 'bin': case 'comma': walkExpr(node.l, scopes); walkExpr(node.r, scopes); return;
        case 'assign': walkExpr(node.l, scopes); walkExpr(node.r, scopes); return;
        case 'cond': walkExpr(node.c, scopes); walkExpr(node.a, scopes); walkExpr(node.b, scopes); return;
        case 'cast': case 'sizeof': walkExpr(node.e, scopes); return;
        case 'index': walkExpr(node.arr, scopes); walkExpr(node.idx, scopes); return;
        case 'member': walkExpr(node.obj, scopes); return;
        default: return;
      }
    }

    function walkStmt(node, scopes) {
      if (!node) return;
      var k, m;
      switch (node.k) {
        case 'block':
          scopes.push(Object.create(null));
          for (k = 0; k < node.stmts.length; k++) walkStmt(node.stmts[k], scopes);
          scopes.pop();
          return;
        case 'decl':
          // 初始化表达式先检查（此时变量自己还没进作用域，和 C 的行为一致）
          for (k = 0; k < node.decls.length; k++) {
            if (node.decls[k].init) {
              walkExpr(node.decls[k].init, scopes);
              if (node.decls[k].init.k === 'initList') {
                for (m = 0; m < node.decls[k].init.items.length; m++) {
                  var item = node.decls[k].init.items[m];
                  if (item.k !== 'initList') walkExpr(item, scopes);
                }
              }
            }
          }
          for (k = 0; k < node.decls.length; k++) scopes[scopes.length - 1][node.decls[k].name] = true;
          return;
        case 'expr': walkExpr(node.expr, scopes); return;
        case 'if': walkExpr(node.cond, scopes); walkStmt(node.then, scopes); walkStmt(node.els, scopes); return;
        case 'while': walkExpr(node.cond, scopes); walkStmt(node.body, scopes); return;
        case 'dowhile': walkStmt(node.body, scopes); walkExpr(node.cond, scopes); return;
        case 'for':
          scopes.push(Object.create(null));
          if (node.init) {
            if (node.init.k === 'decl') walkStmt(node.init, scopes);
            else walkExpr(node.init, scopes);
          }
          if (node.cond) walkExpr(node.cond, scopes);
          if (node.step) walkExpr(node.step, scopes);
          walkStmt(node.body, scopes);
          scopes.pop();
          return;
        case 'switch':
          walkExpr(node.sub, scopes);
          for (k = 0; k < node.cases.length; k++) {
            for (m = 0; m < node.cases[k].stmts.length; m++) walkStmt(node.cases[k].stmts[m], scopes);
          }
          return;
        case 'return': if (node.value) walkExpr(node.value, scopes); return;
        default: return;
      }
    }

    for (i = 0; i < ast.decls.length; i++) {
      d = ast.decls[i];
      if (d.k === 'gvar') {
        walkStmt({ k: 'decl', decls: d.decls, line: d.line }, [Object.create(null)]);
      } else if (d.k === 'func') {
        var params = Object.create(null);
        for (j = 0; j < d.params.length; j++) {
          if (d.params[j].name) params[d.params[j].name] = true;
        }
        walkStmt(d.body, [params]);
      }
    }

    return { errors: errors, warns: warns };
  }

  /* 调试模式：跑一次，同时把每一步的行号、函数、变量值都录下来。
     前端拿到轨迹后，单步只是在数组里移动下标，所以是瞬时的。 */
  MiniC.debug = function (src, opts) {
    var o = {
      input: (opts && opts.input) || '',
      files: (opts && opts.files) || null,
      trace: true,
      traceLimit: (opts && opts.traceLimit) || 20000
    };
    var r = MiniC.run(src, o);
    r.trace = r.trace || [];
    return r;
  };

  MiniC.parseOnly = function (src) {
    var res = { ok: true, error: null, lint: [], notes: [], nameErrors: [], nameWarns: [] };
    try {
      var pre = preprocess(src);
      res.notes = pre.notes;
      var lx = new Lexer(pre.src);
      var tokens = lx.run();
      var p = new Parser(tokens);
      var ast = p.parseProgram();
      res.lint = p.lint.concat(lx.notes.map(function (n) { return { line: n.line, text: n.text, info: true }; }));
      var nc = checkNames(ast);
      res.nameErrors = nc.errors;
      res.nameWarns = nc.warns;
      if (nc.errors.length) res.ok = false;
    } catch (e) {
      if (e && e.cError) { res.ok = false; res.error = e; }
      else throw e;
    }
    return res;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = root.MiniC;

})(typeof globalThis !== 'undefined' ? globalThis : this);
