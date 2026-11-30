import { contextBridge, ipcRenderer, IpcRendererEvent, webUtils } from 'electron';

function on<T>(channel: string, cb: (v: T) => void) {
  const h = (_e: IpcRendererEvent, v: T) => cb(v);
  ipcRenderer.on(channel, h);
  return () => ipcRenderer.removeListener(channel, h);
}

const api = {
  listPorts: () => ipcRenderer.invoke('serial:list'),
  open: (path: string, baud: number) => ipcRenderer.invoke('serial:open', path, baud),
  close: () => ipcRenderer.invoke('serial:close'),
  send: (lines: string[]) => ipcRenderer.invoke('grbl:send', lines),
  realtime: (b: number | string) => ipcRenderer.invoke('grbl:realtime', b),
  run: (lines: string[]) => ipcRenderer.invoke('grbl:run', lines),
  pause: () => ipcRenderer.invoke('grbl:pause'),
  waitIdle: () => ipcRenderer.invoke('grbl:waitIdle') as Promise<string>,
  resume: () => ipcRenderer.invoke('grbl:resume'),
  abort: () => ipcRenderer.invoke('grbl:abort'),
  checkMachine: () => ipcRenderer.invoke('grbl:check'),
  fire: (on: boolean, s = 0, maxS = 0) => ipcRenderer.invoke('grbl:fire', on, s, maxS),
  onFire: (cb: (v: { on: boolean }) => void) => on('grbl:fire', cb),
  onStopping: (cb: (v: { on: boolean }) => void) => on('grbl:stopping', cb),
  openFiles: () => ipcRenderer.invoke('file:open'),
  saveText: (name: string, text: string, kind?: 'gcode' | 'project' | 'settings' | 'svg' | 'dxf') => ipcRenderer.invoke('file:saveText', name, text, kind),
  saveBinary: (name: string, data: Uint8Array, kind?: 'png') => ipcRenderer.invoke('file:saveBinary', name, data, kind),
  openText: (kind: 'gcode' | 'settings' | 'csv') => ipcRenderer.invoke('file:openText', kind),
  readSettings: () => ipcRenderer.invoke('grbl:readSettings'),
  openProject: () => ipcRenderer.invoke('file:openProject'),
  saveProject: (text: string, saveAs: boolean, defaultName: string) => ipcRenderer.invoke('project:save', text, saveAs, defaultName),
  forgetProject: () => ipcRenderer.invoke('project:forget'),
  recentProjects: () => ipcRenderer.invoke('project:recent'),
  openRecent: (file: string) => ipcRenderer.invoke('project:openRecent', file),
  clearRecent: () => ipcRenderer.invoke('project:clearRecent'),
  /** Full path of a file dropped from Explorer ('' when it has none) */
  pathOf: (f: File) => webUtils.getPathForFile(f),
  openDroppedProject: (file: string) => ipcRenderer.invoke('project:openDropped', file),
  autosaveWrite: (text: string) => ipcRenderer.invoke('autosave:write', text),
  autosaveRead: () => ipcRenderer.invoke('autosave:read'),
  autosaveClear: () => ipcRenderer.invoke('autosave:clear'),
  epsToPdf: (data: Uint8Array) => ipcRenderer.invoke('convert:eps', data),
  listFonts: () => ipcRenderer.invoke('font:list'),
  readFont: (file: string) => ipcRenderer.invoke('font:read', file),
  setLang: (lang: string) => ipcRenderer.invoke('app:setLang', lang),
  updateState: () => ipcRenderer.invoke('upd:state'),
  checkUpdate: () => ipcRenderer.invoke('upd:check'),
  downloadUpdate: () => ipcRenderer.invoke('upd:download'),
  installUpdate: () => ipcRenderer.invoke('upd:install'),
  onUpdate: (cb: (s: unknown) => void) => {
    const h = (_e: IpcRendererEvent, s: unknown) => cb(s);
    ipcRenderer.on('upd:state', h);
    return () => ipcRenderer.removeListener('upd:state', h);
  },
  openUrl: (url: string) => ipcRenderer.invoke('app:openUrl', url),
  loadLibrary: () => ipcRenderer.invoke('library:load'),
  saveLibrary: (presets: unknown) => ipcRenderer.invoke('library:save', presets),
  exportLibrary: (text: string) => ipcRenderer.invoke('library:export', text),
  importLibrary: () => ipcRenderer.invoke('library:import'),
  onLine: (cb: (l: string) => void) => on('grbl:line', cb),
  onProgress: (cb: (p: unknown) => void) => on('grbl:progress', cb),
  onClosed: (cb: () => void) => on('grbl:closed', cb),
};

contextBridge.exposeInMainWorld('laser', api);
export type LaserApi = typeof api;
