import { app, BrowserWindow, ipcMain } from 'electron';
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

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 720,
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
