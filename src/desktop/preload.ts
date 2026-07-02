import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("historyReel", {
  listVoices: () => ipcRenderer.invoke("voices:list"),
  generateAssetPack: (input: { person: string; voice: string; rate: string }) =>
    ipcRenderer.invoke("asset-pack:generate", input),
  openPath: (targetPath: string) => ipcRenderer.invoke("path:open", targetPath),
  showInFolder: (targetPath: string) => ipcRenderer.invoke("path:show", targetPath)
});

