import { Command } from "commander";
import { listEdgeVoices } from "../lib/tts/edgeTtsProvider.js";

export function createVoicesCommand(): Command {
  return new Command("voices")
    .description("List available Microsoft Edge voices")
    .option("-l, --locale <locale>", "voice locale", "zh-CN")
    .action(async (options: { locale: string }) => {
      const voices = await listEdgeVoices(options.locale);

      if (voices.length === 0) {
        console.log(`No voices found for locale: ${options.locale}`);
        return;
      }

      for (const voice of voices) {
        console.log(`${voice.ShortName}\t${voice.Gender}\t${voice.Details}`);
      }
    });
}
