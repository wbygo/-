const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("historyReel", {
  loadSettings: () => ipcRenderer.invoke("settings:load"),
  saveSettings: (settings) => ipcRenderer.invoke("settings:save", settings),
  listVoices: () => ipcRenderer.invoke("voices:list"),
  chooseImages: (input) => ipcRenderer.invoke("images:choose", input),
  chooseImageFolder: (input) => ipcRenderer.invoke("images:choose-folder", input),
  generateImagePrompts: (input) => ipcRenderer.invoke("prompts:generate", input),
  generateAssetPack: (input) => ipcRenderer.invoke("asset-pack:generate", input),
  openPath: (targetPath) => ipcRenderer.invoke("path:open", targetPath),
  showInFolder: (targetPath) => ipcRenderer.invoke("path:show", targetPath)
});
