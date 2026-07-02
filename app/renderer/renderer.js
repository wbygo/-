const personInput = document.querySelector("#personInput");
const voiceSelect = document.querySelector("#voiceSelect");
const rateSelect = document.querySelector("#rateSelect");
const chooseImagesButton = document.querySelector("#chooseImagesButton");
const chooseFolderButton = document.querySelector("#chooseFolderButton");
const generatePromptsButton = document.querySelector("#generatePromptsButton");
const promptStatus = document.querySelector("#promptStatus");
const imageCount = document.querySelector("#imageCount");
const imageSortSelect = document.querySelector("#imageSortSelect");
const llmProviderSelect = document.querySelector("#llmProviderSelect");
const apiFields = document.querySelector("#apiFields");
const toggleApiButton = document.querySelector("#toggleApiButton");
const apiSummary = document.querySelector("#apiSummary");
const apiKeyInput = document.querySelector("#apiKeyInput");
const baseUrlInput = document.querySelector("#baseUrlInput");
const modelInput = document.querySelector("#modelInput");
const saveSettingsButton = document.querySelector("#saveSettingsButton");
const settingsStatus = document.querySelector("#settingsStatus");
const form = document.querySelector("#generateForm");
const button = document.querySelector("#generateButton");
const statusPill = document.querySelector("#statusPill");
const resultSummary = document.querySelector("#resultSummary");
const emptyState = document.querySelector("#emptyState");
const resultContent = document.querySelector("#resultContent");
const audioPlayer = document.querySelector("#audioPlayer");
const openVideoButton = document.querySelector("#openVideoButton");
const openProjectButton = document.querySelector("#openProjectButton");
const openAudioButton = document.querySelector("#openAudioButton");
const openCapcutButton = document.querySelector("#openCapcutButton");
const promptContent = document.querySelector("#promptContent");
const promptList = document.querySelector("#promptList");
const copyPromptsButton = document.querySelector("#copyPromptsButton");
const videoPath = document.querySelector("#videoPath");
const audioPath = document.querySelector("#audioPath");
const subtitlesPath = document.querySelector("#subtitlesPath");
const narrationPath = document.querySelector("#narrationPath");

let lastResult = null;
let lastPromptResult = null;
let selectedImagePaths = [];
let isApiExpanded = false;

llmProviderSelect.addEventListener("change", () => {
  syncProviderFields(true);
});

toggleApiButton.addEventListener("click", () => {
  isApiExpanded = !isApiExpanded;
  syncApiPanel();
});

syncProviderFields(false);
syncActionHints();
syncApiPanel();
loadSavedSettings();

personInput.addEventListener("input", syncActionHints);
personInput.addEventListener("input", () => {
  lastPromptResult = null;
  promptContent.classList.add("hidden");
  promptStatus.textContent = "人物已变化，请重新生成提示词";
});
apiKeyInput.addEventListener("input", syncActionHints);
baseUrlInput.addEventListener("input", syncActionHints);
modelInput.addEventListener("input", syncActionHints);

saveSettingsButton.addEventListener("click", async () => {
  saveSettingsButton.disabled = true;
  settingsStatus.textContent = "正在保存...";

  try {
    const saved = await window.historyReel.saveSettings(getSettingsInput());
    applySettings(saved);
    settingsStatus.textContent = "已保存，下次打开会自动加载。";
    setStatus("配置已保存");
  } catch (error) {
    settingsStatus.textContent = getErrorMessage(error);
    setStatus("配置保存失败");
  } finally {
    saveSettingsButton.disabled = false;
  }
});

chooseImagesButton.addEventListener("click", async () => {
  const paths = await window.historyReel.chooseImages({
    sortMode: imageSortSelect.value
  });
  if (paths.length > 0) {
    selectedImagePaths = paths;
  }
  updateImageCount();
});

chooseFolderButton.addEventListener("click", async () => {
  const paths = await window.historyReel.chooseImageFolder({
    sortMode: imageSortSelect.value
  });
  if (paths.length > 0) {
    selectedImagePaths = paths;
  }
  updateImageCount();
});

generatePromptsButton.addEventListener("click", async () => {
  const person = personInput.value.trim();
  const validation = validateCoreInputs();
  if (!validation.ok) {
    resultSummary.textContent = validation.message;
    validation.target?.focus();
    return;
  }

  generatePromptsButton.disabled = true;
  promptStatus.textContent = "正在生成提示词...";
  setStatus("正在生成提示词...");

  try {
    lastPromptResult = await window.historyReel.generateImagePrompts({
      person,
      llm: getLlmInput()
    });
    const providerName = getProviderLabel();
    promptStatus.textContent = `已通过${providerName}生成 ${lastPromptResult.prompts.length} 条提示词`;
    showPrompts(lastPromptResult, person);
    resultSummary.textContent = `“${person}”图片提示词已生成，已显示在右侧，可以直接复制到 ChatGPT 生图。`;
    setStatus("提示词已生成");
  } catch (error) {
    promptStatus.textContent = getErrorMessage(error);
    setStatus("提示词生成失败");
  } finally {
    generatePromptsButton.disabled = false;
    syncActionHints();
  }
});

copyPromptsButton.addEventListener("click", async () => {
  if (!lastPromptResult) {
    return;
  }

  await navigator.clipboard.writeText(formatPromptsForCopy(lastPromptResult));
  copyPromptsButton.textContent = "已复制";
  setTimeout(() => {
    copyPromptsButton.textContent = "复制全部";
  }, 1200);
});

setStatus("正在加载声音...");
window.historyReel.listVoices()
  .then((voices) => {
    voiceSelect.innerHTML = "";
    for (const voice of voices) {
      const option = document.createElement("option");
      option.value = voice.ShortName;
      option.textContent = `${voice.ShortName} · ${voice.Gender} · ${voice.Details}`;
      voiceSelect.append(option);
    }

    const preferred = Array.from(voiceSelect.options)
      .find((option) => option.value === "zh-CN-YunxiNeural");
    if (preferred) {
      voiceSelect.value = preferred.value;
    }

    setStatus("准备就绪");
  })
  .catch((error) => {
    setStatus("声音加载失败");
    resultSummary.textContent = getErrorMessage(error);
  });

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const person = personInput.value.trim();
  const validation = validateCoreInputs();
  if (!validation.ok) {
    resultSummary.textContent = validation.message;
    validation.target?.focus();
    return;
  }

  if (selectedImagePaths.length === 0) {
    resultSummary.textContent = "请先导入图片素材文件夹，这样图片才能和分镜字幕对应。";
    return;
  }

  if (!lastPromptResult || lastPromptResult.script.person !== person) {
    resultSummary.textContent = "请先生成生图提示词。视频会复用这份分镜，保证图片和字幕对应。";
    return;
  }

  setBusy(true);
  setStatus("正在生成...");
  resultSummary.textContent = `正在为“${person}”生成讲稿、配音、字幕和竖屏视频。首次生成可能需要几十秒。`;

  try {
    lastResult = await window.historyReel.generateAssetPack({
      person,
      voice: voiceSelect.value,
      rate: rateSelect.value,
      imagePaths: selectedImagePaths,
      script: lastPromptResult.script,
      llm: getLlmInput()
    });
    showResult(lastResult, person);
    setStatus("生成完成");
  } catch (error) {
    setStatus("生成失败");
    resultSummary.textContent = getErrorMessage(error);
  } finally {
    setBusy(false);
    syncActionHints();
  }
});

openVideoButton.addEventListener("click", () => {
  if (lastResult?.videoPath) {
    window.historyReel.showInFolder(lastResult.videoPath);
  }
});

openProjectButton.addEventListener("click", () => {
  if (lastResult) {
    window.historyReel.openPath(lastResult.taskDir);
  }
});

openAudioButton.addEventListener("click", () => {
  if (lastResult) {
    window.historyReel.showInFolder(lastResult.audioPath);
  }
});

openCapcutButton.addEventListener("click", () => {
  if (lastResult) {
    window.historyReel.openPath(lastResult.capcutDir);
  }
});

function showResult(result, person) {
  emptyState.classList.add("hidden");
  resultContent.classList.remove("hidden");
  resultSummary.textContent = `“${person}”视频已经生成，可以直接查看 MP4，也可以导入剪映继续制作。`;
  audioPlayer.src = `file:///${result.audioPath.replace(/\\/g, "/")}`;
  videoPath.textContent = result.videoPath || "-";
  audioPath.textContent = result.audioPath;
  subtitlesPath.textContent = result.subtitlesPath;
  narrationPath.textContent = result.narrationPath;
}

function showPrompts(result, person) {
  emptyState.classList.add("hidden");
  promptContent.classList.remove("hidden");
  promptList.innerHTML = "";

  result.prompts.forEach((prompt, index) => {
    const item = document.createElement("div");
    item.className = "prompt-item";

    const title = document.createElement("strong");
    title.textContent = `${String(index + 1).padStart(2, "0")} · ${prompt.title}`;

    const body = document.createElement("p");
    body.textContent = [
      `对应字幕：${prompt.narration}`,
      "",
      `生图提示词：${prompt.prompt}`
    ].join("\n");

    item.append(title, body);
    promptList.append(item);
  });

  const batchItem = document.createElement("div");
  batchItem.className = "prompt-item";
  const batchTitle = document.createElement("strong");
  batchTitle.textContent = "批量生成指令";
  const batchBody = document.createElement("p");
  batchBody.textContent = result.batchInstruction;
  batchItem.append(batchTitle, batchBody);
  promptList.append(batchItem);

  resultSummary.textContent = `“${person}”生图提示词已生成。`;
}

function formatPromptsForCopy(result) {
  return [
    ...result.prompts.map((prompt, index) => [
      `# ${String(index + 1).padStart(2, "0")} ${prompt.title}`,
      `对应字幕：${prompt.narration}`,
      `生图提示词：${prompt.prompt}`
    ].join("\n")),
    `# 批量生成指令\n${result.batchInstruction}`
  ].join("\n\n");
}

function setBusy(isBusy) {
  button.disabled = isBusy;
  button.textContent = isBusy ? "生成中..." : "一键生成视频";
  generatePromptsButton.disabled = isBusy;
  chooseImagesButton.disabled = isBusy;
  chooseFolderButton.disabled = isBusy;
}

function setStatus(text) {
  statusPill.textContent = text;
}

function getErrorMessage(error) {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

function syncProviderFields(applyDefaults = false) {
  const provider = llmProviderSelect.value;

  if (applyDefaults && provider === "deepseek") {
    baseUrlInput.value = "https://api.deepseek.com";
    modelInput.value = "deepseek-chat";
  }

  if (applyDefaults && provider === "openai-compatible") {
    baseUrlInput.value = "https://api.openai.com/v1";
    modelInput.value = "gpt-4o-mini";
  }

  syncActionHints();
}

function getLlmInput() {
  return {
    provider: llmProviderSelect.value,
    apiKey: apiKeyInput.value,
    baseUrl: baseUrlInput.value,
    model: modelInput.value
  };
}

function getSettingsInput() {
  return {
    llmProvider: llmProviderSelect.value,
    apiKey: apiKeyInput.value,
    baseUrl: baseUrlInput.value,
    model: modelInput.value
  };
}

async function loadSavedSettings() {
  try {
    const settings = await window.historyReel.loadSettings();
    applySettings(settings);
    settingsStatus.textContent = settings.apiKey
      ? "已加载保存的 API 配置。"
      : "配置会保存在本机，不会写入项目仓库。";
    syncActionHints();
  } catch (error) {
    settingsStatus.textContent = getErrorMessage(error);
  }
}

function applySettings(settings) {
  llmProviderSelect.value = settings.llmProvider;
  apiKeyInput.value = settings.apiKey || "";
  baseUrlInput.value = settings.baseUrl || "";
  modelInput.value = settings.model || "";
  syncApiSummary();
}

function getProviderLabel() {
  if (llmProviderSelect.value === "deepseek") {
    return "DeepSeek API";
  }

  return "OpenAI 兼容 API";
}

function validateCoreInputs() {
  if (!personInput.value.trim()) {
    return {
      ok: false,
      message: "请先输入历史人物。",
      target: personInput
    };
  }

  if (!apiKeyInput.value.trim()) {
    return {
      ok: false,
      message: "请先填写第三方大模型 API Key。本版本不再使用本地模板。",
      target: apiKeyInput
    };
  }

  if (!baseUrlInput.value.trim()) {
    return {
      ok: false,
      message: "请填写 Base URL。",
      target: baseUrlInput
    };
  }

  if (!modelInput.value.trim()) {
    return {
      ok: false,
      message: "请填写模型名称。",
      target: modelInput
    };
  }

  return { ok: true };
}

function syncActionHints() {
  const validation = validateCoreInputs();
  if (!validation.ok) {
    promptStatus.textContent = "先完成步骤 1 和 2";
    button.title = validation.message;
    generatePromptsButton.title = validation.message;
    return;
  }

  promptStatus.textContent = lastPromptResult
    ? `已通过${getProviderLabel()}生成 ${lastPromptResult.prompts.length} 条提示词`
    : "可以生成提示词";
  button.title = "";
  generatePromptsButton.title = "";
  syncApiSummary();
}

function updateImageCount() {
  if (selectedImagePaths.length === 0) {
    imageCount.textContent = "未选择图片，建议先导入 8-12 张竖屏图";
    return;
  }

  const sortLabel = imageSortSelect.value === "modified" ? "下载/修改时间" : "文件名";
  imageCount.textContent = `已选择 ${selectedImagePaths.length} 张图片，将按${sortLabel}对应分镜顺序使用`;
}

function syncApiPanel() {
  apiFields.classList.toggle("collapsed", !isApiExpanded);
  toggleApiButton.textContent = isApiExpanded ? "收起配置" : "展开配置";
  syncApiSummary();
}

function syncApiSummary() {
  const provider = getProviderLabel();
  const hasKey = apiKeyInput.value.trim().length > 0;
  apiSummary.textContent = hasKey
    ? `${provider} · 已填写 API Key`
    : `${provider} · 未填写 API Key`;
}
