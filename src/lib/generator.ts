import { writeFile } from "node:fs/promises";
import path from "node:path";
import { generateHistoricalScript } from "./llm.js";
import { ensureDir, resolveOutputPath, slugify, timestampId } from "./paths.js";
import { estimateSubtitles, toSrt } from "./subtitles.js";
import { DEFAULT_ZH_CN_VOICE, synthesizeWithEdgeTts } from "./tts/edgeTtsProvider.js";
import { renderVideo } from "./video.js";
import type { LlmConfig, VideoScript } from "../types/index.js";

export type GenerateAssetPackOptions = {
  person: string;
  outputDir?: string;
  voice?: string;
  rate?: string;
  volume?: string;
  pitch?: string;
  llm?: LlmConfig;
  script?: VideoScript;
  renderVideo?: boolean;
  imagePaths?: string[];
  imageChangeSeconds?: number;
};

export type GenerateAssetPackResult = {
  taskDir: string;
  scriptPath: string;
  narrationPath: string;
  subtitlesPath: string;
  audioPath: string;
  capcutDir: string;
  videoPath?: string;
  coverPath?: string;
};

export async function generateAssetPack(
  options: GenerateAssetPackOptions
): Promise<GenerateAssetPackResult> {
  const script = options.script ?? await generateHistoricalScript(options.person, options.llm);
  const taskDir = path.join(
    resolveOutputPath(options.outputDir ?? "projects"),
    `${slugify(options.person)}-${timestampId()}`
  );
  const audioDir = path.join(taskDir, "audio");
  const capcutDir = path.join(taskDir, "capcut-pack");

  await ensureDir(audioDir);
  await ensureDir(capcutDir);

  const scriptPath = path.join(taskDir, "script.json");
  const narrationPath = path.join(taskDir, "narration.txt");
  const subtitlesPath = path.join(taskDir, "subtitles.srt");
  const capcutNarrationPath = path.join(capcutDir, "narration.txt");
  const capcutSubtitlesPath = path.join(capcutDir, "subtitles.srt");
  const audioPath = path.join(audioDir, "narration.mp3");

  const totalSeconds = script.scenes.reduce((sum, scene) => sum + scene.durationSeconds, 0);
  const subtitles = toSrt(estimateSubtitles(script.narration, totalSeconds));

  await writeFile(scriptPath, JSON.stringify(script, null, 2), "utf8");
  await writeFile(narrationPath, script.narration, "utf8");
  await writeFile(subtitlesPath, subtitles, "utf8");
  await writeFile(capcutNarrationPath, script.narration, "utf8");
  await writeFile(capcutSubtitlesPath, subtitles, "utf8");

  let videoPath: string | undefined;
  let coverPath: string | undefined;

  if (options.renderVideo) {
    const video = await renderVideo({
      taskDir,
      script,
      narrationAudioPath: audioPath,
      imagePaths: options.imagePaths,
      imageChangeSeconds: options.imageChangeSeconds,
      voice: options.voice ?? DEFAULT_ZH_CN_VOICE,
      rate: options.rate ?? "+0%",
      volume: options.volume ?? "+0%",
      pitch: options.pitch ?? "+0Hz"
    });
    videoPath = video.videoPath;
    coverPath = video.coverPath;
    const syncedSubtitles = toSrt(video.subtitleCues);
    await writeFile(subtitlesPath, syncedSubtitles, "utf8");
    await writeFile(capcutSubtitlesPath, syncedSubtitles, "utf8");
  } else {
    await synthesizeWithEdgeTts(script.narration, audioPath, {
      voice: options.voice ?? DEFAULT_ZH_CN_VOICE,
      rate: options.rate ?? "+0%",
      volume: options.volume ?? "+0%",
      pitch: options.pitch ?? "+0Hz"
    });
  }

  return {
    taskDir,
    scriptPath,
    narrationPath,
    subtitlesPath,
    audioPath,
    capcutDir,
    videoPath,
    coverPath
  };
}
