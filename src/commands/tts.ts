import { Command } from "commander";
import { synthesizeWithEdgeTts, DEFAULT_ZH_CN_VOICE } from "../lib/tts/edgeTtsProvider.js";
import { resolveOutputPath } from "../lib/paths.js";

export function createTtsCommand(): Command {
  return new Command("tts")
    .description("Convert text to MP3 with Microsoft Edge online voices")
    .argument("<text>", "text to synthesize")
    .option("-o, --output <file>", "output mp3 file", "projects/tts-output.mp3")
    .option("-v, --voice <voice>", "Edge voice short name", DEFAULT_ZH_CN_VOICE)
    .option("--rate <rate>", "speaking rate, for example +0% or -10%", "+0%")
    .option("--volume <volume>", "volume, for example +0% or +20%", "+0%")
    .option("--pitch <pitch>", "pitch, for example +0Hz or -5Hz", "+0Hz")
    .action(async (text: string, options: {
      output: string;
      voice: string;
      rate: string;
      volume: string;
      pitch: string;
    }) => {
      const outputFile = resolveOutputPath(options.output);
      console.log(`Generating voice: ${options.voice}`);
      console.log(`Output: ${outputFile}`);

      await synthesizeWithEdgeTts(text, outputFile, {
        voice: options.voice,
        rate: options.rate,
        volume: options.volume,
        pitch: options.pitch
      });

      console.log("Done.");
    });
}

