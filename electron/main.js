import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDefaultStore } from '../src/data/defaultStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isDev = process.argv.includes('--dev');

function getDataPath() {
  if (isDev) {
    return path.join(process.cwd(), 'data');
  }

  return path.join(app.getPath('userData'), 'data');
}

function getDataFilePath() {
  return path.join(getDataPath(), 'budget-store.json');
}

async function ensureDataFile() {
  const dataDir = getDataPath();
  const dataFile = getDataFilePath();

  await fs.mkdir(dataDir, { recursive: true });

  try {
    await fs.access(dataFile);
  } catch {
    await fs.writeFile(dataFile, JSON.stringify(createDefaultStore(), null, 2), 'utf8');
  }
}

async function loadBudgetStoreFromFile() {
  try {
    await ensureDataFile();
    const content = await fs.readFile(getDataFilePath(), 'utf8');
    return JSON.parse(content);
  } catch (error) {
    console.error('Unable to load budget store:', error);
    const fallbackStore = createDefaultStore();
    await saveBudgetStoreToFile(fallbackStore);
    return fallbackStore;
  }
}

async function saveBudgetStoreToFile(store) {
  try {
    const dataDir = getDataPath();
    const dataFile = getDataFilePath();

    await fs.mkdir(dataDir, { recursive: true });
    await fs.writeFile(dataFile, JSON.stringify(store, null, 2), 'utf8');
    return { ok: true };
  } catch (error) {
    console.error('Unable to save budget store:', error);
    return { ok: false, error: error.message };
  }
}

async function exportBudgetStoreToFile() {
  try {
    const store = await loadBudgetStoreFromFile();
    const { canceled, filePath } = await dialog.showSaveDialog({
      defaultPath: 'budget-dashboard-backup.json',
      filters: [{ name: 'Fichier JSON', extensions: ['json'] }],
    });

    if (canceled || !filePath) {
      return { ok: false, cancelled: true };
    }

    await fs.writeFile(filePath, JSON.stringify(store, null, 2), 'utf8');
    return { ok: true, filePath };
  } catch (error) {
    console.error('Unable to export budget store:', error);
    return { ok: false, error: error.message };
  }
}

async function importBudgetStoreFromFile() {
  try {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: 'Fichier JSON', extensions: ['json'] }],
    });

    if (canceled || filePaths.length === 0) {
      return { ok: false, cancelled: true };
    }

    const content = await fs.readFile(filePaths[0], 'utf8');
    const store = JSON.parse(content);

    if (!isValidBudgetStore(store)) {
      return { ok: false, error: 'Fichier de sauvegarde invalide.' };
    }

    const result = await saveBudgetStoreToFile(store);
    return result.ok ? { ok: true } : result;
  } catch (error) {
    console.error('Unable to import budget store:', error);
    return { ok: false, error: 'Fichier de sauvegarde invalide.' };
  }
}

function isValidBudgetStore(store) {
  return Boolean(
    store
      && typeof store === 'object'
      && !Array.isArray(store)
      && typeof store.selectedMonth === 'string'
      && store.months
      && typeof store.months === 'object'
      && !Array.isArray(store.months),
  );
}

function createWindow() {
  const iconPath = path.join(process.cwd(), 'assets', 'icon.ico');
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 720,
    ...(existsSync(iconPath) ? { icon: iconPath } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

ipcMain.handle('budget-store:load', loadBudgetStoreFromFile);
ipcMain.handle('budget-store:save', (_, store) => saveBudgetStoreToFile(store));
ipcMain.handle('budget-store:export', exportBudgetStoreToFile);
ipcMain.handle('budget-store:import', importBudgetStoreFromFile);

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
