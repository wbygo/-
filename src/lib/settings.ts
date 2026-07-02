import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

export type AppSettings = {
  llmProvider: "deepseek" | "openai-compatible";
  apiKey: string;
  baseUrl: string;
  model: string;
};

export function defaultSettings(): AppSettings {
  return {
    llmProvider: "deepseek",
    apiKey: "",
    baseUrl: "https://api.deepseek.com",
    model: "deepseek-chat"
  };
}

export async function loadSettings(settingsPath: string): Promise<AppSettings> {
  try {
    const raw = await readFile(settingsPath, "utf8");
    return normalizeSettings(JSON.parse(raw));
  } catch {
    return defaultSettings();
  }
}

export async function saveSettings(settingsPath: string, settings: AppSettings): Promise<AppSettings> {
  const normalized = normalizeSettings(settings);
  await mkdir(path.dirname(settingsPath), { recursive: true });
  await writeFile(settingsPath, JSON.stringify(normalized, null, 2), "utf8");
  return normalized;
}

function normalizeSettings(value: unknown): AppSettings {
  const fallback = defaultSettings();
  if (!isRecord(value)) {
    return fallback;
  }

  const llmProvider = value.llmProvider === "openai-compatible"
    ? "openai-compatible"
    : "deepseek";

  return {
    llmProvider,
    apiKey: typeof value.apiKey === "string" ? value.apiKey : "",
    baseUrl: typeof value.baseUrl === "string" && value.baseUrl.trim()
      ? value.baseUrl.trim()
      : providerDefaults(llmProvider).baseUrl,
    model: typeof value.model === "string" && value.model.trim()
      ? value.model.trim()
      : providerDefaults(llmProvider).model
  };
}

function providerDefaults(provider: AppSettings["llmProvider"]) {
  if (provider === "openai-compatible") {
    return {
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4o-mini"
    };
  }

  return {
    baseUrl: "https://api.deepseek.com",
    model: "deepseek-chat"
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
