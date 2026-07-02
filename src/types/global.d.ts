import type { ImagePromptItem, VideoScript } from "./index.js";

export {};

declare global {
  interface Window {
    historyReel: {
      loadSettings: () => Promise<{
        llmProvider: "deepseek" | "openai-compatible";
        apiKey: string;
        baseUrl: string;
        model: string;
      }>;
      saveSettings: (settings: {
        llmProvider: "deepseek" | "openai-compatible";
        apiKey: string;
        baseUrl: string;
        model: string;
      }) => Promise<{
        llmProvider: "deepseek" | "openai-compatible";
        apiKey: string;
        baseUrl: string;
        model: string;
      }>;
      listVoices: () => Promise<Array<{
        ShortName: string;
        Gender: string;
        Details: string;
        Locale: string;
      }>>;
      generateAssetPack: (input: {
        person: string;
        voice: string;
        rate: string;
        imagePaths?: string[];
        imageChangeSeconds?: number;
        script?: VideoScript;
        llm: {
          provider: "draft" | "deepseek" | "openai-compatible";
          apiKey?: string;
          baseUrl?: string;
          model?: string;
        };
      }) => Promise<{
        taskDir: string;
        scriptPath: string;
        narrationPath: string;
        subtitlesPath: string;
        audioPath: string;
        capcutDir: string;
        videoPath?: string;
        coverPath?: string;
      }>;
      generateImagePrompts: (input: {
        person: string;
        llm: {
          provider: "draft" | "deepseek" | "openai-compatible";
          apiKey?: string;
          baseUrl?: string;
          model?: string;
        };
      }) => Promise<{
        script: VideoScript;
        prompts: ImagePromptItem[];
        batchInstruction: string;
      }>;
      openPath: (targetPath: string) => Promise<string>;
      showInFolder: (targetPath: string) => Promise<void>;
      chooseImages: (input?: { sortMode?: "modified" | "name" }) => Promise<string[]>;
      chooseImageFolder: (input?: { sortMode?: "modified" | "name" }) => Promise<string[]>;
    };
  }
}
