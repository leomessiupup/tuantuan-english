<img src="icons/icon-192.png" width="72" height="72" alt="">

# 团团英语岛

给 2–12 岁孩子的「边玩边学」英语小岛。内容跟着学校课本走：三至六年级默认是**湘鲁版**（湖南教育出版社 / 山东教育出版社，三年级起点），也可以切换成人教版 PEP；再加上幼儿启蒙和一二年级的预备内容。每个单元都是一组小游戏。

- 手机、平板、学习机都能用，竖屏横屏都可以
- 不联网、不注册、没有广告；学习记录只存在孩子自己的设备上
- 所有单词和句子都有预先生成好的英语朗读，不依赖设备的语音功能

**在线打开：** https://leomessiupup.github.io/tuantuan-english/ （iPhone 用 Safari 打开后「分享 → 添加到主屏幕」）
**安卓安装包：** [Releases](https://github.com/leomessiupup/tuantuan-english/releases/latest)

## 学什么

| 阶段 | 适合年龄 | 内容 |
| --- | --- | --- |
| 启蒙乐园 | 2–5 岁 | 字母王国（26 个字母 + 描红）、14 个主题：颜色、动物、水果、身体、家人、数字…… |
| 一、二年级 | 6–8 岁 | 人教版《英语（新起点）》一年级上册 ~ 二年级下册（湘鲁版从三年级才开始，这部分当作预备） |
| 三 ~ 六年级 | 8–12 岁 | **湘鲁版**《英语》三年级上册 ~ 六年级下册，共 8 册 74 个单元 |

**湘鲁版用的是哪一版：**

- 三上、三下、四上、四下、五上、六上：2024 年起启用的**新版**（每册 3 个模块、9 个单元）。例如三年级上册 Unit 8 是 *How many dogs are there?*（数字 1–10）。
- 五下、六下：新版课本 2027 年春季才出版，目前放的是**旧版**（每册 10 个单元）的内容，新书到手后需要更新（见下文「改内容」）。
- 单词按课本后面的 *Words and Expressions in Each Unit* 整理；每单元的句子取自单元标题、*Language focus* 和 *Listen and read* 对话。

**其他教材：** 在「家长中心 → 教材（三～六年级）」里可以换成人教版 PEP 新版（2024 起）或旧版（2012）。看课本封底的出版社就知道该选哪个。

带蓝色标记的是课本里的黑体**重点词**（要求会听、会说、会读、会写）。

## 怎么玩

每个单元有 5–7 个小游戏，每个最多拿 3 颗星：

| 游戏 | 练什么 |
| --- | --- |
| 📖 学一学 | 看图、听发音、认识单词和句子 |
| ✏️ 字母描红 | 用手指写字母（字母单元） |
| 🎈 戳气球 | 听声音，戳对的气球 |
| 🃏 翻牌配对 | 图片和单词配对 |
| 🔨 打地鼠 | 看图找单词，要快 |
| 🔤 拼单词 | 把字母排成单词（一年级起） |
| 🚂 句子小火车 | 把单词排成句子（一年级起） |
| 👾 打怪闯关 | 综合小测验，答对打怪兽 |

年龄越小题目越简单：启蒙阶段只看图听音、没有扣分；高年级有拼写、句子和限定的「生命值」。

- **🔁 复习**：按记忆曲线（1、2、4、7、15 天）把快忘的词送回来——「喂团团吃竹子」。
- **🎁 扭蛋机**：玩游戏赚金币，换贴纸（6 套 72 张）。
- **👨‍👩‍👧 家长中心**（要先答一道乘法题）：学习报告、薄弱单词、切换年级和教材、**护眼休息提醒**（默认连续 20 分钟提醒休息 1 分钟）、多个孩子的档案、备份与恢复。

## 装到设备上

### 安卓手机 / 平板 / 步步高学习机 —— 安装包

安装包在 `dist/tuantuan-english.apk`（约 22 MB，全部内容和语音都在里面，装好后完全离线）。

1. 把 APK 发到设备上：微信/QQ「文件传输助手」、U 盘、数据线都可以；或者在电脑上运行 `node tools/serve.mjs 8080`，然后在设备浏览器里打开屏幕上显示的「安卓安装包」地址下载。
2. 点开安装，按提示允许「安装未知来源应用」。
3. **步步高 S10**：学习机默认不让装外部应用。需要在「家长管理」里用家长密码开启安装权限（不同系统版本入口略有不同，一般在 家长管理 → 应用管理 / 安装应用 里）。如果系统完全禁止安装，就用下面的浏览器方式。

安装包支持安卓 5.0 及以上，不申请任何权限。已在安卓 11 和安卓 8.1（很老的浏览器内核）的平板模拟器上实际装机跑过全部游戏。

重新打包：`bash tools/android/build-apk.sh`（需要 JDK 和 Android SDK，见脚本开头的说明）。
签名密钥在 `tools/android/release.keystore`，**请留好**：以后出新版本要用同一把密钥，才能直接覆盖安装、不丢学习记录。

### iPhone / iPad —— 添加到主屏幕

苹果设备不能直接装安装包，用网页版：用 **Safari** 打开网址 → 点「分享」→「添加到主屏幕」，之后就和普通 App 一样全屏打开。

网址有两种来源：

**① 家里的电脑临时当服务器（马上能用，电脑要开着）**

```bash
node tools/serve.mjs 8080
```

屏幕上会显示一个 `http://192.168.x.x:8080` 这样的地址，同一个 Wi‑Fi 下的任何设备用浏览器打开即可。

**② 放到一个 HTTPS 网站上（推荐，一劳永逸）**

这是纯静态网页，没有后端。把整个文件夹（`index.html`、`css/`、`js/`、`audio/`、`icons/`、`manifest.webmanifest`、`sw.js`）传到任何一个支持 HTTPS 的静态托管上即可，例如 GitHub Pages、Cloudflare Pages、Vercel、自己的服务器。

通过 HTTPS 打开后会自动成为可离线使用的应用：第一次打开后，在「家长中心 → 离线语音」点一次「下载全部语音」，之后没有网络也能玩。

> 注意：学习记录保存在「设备 + 网址」上。换了网址（比如从局域网地址换到正式网址），记录不会自动跟过去——在家长中心用「备份 / 恢复」搬一下即可。

## 改内容

所有课程内容都在 `js/data/` 里，是很简单的文本格式：

```js
{ t: 'Hello!', z: '你好', i: '👋',
  w: '*ruler|尺子|📏; *pencil|铅笔|✏️; eraser|橡皮',     // 英文|中文|图片(emoji)；* 表示重点词
  s: ['Hello, I\'m Wu Binbin.|你好，我是吴彬彬。'] }        // 句子|中文
```

改完之后运行（需要 macOS）：

```bash
node tools/build.mjs          # 只生成新增/改动的语音，并更新离线缓存清单
node tools/build.mjs --check  # 只检查内容格式，不生成
```

### 朗读的声音

朗读用的是 [Kokoro](https://github.com/hexgrad/kokoro)：一个在本机运行的开源神经网络语音模型（Apache 2.0 许可），比 macOS 自带的声音自然得多，生成时不需要联网，也不用任何账号。默认音色是美式女声 `af_heart`，中文提示用 `zf_001`。

第一次生成前要装一次环境（连模型约 2 GB，都放在 `.toolchain/` 里，不会动系统的 Python）：

```bash
mkdir -p .toolchain/uv && curl -sL https://github.com/astral-sh/uv/releases/latest/download/uv-aarch64-apple-darwin.tar.gz | tar xz --strip-components=1 -C .toolchain/uv
export UV_CACHE_DIR=$PWD/.toolchain/uv-cache UV_PYTHON_INSTALL_DIR=$PWD/.toolchain/uv-python
.toolchain/uv/uv venv --python 3.12 .toolchain/tts-venv
.toolchain/uv/uv pip install --python .toolchain/tts-venv/bin/python "kokoro>=0.9.4" soundfile "misaki[en,zh]" pip
```

装好后 `node tools/build.mjs` 会自动用它（模型第一次运行时自动下载）。换音色：

```bash
VOICE=af_bella node tools/build.mjs      # 其他试过可用的: af_sarah、am_michael（男声）。英式音色（bf_ 开头）结尾有杂音，暂不建议
```

没装这个环境时，构建脚本会退回 macOS 自带的 `say`（`TTS=say node tools/build.mjs` 也可以强制用它），声音比较机械。

读错的词在 `tools/tts/kokoro_tts.py` 开头的 `SAY` 表里改（写音标）。

之后重新打包 APK / 重新上传网站即可。

## 目录

```
index.html              入口
css/app.css             样式
js/data/*.js            课程内容（按教材分册；50~53 是湘鲁版，30~43 是人教版 PEP）
js/games.js             8 种游戏
js/ui.js                页面：首页、单元、复习、贴纸册、家长中心
js/store.js             存档与记忆曲线
js/audio.js             朗读与音效
audio/*.m4a             预生成的朗读
tools/build.mjs         语音生成 + 离线清单
tools/tts/kokoro_tts.py 调用 Kokoro 生成朗读（读音修正表也在这里）
tools/serve.mjs         局域网小服务器
tools/android/          安卓外壳（一个全屏 WebView）与打包脚本
tools/e2e/              浏览器自动化测试
```

## 测试

```bash
node tools/serve.mjs 8765 &
cd tools/e2e && npm install
node all.mjs        # 把所有单元的每个游戏都打开一遍，检查题目与选项
node smoke.mjs g3   # 像孩子一样完整玩一遍（可换 pre / g1 / g5 …）
node more.mjs       # 各种屏幕尺寸、描红、闯关失败、存档等
node audio.mjs      # 真实播放语音，检查有没有缺失的音频
```

在安卓模拟器 / 真机上排查问题：`DEBUG=1 bash tools/android/build-apk.sh` 会另外生成一个可远程调试的安装包，装上后用电脑 Chrome 打开 `chrome://inspect` 即可查看。

写页面时要照顾旧设备（学习机的系统往往很老），踩过的坑都写在了代码注释里：不用 `gap`/`aspect-ratio`/`clamp()`；`env()` 要用 `@supports` 包起来；`<button>` 不能当弹性布局容器；emoji 字号不能超过 256 物理像素；画布面积不能超过 256×256。

## 说明

- 本项目是家庭自用的学习辅助工具，单词表和句型整理自教材（湘鲁版、人教版）的目录与单元词汇表，不包含课本插图和录音。
- 湘鲁版的词表来自公开的教材同步资料，没有逐页对照纸质课本；如果发现和孩子的课本有出入，直接改 `js/data/50-xl-3.js` ~ `53-xl-6.js` 即可。
- 朗读是电脑合成的美式发音（Kokoro 神经网络语音），适合跟读认词；语音语调请以课本配套录音为准。
