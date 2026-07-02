import { generateHistoricalScript } from "./llm.js";
import type { ImagePromptItem, LlmConfig, Scene, VideoScript } from "../types/index.js";

export type ImagePromptPackInput = {
  person: string;
  llm?: LlmConfig;
};

export type ImagePromptPackResult = {
  script: VideoScript;
  prompts: ImagePromptItem[];
  batchInstruction: string;
};

export async function createImagePromptPack(
  input: ImagePromptPackInput
): Promise<ImagePromptPackResult> {
  const script = await generateHistoricalScript(input.person, input.llm);
  const prompts = buildSceneImagePrompts(script);

  return {
    script,
    prompts,
    batchInstruction: buildBatchInstruction(prompts.length)
  };
}

function buildSceneImagePrompts(script: VideoScript): ImagePromptItem[] {
  return script.scenes.map((scene) => ({
    sceneId: scene.id,
    title: scene.title,
    subtitle: scene.subtitle ?? "",
    narration: scene.narration,
    prompt: buildPromptForScene(script, scene)
  }));
}

function buildPromptForScene(script: VideoScript, scene: Scene): string {
  const visual = scene.visualPrompt?.trim() || scene.subtitle || scene.title;
  return [
    "9:16竖屏构图，电影感国风历史插画，适合抖音历史人物讲解视频背景。",
    `历史人物：${script.person}。`,
    `当前分镜：${scene.title}。`,
    scene.subtitle ? `画面重点：${scene.subtitle}。` : "",
    `对应旁白/字幕：${scene.narration}`,
    `视觉画面：${visual}。`,
    "要求同一人物形象、同一画风、同一色调；画面底部预留字幕空间；不要文字、不要字幕、不要水印、不要 Logo。"
  ].filter(Boolean).join(" ");
}

function buildBatchInstruction(count: number): string {
  return `请根据上面 ${count} 条分镜提示词一次性生成 ${count} 张 9:16 竖屏图片。请严格按照 01、02、03……的顺序生成，并将文件命名为 01、02、03……。要求保持统一人物形象、统一画风、统一色调；图片不要包含文字、字幕、水印或 Logo。请把图片按顺序打包入同一个文件夹，最终给我这个文件夹。`;
}
