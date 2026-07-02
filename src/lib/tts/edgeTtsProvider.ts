import { spawn } from "node:child_process";
import path from "node:path";
import { ensureDir } from "../paths.js";
import type { TtsOptions } from "../../types/index.js";

export const DEFAULT_ZH_CN_VOICE = "zh-CN-YunxiNeural";

type EdgeVoice = {
  ShortName: string;
  Gender: string;
  Details: string;
  Locale: string;
};

export async function synthesizeWithEdgeTts(
  text: string,
  outputFile: string,
  options: Partial<TtsOptions> = {}
): Promise<string> {
  const resolvedOutput = path.resolve(outputFile);
  await ensureDir(path.dirname(resolvedOutput));

  const args = [
    "--voice",
    options.voice ?? DEFAULT_ZH_CN_VOICE,
    "--text",
    text,
    "--write-media",
    resolvedOutput,
    "--rate",
    options.rate ?? "+0%",
    "--volume",
    options.volume ?? "+0%",
    "--pitch",
    options.pitch ?? "+0Hz"
  ];

  await runWithRetry(args, 4);

  return resolvedOutput;
}

export async function listEdgeVoices(locale = "zh-CN"): Promise<EdgeVoice[]> {
  const output = await runPythonEdgeTts(["--list-voices"]);

  return output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith(locale))
    .map((line) => {
      const [shortName = "", gender = "", ...details] = line.split(/\s{2,}/);
      return {
        ShortName: shortName,
        Gender: gender,
        Details: details.join(" "),
        Locale: shortName.split("-").slice(0, 2).join("-")
      };
    });
}

function runPythonEdgeTts(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const pythonBin = process.env.PYTHON_BIN ?? "python";
    const child = spawn(pythonBin, ["-m", "edge_tts", ...args], {
      stdio: ["ignore", "pipe", "pipe"]
    });

    let stdout = "";
    let stderr = "";

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });

    child.on("error", (error) => {
      reject(new Error(`Failed to start Python. Set PYTHON_BIN if needed. ${error.message}`));
    });

    child.on("close", (code) => {
      if (code === 0) {
        resolve(stdout);
        return;
      }

      reject(new Error([
        "Python edge-tts failed.",
        "Install it with: pip install edge-tts",
        stderr.trim()
      ].filter(Boolean).join("\n")));
    });
  });
}

async function runWithRetry(args: string[], attempts: number): Promise<string> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const output = await runPythonEdgeTts(args);
      await delay(450);
      return output;
    } catch (error) {
      lastError = error;
      if (attempt < attempts) {
        await delay(1000 * attempt);
      }
    }
  }

  throw lastError;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
