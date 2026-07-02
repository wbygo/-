export type TtsOptions = {
  voice: string;
  rate?: string;
  volume?: string;
  pitch?: string;
};

export type Scene = {
  id: number;
  title: string;
  subtitle?: string;
  narration: string;
  durationSeconds: number;
  visualPrompt?: string;
  layout?: "title" | "timeline" | "quote" | "turning_point";
};

export type VideoScript = {
  person: string;
  title: string;
  hook?: string;
  narration: string;
  scenes: Scene[];
};

export type ImagePromptItem = {
  sceneId: number;
  title: string;
  subtitle: string;
  narration: string;
  prompt: string;
};

export type SubtitleCue = {
  index: number;
  startSeconds: number;
  endSeconds: number;
  text: string;
};

export type LlmProvider = "draft" | "deepseek" | "openai-compatible";

export type LlmConfig = {
  provider: LlmProvider;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
};
