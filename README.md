# 关帝灵签民俗文献

泉州通淮关岳庙《关圣灵签》一百签的民俗文献数字化展示与自省工具。项目提供**单文件 HTML 网页**、**微信小程序工程**与 **Android APK** 三种形态，可离线求签、解签、查阅百签谱并保存个人签录。

> 签为古人劝善之语：是提醒，不是定数。本程序不含任何宗教仪式、募捐或付费解签，不收集、不上传个人信息；内容不构成医疗、法律、投资或心理建议。

![主推头像：朱印「靈籤」](avatar/主推_朱印灵签_512.png)

## 功能特性

- **四步求签**：起心（选问事类别、写所问与称呼）→ 掷筊问允（圣杯才可抽）→ 摇签（1–100 等概率取号）→ 再掷筊确认 → 签票解签。
- **签票解签**：总断按吉格定调并高亮对应圣意；完整展示签诗、圣意、解曰、释义、东坡解、碧仙注、占验与签题故事。底本原缺的故事如实标注，不编造。
- **百签谱**：按吉格筛选，按签号、签题、干支、诗句、典故检索。
- **签录**：保存在本机（浏览器 `localStorage` / 微信本地存储），可回看、清空；网页版与 Android 版可将签票导出为 720×1080 的 PNG 图片。
- **三端同源**：网页版与 Android 版共用 `site/index.html`；小程序工程使用同一份 100 签数据与解签规则。

## 快速体验

| 形态 | 入口 | 说明 |
| --- | --- | --- |
| 单文件网页 | [`关帝灵签_最新版.html`](关帝灵签_最新版.html) | 双击用浏览器打开即可，完全离线；内容与 `site/index.html` 逐字节一致 |
| H5 站点源码 | [`site/index.html`](site/index.html) | 用于部署静态站点，含访问统计脚本与页面描述 |
| Android APK | [`dist/关帝灵签_v1.0.0.apk`](dist/关帝灵签_v1.0.0.apk) | Android 7.0+，离线 WebView 壳，导出签图保存到相册 `Pictures/关帝灵签` |
| 微信小程序 | [`miniprogram/`](miniprogram/) | 用微信开发者工具导入；正式发布需完成小程序注册、认证与备案 |

H5 线上预览：<https://guandi-lingqian-h5.app.workbuddy.host/?sharecode=CTZ6Z4SFNN>

## 目录结构

```text
.
├── README.md                       本说明
├── .gitignore                      依赖、构建缓存与签名材料的忽略规则
├── 关帝灵签_最新版.html            当前最新版单文件页面（与 site/index.html 相同）
├── 关帝灵签_求签解签.html          早期模板构建产物（保留备查）
├── site/
│   └── index.html                  H5 / 单文件网页最新版源文件
├── app/
│   ├── template.html               网页模板（含 __SIGNS_JSON__ 占位符）
│   ├── build.py                    模板构建脚本：模板 + 签文数据 → 单文件 HTML
│   └── mp_test/run.js              小程序离线模拟测试（48 项断言）
├── miniprogram/                    微信小程序原生工程
│   ├── app.js / app.json / app.wxss
│   ├── data/signs.js               100 签数据（CommonJS 模块）
│   ├── utils/                      匹配规则、随机数、存储、签图绘制
│   └── pages/                      home 求签 / result 签票 / index 百签谱 / history 签录 / about 凡例
├── android/                        Android WebView 壳工程（无 Gradle 构建）
│   ├── build.py                    aapt2 / javac / d8 / zipalign / apksigner 打包脚本
│   ├── make_icons.py               由头像生成各密度启动图标
│   └── app/src/main/               Manifest、Java 源码、资源、assets/index.html
├── avatar/                         头像源文件（SVG）、生成脚本与 PNG 成品
├── research/
│   ├── guandi_100.json             整理后的 100 签结构化数据
│   └── source_guandi_full_v2.json  百签全本原始归档
└── dist/
    ├── 关帝灵签_v1.0.0.apk         已签名 Android 安装包
    └── 图标预览（模拟系统裁切）.png
```

## 数据底本

- 底本：泉州通淮关岳庙《关圣灵签》百签新近校订全本，共 100 签。
- 每签字段：`id`（签号）、`ganzhi`（干支）、`luck`（吉格）、`name`（签题）、`poem`（七言签诗）、`shengyi`（圣意）、`jieyue`（解曰）、`shiyi`（释义）、`dongpo`（东坡解）、`bixian`（碧仙注）、`zhanyan`（占验）、`gushi`（签题故事）。
- 吉格分布：大吉 3、上上 10、上吉 14、中吉 8、中平 38、下下 27。
- 底本原缺：第 67、74、80、88、95 签故事原缺（第 79 签仅存后人按语），页面与数据均如实标注。
- 历史别本另有 101 签本，与本百签本互有异文；本项目一以新校百签全本为准，不与他本混用。

## 构建与二次开发

### 1. 直接使用 / 部署网页

`site/index.html` 是自包含的单文件页面，不依赖外部字体、图片或脚本，可直接双击打开，也可把 `site/` 目录作为静态站点根目录发布。修改页面后，同步复制为根目录的 `关帝灵签_最新版.html` 即可。

### 2. 模板构建链（早期版本）

```bash
python app/build.py
```

脚本读取 `research/guandi_100.json` 与 `app/template.html`，校验 100 签字段完整后生成 `关帝灵签_求签解签.html`。该产物对应早期版本；当前最新页面以 `site/index.html` 为准。

### 3. 微信小程序

1. 用微信开发者工具导入 `miniprogram/`（`project.config.json` 中 `appid` 为测试号占位，正式发布时改成自己的 AppID）。
2. 在 `miniprogram/` 下执行 `npm install` 安装唯一的运行依赖 `@tencent-ai/workbuddy-analytics`（`node_modules/` 不随仓库提交）。
3. 离线逻辑测试（在仓库根目录执行）：

```bash
node app/mp_test/run.js
```

测试覆盖 100 签数据完整性、分类匹配、吉格统计与关键文案断言，共 48 项。

### 4. Android APK

`android/build.py` 不依赖 Gradle，直接调用 Android SDK 命令行工具：

- JDK 17（`java` / `javac` / `keytool`）
- Android SDK Build-Tools 34.0.0（`aapt2` / `d8` / `zipalign` / `apksigner`）
- Android SDK Platform 35（`android.jar`）

默认在 `~/.workbuddy/cache/android-toolchain/` 查找工具链（目录约定见脚本顶部），也可用环境变量 `GUANDI_TOOLCHAIN` 指向自己的工具链目录。准备好后执行：

```bash
python android/build.py
```

脚本会把 `site/index.html` 同步到 `android/app/src/main/assets/index.html`，再生成 `dist/关帝灵签_v<版本>.apk`。

**签名说明**：发布签名用的 `android/keystore/guandi-release.keystore` 属于私有签名材料，**不随本仓库提供**，并已在 `.gitignore` 中忽略。自行构建前需生成自己的 keystore（别名 `guandi`），并把 `android/build.py` 中的 `KEY_PASS` 改为你的口令；升级安装必须沿用同一份 keystore，否则手机会拒绝覆盖安装。

APK 基本信息：应用名「关帝灵签」，包名 `com.guandi.lingqian`，版本 1.0.0（versionCode 1），minSdk 24，targetSdk 34，竖屏；导出图片走 `MediaStore` 写入相册，Android 9 及以下才申请存储权限；不申请联网以外的敏感权限。

## 技术要点

- **等概率抽签**：网页版使用 `crypto.getRandomValues`，小程序使用 `wx.getRandomValues`，均为 1–100 拒绝采样，无吉凶权重，不因重抽偏向好签。
- **分类匹配**：按问事类别（自身、功名、财运、婚姻、健康、出行、官司等 12 类）在「圣意」三字句中关键词匹配，未命中时回退到解曰、释义、占验中找对应句，再回退到百事/凡百等通用句。
- **离线可用**：网页无外部资源请求；Android 版通过本地 `file:///android_asset/index.html` 加载页面，并用 JS 桥接相册保存、剪贴板与返回键。
- **隐私**：无后端、无账号体系，签录只写入本机存储；H5 版本仅加载访问统计脚本。

## 内容口径

页面自撰文案采用「民俗文献体验」口径：称「问事 / 静心 / 掷筊 / 圣杯 / 签票」，不使用宗教仪轨、捐献或诱导分享表述；古籍原文（签诗、圣意、解曰、释义、占验、故事等）保持底本原貌，不作改写。各页脚注明「民俗文献体验 · 非宗教活动 · 非医疗、法律、投资或心理建议」。

## 致谢与说明

- 签文底本：泉州通淮关岳庙《关圣灵签》百签本；整理数据与页面由本项目维护。
- 头像由 `avatar/gen.py` 以 SVG 源码渲染生成，主推方案为朱印「靈籤」。
- 本仓库用于学习、阅读与民俗文献整理交流，未附开源许可证；如需转载、再分发或商用，请先自行确认底本与素材的授权。
