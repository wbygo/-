# Architecture

`HistoryReel` 的目标是本地生成历史人物短视频素材，最终形成：

```text
历史人物输入 -> AI 讲稿 -> 动态 PPT -> 配音 -> 字幕 -> MP4
```

当前第一版实现桌面应用、低成本配音链路和竖屏 MP4 生成。Electron 负责桌面窗口，Node.js 主进程负责本地文件和生成流程，配音通过 Python 版 `edge-tts` 调用 Edge 在线朗读声音，视频由 SVG/PNG PPT 页面和 FFmpeg 合成：

```text
文本 / 历史人物
  -> 生成讲稿草稿
  -> Edge TTS 生成 narration.mp3
  -> 本地估算 subtitles.srt
  -> 渲染 PPT 图片
  -> 逐句生成音频和对应字幕画面
  -> FFmpeg 合成 final.mp4
  -> 导出剪映素材包
```

## Core Modules

- `desktop/main.ts`：Electron 主进程和 IPC。
- `app/preload.cjs`：安全暴露桌面 API。
- `app/renderer/`：桌面界面。
- `commands/tts.ts`：直接测试 Edge TTS。
- `commands/voices.ts`：列出可用 Edge 声音。
- `commands/generate.ts`：生成历史人物素材包。
- `lib/llm.ts`：DeepSeek / OpenAI 兼容接口脚本生成。
- `lib/render/slides.ts`：SVG PPT 页面渲染为 PNG。
- `lib/video.ts`：分镜音频、PPT 画面和 MP4 合成。
- `lib/tts/edgeTtsProvider.ts`：Edge TTS Provider。
- `lib/subtitles.ts`：句级字幕估算。
- `lib/script.ts`：第一版讲稿草稿生成。

## Planned Video Pipeline

```text
script.json
  -> scene timeline
  -> Remotion renders 1080x1920 dynamic slides
  -> FFmpeg merges audio and subtitles
  -> final.mp4
```

## TTS Strategy

第一版使用 Python 版 `edge-tts`，原因：

- 不需要 API Key。
- 成本低。
- 中文声音质量可以接受。
- 适合本地开源项目快速验证。

后续会保留 Provider 接口，方便接入火山、腾讯云、Azure 或 OpenAI TTS。
