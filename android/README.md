# 砺石 · Android WebView 外壳

把 https://github.com/JrYu-git/akmon 的 `web/` 打包成 APK，不重写前端。

## 构建

### 最省事：让 GitHub Actions 打

push 到 main（改了 `web/` 或 `android/` 就会触发），或手动点 Actions → Build APK。
产物在 Actions 页面的 Artifacts 里，下载安装即可。

### 本地打（需要 Android SDK + JDK 17）

```bash
gradle -p android assembleDebug
```

网页资源会在构建时自动从仓库根目录的 `web/` 同步进来，**不要手动往
`app/src/main/assets/web/` 里拷文件**（那个目录已经不进 git 了）。

### 手机上打（ARM64 proot）

本机为 ARM64 Ubuntu（proot），Android 官方 aapt2 只有 x86_64，
`build.sh` 会自动加上 Debian aapt2 的覆盖参数：

```bash
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-arm64
export ANDROID_HOME=/root/android-sdk
export ANDROID_SDK_ROOT=/root/android-sdk
/root/gradle-8.7/bin/gradle assembleDebug
```

产物：`app/build/outputs/apk/debug/app-debug.apk`

- 包名：`com.lishi.akmon`
- minSdk 24 / targetSdk 34 / compileSdk 34
- Gradle 8.7 + AGP 8.4.2 + JDK 17
- 依赖：`androidx.webkit:webkit:1.8.0`（WebViewAssetLoader）

## 结构

- `MainActivity.java`：唯一的 Activity，WebView + WebViewAssetLoader
  （`https://appassets.androidplatform.net/assets/web/index.html`），
  返回键、blob 下载桥、DownloadManager、文件选择、存储权限。
- `web/`（仓库根目录）：网页本体，唯一来源。打包时复制成 `assets/web/`，
  再把 `web-mobile/` 里的 `mobile.css` / `mobile.js` 叠上去、并注入两个标签。
  桌面浏览器加载仓库里那份 `index.html`，不会带上手机补丁。
- `res/`：砺石应用名与图标（由 `assets/icon.png` 生成 5 档 mipmap）。

## 移动端改造

`mobile.css` 在 `<820px`（以及横屏矮屏 `<=960px` 且高度 `<520px`）时：

- 三栏改单栏；解决方案树变左侧抽屉；教学面板全屏切换
- 顶部固定切换条：代码 / 课程 / 练习 / 自测 / 问老师 / 题库 / 沙盒 / 调试 / 文件
- 输出面板变底部抽屉，右下角「输出」或面板内 ▾ 一键开合
- 代码区横向滚动不换行；正文 15–16px；可点元素 44px
- `mobile.js` 只做外壳：转发点击给原来的 `.ttab/.btab`，不改 app.js 逻辑

## 说明

- 原仓库 `web/test/`、`web/预览-*.png`、`web/本地代理.py`、装模型脚本
  没有打进 APK：它们不被 index.html 引用（预览图共 4.7MB）。
- 问老师的 AI 接口需要联网；应用已允许明文 HTTP（本地 Ollama / 代理）。
