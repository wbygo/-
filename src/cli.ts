import { Command } from "commander";
import { createGenerateCommand } from "./commands/generate.js";
import { createTtsCommand } from "./commands/tts.js";
import { createVoicesCommand } from "./commands/voices.js";

export function createCli(): Command {
  const program = new Command();

  program
    .name("historyreel")
    .description("Generate historical figure short-video assets locally")
    .version("0.1.0");

  program.addCommand(createTtsCommand());
  program.addCommand(createVoicesCommand());
  program.addCommand(createGenerateCommand());

  return program;
}

