import { app, ipcMain, net, type BrowserWindow } from 'electron';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { autoUpdater, type UpdateInfo } from 'electron-updater';
import { newer } from './version';

/**
 * In-app updates from GitHub Releases (electron-updater).
 * Nothing happens on its own: the app asks (on start, if the user allows it, or from the Help
 * menu), the user chooses to download, and installing restarts the app only when the user says so
 * and no job is running. Downloads are differential: only the changed blocks of the installer.
 *
 * A development build cannot install anything; it only reports the latest version on GitHub.
 * LASER_UPDATE_FEED=<url> points a development build at a test feed (latest.yml + installer).
 */
export const REPO = 'craft-lover-lab/craftlover-grbl';

export interface UpdateState {
  /** idle → checking → available | latest → downloading → ready; error at any step */
  status: 'idle' | 'checking' | 'available' | 'latest' | 'downloading' | 'ready' | 'error';
  current: string;
  version?: string;
  notes?: string;
  date?: string;
  percent?: number;
  bytesPerSecond?: number;
  error?: string;
  /** false: this build cannot install updates (development); the release page is offered instead */
  canInstall: boolean;
  url: string;
}

const notesText = (n: UpdateInfo['releaseNotes']) =>
  (Array.isArray(n) ? n.map((x) => x.note ?? '').join('\n\n') : (n ?? ''))
    // GitHub sends the notes as HTML
    .replace(/<\/(p|li|h\d)>/gi, '\n')
    .replace(/<li>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();

export function setupUpdater(getWin: () => BrowserWindow | null, jobActive: () => boolean) {
  const feed = process.env.LASER_UPDATE_FEED;
  const canInstall = app.isPackaged || !!feed;
  let state: UpdateState = { status: 'idle', current: app.getVersion(), canInstall, url: `https://github.com/${REPO}/releases/latest` };
  const set = (p: Partial<UpdateState>) => {
    state = { ...state, ...p };
    getWin()?.webContents.send('upd:state', state);
    return state;
  };

  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.allowPrerelease = false;
  if (feed) {
    autoUpdater.forceDevUpdateConfig = true;
    // The download step reads the cache folder name from this file
    const cfg = path.join(app.getPath('userData'), 'dev-app-update.yml');
    mkdirSync(path.dirname(cfg), { recursive: true });
    writeFileSync(cfg, `provider: generic
url: ${feed}
updaterCacheDirName: craftlover-grbl-updater-test
`);
    autoUpdater.updateConfigPath = cfg;
    autoUpdater.setFeedURL({ provider: 'generic', url: feed });
  }
  autoUpdater.on('download-progress', (p) => set({ status: 'downloading', percent: p.percent, bytesPerSecond: p.bytesPerSecond }));
  autoUpdater.on('update-downloaded', () => set({ status: 'ready', percent: 100 }));
  autoUpdater.on('error', (e) => {
    if (state.status === 'downloading' || state.status === 'checking') set({ status: 'error', error: e?.message ?? String(e) });
  });

  /** Development build: only look up the latest release on GitHub */
  async function checkGithub() {
    const r = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { 'User-Agent': 'CraftLover-GRBL', Accept: 'application/vnd.github+json' } });
    if (r.status === 404) return set({ status: 'latest' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const d = (await r.json()) as { tag_name?: string; html_url?: string; body?: string; published_at?: string };
    const v = (d.tag_name ?? '').replace(/^v/i, '');
    return set({ status: newer(v, state.current) ? 'available' : 'latest', version: v, notes: d.body ?? '', date: d.published_at, url: d.html_url ?? state.url });
  }

  ipcMain.handle('upd:state', () => state);
  ipcMain.handle('upd:check', async () => {
    if (state.status === 'downloading' || state.status === 'ready') return state;
    set({ status: 'checking', error: undefined });
    try {
      if (!canInstall) return await checkGithub();
      const r = await autoUpdater.checkForUpdates();
      const info = r?.updateInfo;
      if (!info || !r?.isUpdateAvailable) return set({ status: 'latest', version: info?.version });
      return set({ status: 'available', version: info.version, notes: notesText(info.releaseNotes), date: info.releaseDate });
    } catch (e) {
      return set({ status: 'error', error: e instanceof Error ? e.message : String(e) });
    }
  });
  ipcMain.handle('upd:download', async () => {
    if (!canInstall || state.status !== 'available') return state;
    set({ status: 'downloading', percent: 0, error: undefined });
    try {
      await autoUpdater.downloadUpdate();
    } catch (e) {
      set({ status: 'error', error: e instanceof Error ? e.message : String(e) });
    }
    return state;
  });
  ipcMain.handle('upd:install', () => {
    if (state.status !== 'ready') return false;
    // Never restart under a running job: the laser would stop mid-piece
    if (jobActive()) throw new Error('JOB_RUNNING');
    // isSilent = false: the installer shows its progress; isForceRunAfter: open the app again
    setImmediate(() => autoUpdater.quitAndInstall(false, true));
    return true;
  });
}
