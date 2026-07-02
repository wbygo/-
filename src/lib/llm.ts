import type { LlmConfig, Scene, VideoScript } from "../types/index.js";

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

export async function generateHistoricalScript(
  person: string,
  config?: LlmConfig
): Promise<VideoScript> {
  if (!config || config.provider === "draft" || !config.apiKey?.trim()) {
    throw new Error("请先配置第三方大模型 API。生成讲稿必须使用 DeepSeek 或 OpenAI 兼容接口。");
  }

  const baseUrl = normalizeBaseUrl(config);
  const model = config.model?.trim() || defaultModel(config.provider);
  const prompt = buildPrompt(person);

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey.trim()}`
    },
    body: JSON.stringify({
      model,
      temperature: 0.75,
      messages: [
        {
          role: "system",
          content: "你是一个短视频历史讲解编导。只输出 JSON，不要输出 Markdown。"
        },
        {
          role: "user",
          content: prompt
        }
      ]
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`大模型请求失败：${response.status} ${response.statusText}\n${body}`);
  }

  const data = await response.json() as ChatCompletionResponse;
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("大模型没有返回可用内容。");
  }

  return normalizeScript(person, parseJsonFromText(content));
}

function normalizeBaseUrl(config: LlmConfig): string {
  const fallback = config.provider === "deepseek"
    ? "https://api.deepseek.com"
    : "https://api.openai.com/v1";
  return (config.baseUrl?.trim() || fallback).replace(/\/+$/, "");
}

function defaultModel(provider: LlmConfig["provider"]): string {
  if (provider === "deepseek") {
    return "deepseek-chat";
  }

  return "gpt-4o-mini";
}

function buildPrompt(person: string): string {
  return [
    `请为历史人物“${person}”生成一条 60 到 90 秒中文短视频讲解脚本。`,
    "风格：有故事感、适合抖音、节奏清晰、不要像百科词条。",
    "要求：开头必须类似“今天我们来讲一位历史人物：某某”。",
    "要求：避免编造具体年份；不确定的内容用更稳妥的表达。",
    "请严格输出 JSON，结构如下：",
    "{",
    "  \"title\": \"视频标题\",",
    "  \"hook\": \"开场钩子\",",
    "  \"scenes\": [",
    "    {",
    "      \"id\": 1,",
    "      \"title\": \"分镜标题\",",
    "      \"subtitle\": \"画面重点短句\",",
    "      \"narration\": \"这一页旁白，1 到 3 句\",",
    "      \"visualPrompt\": \"画面氛围描述\",",
    "      \"durationSeconds\": 8,",
    "      \"layout\": \"title\"",
    "    }",
    "  ]",
    "}",
    "分镜数量：6 到 9 个。layout 只能是 title、timeline、quote、turning_point。"
  ].join("\n");
}

function parseJsonFromText(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (!match) {
      throw new Error("大模型返回内容不是 JSON。");
    }
    return JSON.parse(match[0]);
  }
}

function normalizeScript(person: string, value: unknown): VideoScript {
  if (!isRecord(value)) {
    throw new Error("脚本 JSON 格式不正确。");
  }

  const rawScenes = Array.isArray(value.scenes) ? value.scenes : [];
  const scenes = rawScenes
    .filter(isRecord)
    .slice(0, 10)
    .map((scene, index): Scene => ({
      id: Number(scene.id) || index + 1,
      title: asText(scene.title, `第 ${index + 1} 页`),
      subtitle: asText(scene.subtitle, ""),
      narration: asText(scene.narration, ""),
      visualPrompt: asText(scene.visualPrompt, ""),
      durationSeconds: clamp(Number(scene.durationSeconds) || 8, 5, 15),
      layout: normalizeLayout(scene.layout)
    }))
    .filter((scene) => scene.narration.trim().length > 0);

  if (scenes.length < 3) {
    throw new Error("脚本分镜太少，无法生成视频。");
  }

  return {
    person,
    title: asText(value.title, `${person}：被时代记住的人`),
    hook: asText(value.hook, ""),
    narration: scenes.map((scene) => scene.narration).join("\n"),
    scenes
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function asText(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function normalizeLayout(value: unknown): Scene["layout"] {
  if (value === "timeline" || value === "quote" || value === "turning_point") {
    return value;
  }

  return "title";
}
