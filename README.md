# HistoryReel

输入一个历史人物，一键生成适合短视频平台使用的竖屏讲解视频。

第一版是本地桌面应用：打开窗口，输入历史人物，选择中文声音，点击生成。应用会生成讲稿、PPT 式画面、配音、字幕素材和 `final.mp4`。配音使用 Microsoft Edge 在线朗读声音，不需要 TTS API Key。

## 当前能力

- 桌面窗口输入历史人物。
- 可选 DeepSeek / OpenAI 兼容大模型 API 生成更精彩讲稿。
- 可自动生成 10 条统一风格的 ChatGPT 生图提示词。
- 可导入外部生成的 9:16 图片素材，按 4/6/8 秒自动切换背景。
- 选择 Edge 中文配音声音。
- 生成第一版讲稿、字幕、配音、PPT 图片和竖屏 MP4。
- 视频按句生成音频和字幕，屏幕字幕与当前语音逐句对应。
- 在应用内试听配音。
- 一键定位视频文件、打开项目目录和剪映素材包。

后续会继续加入：

- 动态 PPT 式竖屏视频。
- Remotion + FFmpeg 自动合成 MP4。
- AI 生成历史人物讲稿。
- 字幕样式、BGM、封面图。

## 安装

```bash
npm install
pip install -r requirements.txt
```

需要本机有 Python。默认使用 `python -m edge_tts`，如果你的 Python 命令不是 `python`，可以设置：

```bash
set PYTHON_BIN=python
```

## 打开桌面应用

```bash
npm run desktop
```

Windows 上也可以双击项目里的：

```text
HistoryReel.cmd
```

或者使用桌面快捷方式 `HistoryReel`。

桌面应用里可以选择：

- `DeepSeek`：填写 API Key 后生成更自然的历史人物讲稿。
- `OpenAI 兼容接口`：可接 OpenAI 或其他兼容 `/chat/completions` 的服务。

当前版本已移除本地模板模式。讲稿和生图提示词都必须通过你配置的第三方大模型 API 生成。

API 配置可以在桌面应用里点击“保存 API 配置”持久化。配置会保存在系统用户数据目录，不会写入项目仓库。

建议视觉素材流程：

```text
在 HistoryReel 里点击“生成生图提示词”
  -> 应用先生成视频脚本和分镜
  -> 右侧显示每个分镜对应的字幕和生图提示词，点击复制全部
  -> 粘贴到 ChatGPT / 即梦 / 豆包 / 通义万相 / Midjourney
  -> 一次性生成 8-12 张 9:16 图片；如果不能打包文件夹，就按顺序逐张下载
  -> 在 HistoryReel 里点击“选择文件夹”或“选择图片”
  -> 默认按下载/修改时间排序，也可切换为按文件名排序
  -> 应用按分镜顺序匹配图片、字幕和配音
  -> 一键生成 final.mp4
```

图片尽量不要自带大段文字，应用会自动叠加当前语音对应字幕。生成视频时会复用生成提示词时的同一份分镜，避免图片和字幕脱节。

## 命令行调试

```bash
npm run dev -- tts "今天我们来讲一位历史人物：李白。" -o projects/test.mp3
```

默认中文声音：

```text
zh-CN-YunxiNeural
```

也可以切换女声：

```bash
npm run dev -- tts "今天我们来讲一位历史人物：武则天。" -v zh-CN-XiaoxiaoNeural -o projects/wuzetian.mp3
```

## 查看可用中文声音

```bash
npm run dev -- voices --locale zh-CN
```

## 生成人物讲解素材包

```bash
npm run dev -- generate "李白"
```

输出示例：

```text
projects/
  李白-20260701-193000/
    script.json
    narration.txt
    subtitles.srt
    assets/
      slides/
        scene-01.png
    audio/
      narration.mp3
    capcut-pack/
      narration.txt
      subtitles.srt
    output/
      final.mp4
```

`capcut-pack` 可以导入剪映继续做字幕样式、BGM 和二次剪辑。

## 验证

```bash
npm run build
npm run smoke:desktop
```

构建后仍然可以运行命令行调试：

```bash
node dist/index.js tts "测试文本" -o projects/test.mp3
```

## 项目路线

```text
Phase 1: 桌面应用 + Edge TTS 配音 + PPT 式 MP4
Phase 2: 更强 AI 历史讲稿生成
Phase 3: 更丰富动态模板、BGM、封面
Phase 4: 字幕逐字高亮和更细的时间轴精校
Phase 5: 打包成 Windows 安装包
```

## 成本策略

成本策略：

- 讲稿和生图提示词：使用你配置的第三方大模型 API。
- 配音：Edge 在线朗读声音，不需要 TTS API Key。
- 字幕：本地根据讲稿估算生成 SRT。
- 后期：导出剪映素材包，允许低成本润色。
