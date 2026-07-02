import { Command } from "commander";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { generateAssetPack } from "../lib/generator.js";
import { DEFAULT_ZH_CN_VOICE } from "../lib/tts/edgeTtsProvider.js";

export function createGenerateCommand(): Command {
  return new Command("generate")
    .description("Generate a first draft historical figure asset pack")
    .argument("<person>", "historical figure name")
    .option("-o, --output-dir <dir>", "output directory", "projects")
    .option("-v, --voice <voice>", "Edge voice short name", DEFAULT_ZH_CN_VOICE)
    .option("--rate <rate>", "speaking rate", "+0%")
    .option("--volume <volume>", "voice volume", "+0%")
    .option("--pitch <pitch>", "voice pitch", "+0Hz")
    .option("--video", "render 9:16 MP4 video", false)
    .option("--images-dir <dir>", "directory of image backgrounds")
    .option("--image-change-seconds <seconds>", "image switch interval", "6")
    .action(async (person: string, options: {
      outputDir: string;
      voice: string;
      rate: string;
      volume: string;
      pitch: string;
      video: boolean;
      imagesDir?: string;
      imageChangeSeconds: string;
    }) => {
      console.log(`Generating narration with ${options.voice}...`);
      const imagePaths = options.imagesDir
        ? await loadImagePaths(options.imagesDir)
        : undefined;
      const result = await generateAssetPack({
        person,
        outputDir: options.outputDir,
        voice: options.voice,
        rate: options.rate,
        volume: options.volume,
        pitch: options.pitch,
        renderVideo: options.video,
        imagePaths,
        imageChangeSeconds: Number(options.imageChangeSeconds)
      });

      console.log("Done.");
      console.log(`Project: ${result.taskDir}`);
      console.log(`Audio: ${result.audioPath}`);
      console.log(`Subtitles: ${result.subtitlesPath}`);
      console.log(`CapCut pack: ${result.capcutDir}`);
      if (result.videoPath) {
        console.log(`Video: ${result.videoPath}`);
      }
    });
}

async function loadImagePaths(imagesDir: string): Promise<string[]> {
  const resolvedDir = path.resolve(process.cwd(), imagesDir);
  const entries = await readdir(resolvedDir, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && /\.(png|jpe?g|webp)$/i.test(entry.name))
    .map((entry) => path.join(resolvedDir, entry.name))
    .sort((a, b) => a.localeCompare(b));
}
