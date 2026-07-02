import { writeFile } from "node:fs/promises";
import path from "node:path";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import ffprobe from "@ffprobe-installer/ffprobe";
import { ensureDir } from "./paths.js";
import { runProcess } from "./process.js";
import { renderSlideImage } from "./render/slides.js";
import { splitSubtitleSegments } from "./subtitles.js";
import { synthesizeWithEdgeTts, DEFAULT_ZH_CN_VOICE } from "./tts/edgeTtsProvider.js";
import type { SubtitleCue, VideoScript } from "../types/index.js";

export type RenderVideoOptions = {
  taskDir: string;
  script: VideoScript;
  narrationAudioPath?: string;
  imagePaths?: string[];
  imageChangeSeconds?: number;
  voice?: string;
  rate?: string;
  volume?: string;
  pitch?: string;
};

export type RenderVideoResult = {
  videoPath: string;
  coverPath: string;
  sceneAudioPaths: string[];
  slidePaths: string[];
  subtitleCues: SubtitleCue[];
};

const FPS = 30;

export async function renderVideo(options: RenderVideoOptions): Promise<RenderVideoResult> {
  const assetsDir = path.join(options.taskDir, "assets");
  const slidesDir = path.join(assetsDir, "slides");
  const sceneAudioDir = path.join(options.taskDir, "audio", "scenes");
  const clipsDir = path.join(options.taskDir, "render", "clips");
  const outputDir = path.join(options.taskDir, "output");

  await ensureDir(sceneAudioDir);
  await ensureDir(slidesDir);
  await ensureDir(clipsDir);
  await ensureDir(outputDir);

  const sceneAudioPaths: string[] = [];
  const slidePaths: string[] = [];
  const clipPaths: string[] = [];
  const subtitleCues: SubtitleCue[] = [];
  let cursor = 0;
  let segmentIndex = 0;

  for (const [sceneIndex, scene] of options.script.scenes.entries()) {
    const subtitleSegments = splitSubtitleSegments(scene.narration);
    const sceneBackgroundImagePath = pickSceneBackgroundImage(options.imagePaths, sceneIndex);

    for (const [sentenceIndex, sentence] of subtitleSegments.entries()) {
      segmentIndex += 1;
      const id = String(segmentIndex).padStart(3, "0");
      const sceneLabel = `${scene.id}.${sentenceIndex + 1}`;
      const audioPath = path.join(sceneAudioDir, `segment-${id}.mp3`);
      const slidePath = path.join(slidesDir, `segment-${id}.png`);
      const clipPath = path.join(clipsDir, `segment-${id}.mp4`);

      await synthesizeWithEdgeTts(sentence, audioPath, {
        voice: options.voice ?? DEFAULT_ZH_CN_VOICE,
        rate: options.rate ?? "+0%",
        volume: options.volume ?? "+0%",
        pitch: options.pitch ?? "+0Hz"
      });

      const duration = await getMediaDuration(audioPath);
      await renderSlideImage(options.script, scene, slidePath, {
        subtitleText: sentence,
        segmentLabel: sceneLabel,
        backgroundImagePath: sceneBackgroundImagePath
      });
      await renderSceneClip(slidePath, audioPath, clipPath, duration);

      subtitleCues.push({
        index: subtitleCues.length + 1,
        startSeconds: cursor,
        endSeconds: cursor + duration,
        text: sentence
      });
      cursor += duration;

      sceneAudioPaths.push(audioPath);
      slidePaths.push(slidePath);
      clipPaths.push(clipPath);
    }
  }

  const videoPath = path.join(outputDir, "final.mp4");
  await concatClips(clipPaths, videoPath, path.join(options.taskDir, "render", "concat.txt"));

  if (options.narrationAudioPath) {
    await concatAudio(
      sceneAudioPaths,
      options.narrationAudioPath,
      path.join(options.taskDir, "render", "concat-audio.txt")
    );
  }

  return {
    videoPath,
    coverPath: slidePaths[0],
    sceneAudioPaths,
    slidePaths,
    subtitleCues
  };
}

function pickSceneBackgroundImage(
  imagePaths: string[] | undefined,
  sceneIndex: number
): string | undefined {
  if (!imagePaths || imagePaths.length === 0) {
    return undefined;
  }

  const index = sceneIndex % imagePaths.length;
  return imagePaths[index];
}

async function renderSceneClip(
  imagePath: string,
  audioPath: string,
  outputPath: string,
  durationSeconds: number
): Promise<void> {
  const filter = "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,format=yuv420p";

  await runProcess(ffmpeg.path, [
    "-y",
    "-loop",
    "1",
    "-i",
    imagePath,
    "-i",
    audioPath,
    "-t",
    durationSeconds.toFixed(3),
    "-vf",
    filter,
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-r",
    String(FPS),
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    "-shortest",
    outputPath
  ]);
}

async function concatClips(clipPaths: string[], outputPath: string, listPath: string): Promise<void> {
  const list = clipPaths
    .map((clipPath) => `file '${clipPath.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`)
    .join("\n");
  await writeFile(listPath, list, "utf8");

  await runProcess(ffmpeg.path, [
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    listPath,
    "-c",
    "copy",
    outputPath
  ]);
}

async function concatAudio(audioPaths: string[], outputPath: string, listPath: string): Promise<void> {
  const list = audioPaths
    .map((audioPath) => `file '${audioPath.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`)
    .join("\n");
  await writeFile(listPath, list, "utf8");

  await runProcess(ffmpeg.path, [
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    listPath,
    "-c",
    "copy",
    outputPath
  ]);
}

async function getMediaDuration(filePath: string): Promise<number> {
  const output = await runProcess(ffprobe.path, [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    filePath
  ]);

  const duration = Number.parseFloat(output.trim());
  if (!Number.isFinite(duration) || duration <= 0) {
    return 8;
  }

  return duration;
}
