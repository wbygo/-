import { app, BrowserWindow, dialog, ipcMain, shell, type OpenDialogOptions } from "electron";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generateAssetPack } from "../lib/generator.js";
import { createImagePromptPack } from "../lib/imagePrompts.js";
import { loadSettings, saveSettings } from "../lib/settings.js";
import { listEdgeVoices } from "../lib/tts/edgeTtsProvider.js";
import type { VideoScript } from "../types/index.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null = null;

function getSettingsPath(): string {
  return path.join(app.getPath("userData"), "settings.json");
}

async function createWindow(): Promise<void> {
  mainWindow = new BrowserWindow({
    width: 1120,
    height: 780,
    minWidth: 920,
    minHeight: 680,
    title: "HistoryReel",
    backgroundColor: "#f7f5ef",
    webPreferences: {
      preload: path.join(app.getAppPath(), "app", "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  await mainWindow.loadFile(path.join(app.getAppPath(), "app", "renderer", "index.html"));

  if (process.env.HISTORYREEL_SMOKE_TEST === "1") {
    const hasBridge = await mainWindow.webContents.executeJavaScript(
      "Boolean(window.historyReel && window.historyReel.generateAssetPack)"
    );
    console.log(`SMOKE_BRIDGE=${hasBridge ? "ok" : "missing"}`);
    app.exit(hasBridge ? 0 : 1);
  }
}

ipcMain.handle("voices:list", async () => {
  return listEdgeVoices("zh-CN");
});

ipcMain.handle("settings:load", async () => {
  return loadSettings(getSettingsPath());
});

ipcMain.handle("settings:save", async (_event, settings) => {
  return saveSettings(getSettingsPath(), settings);
});

ipcMain.handle("asset-pack:generate", async (_event, input: {
  person: string;
  voice: string;
  rate: string;
  imagePaths?: string[];
  imageChangeSeconds?: number;
  script?: VideoScript;
  llm?: {
    provider: "draft" | "deepseek" | "openai-compatible";
    apiKey?: string;
    baseUrl?: string;
    model?: string;
  };
}) => {
  const person = input.person.trim();
  if (!person) {
    throw new Error("请输入历史人物名称。");
  }

  return generateAssetPack({
    person,
    voice: input.voice,
    rate: input.rate,
    outputDir: "projects",
    llm: input.llm,
    script: input.script,
    renderVideo: true,
    imagePaths: input.imagePaths,
    imageChangeSeconds: input.imageChangeSeconds ?? 6
  });
});

type ImageSortMode = "modified" | "name";

ipcMain.handle("images:choose", async (_event, input?: { sortMode?: ImageSortMode }) => {
  const options: OpenDialogOptions = {
    title: "选择视频图片素材",
    properties: ["openFile", "multiSelections"],
    filters: [
      { name: "Images", extensions: ["png", "jpg", "jpeg", "webp"] }
    ]
  };
  const result = mainWindow
    ? await dialog.showOpenDialog(mainWindow, options)
    : await dialog.showOpenDialog(options);

  if (result.canceled) {
    return [];
  }

  return sortImagePaths(result.filePaths, input?.sortMode ?? "modified");
});

ipcMain.handle("images:choose-folder", async (_event, input?: { sortMode?: ImageSortMode }) => {
  const options: OpenDialogOptions = {
    title: "选择图片素材文件夹",
    properties: ["openDirectory"]
  };
  const result = mainWindow
    ? await dialog.showOpenDialog(mainWindow, options)
    : await dialog.showOpenDialog(options);

  if (result.canceled || result.filePaths.length === 0) {
    return [];
  }

  const folder = result.filePaths[0];
  const entries = await readdir(folder, { withFileTypes: true });
  const imagePaths = entries
    .filter((entry) => entry.isFile() && /\.(png|jpe?g|webp)$/i.test(entry.name))
    .map((entry) => path.join(folder, entry.name));
  return sortImagePaths(imagePaths, input?.sortMode ?? "modified");
});

async function sortImagePaths(imagePaths: string[], sortMode: ImageSortMode): Promise<string[]> {
  if (sortMode === "name") {
    return [...imagePaths].sort((a, b) => path.basename(a).localeCompare(path.basename(b), "zh-CN", {
      numeric: true,
      sensitivity: "base"
    }));
  }

  const withStats = await Promise.all(imagePaths.map(async (imagePath) => ({
    imagePath,
    stats: await stat(imagePath)
  })));

  return withStats
    .sort((a, b) => a.stats.mtimeMs - b.stats.mtimeMs || a.imagePath.localeCompare(b.imagePath))
    .map((item) => item.imagePath);
}

ipcMain.handle("prompts:generate", async (_event, input: {
  person: string;
  llm?: {
    provider: "draft" | "deepseek" | "openai-compatible";
    apiKey?: string;
    baseUrl?: string;
    model?: string;
  };
}) => {
  const person = input.person.trim();
  if (!person) {
    throw new Error("请输入历史人物名称。");
  }

  return createImagePromptPack({
    person,
    llm: input.llm
  });
});

ipcMain.handle("path:open", async (_event, targetPath: string) => {
  return shell.openPath(targetPath);
});

ipcMain.handle("path:show", async (_event, targetPath: string) => {
  shell.showItemInFolder(targetPath);
});

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    void createWindow();
  }
});
