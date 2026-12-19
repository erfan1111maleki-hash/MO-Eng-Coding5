const { app, BrowserWindow, Menu, nativeTheme, ipcMain, dialog, screen } = require('electron');
const path = require('path');
const fs = require('fs');
nativeTheme.themeSource = 'dark';
// Permit sequential bundled audio clips in the offline voice guide.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
let win = null, normalBounds = null;

const stateFile = () => path.join(app.getPath('userData'), 'window.json');
function readBounds() {
  try {
    const b = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
    // ignore a saved position that is no longer on any screen
    const visible = screen.getAllDisplays().some(({ workArea: a }) => b.x < a.x + a.width - 50 && b.x + b.width > a.x + 50 && b.y >= a.y - 10 && b.y < a.y + a.height - 50);
    return visible ? b : {};
  } catch (e) { return {}; }
}

function createWindow() {
  Menu.setApplicationMenu(null);
  const saved = readBounds();
  win = new BrowserWindow({
    width: 1060, height: 800, ...saved, minWidth: 420, minHeight: 640,
    backgroundColor: '#05070f',
    title: 'MO Eng Coding',
    icon: path.join(__dirname, 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload.js') }
  });
  if (saved.maximized) win.maximize();
  // Hard-block HTTP(S) requests from the application session.
  win.webContents.session.webRequest.onBeforeRequest(
    { urls: ['http://*/*', 'https://*/*'] },
    (_details, callback) => callback({ cancel: true })
  );
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.on('close', () => {
    const b = normalBounds || win.getNormalBounds();
    try { fs.writeFileSync(stateFile(), JSON.stringify({ ...b, maximized: !normalBounds && win.isMaximized() })); } catch (e) { /* not critical */ }
  });
}

ipcMain.on('mini', (_e, on) => {
  if (on) {
    if (win.isMaximized()) win.unmaximize();
    normalBounds = win.getBounds();
    win.setMinimumSize(300, 480);
    win.setSize(340, 560);
    win.setAlwaysOnTop(true, 'floating');
  } else {
    win.setAlwaysOnTop(false);
    win.setMinimumSize(420, 640);
    if (normalBounds) win.setBounds(normalBounds);
    normalBounds = null;
  }
});

ipcMain.handle('pdf', async (_e, html) => {
  const { canceled, filePath } = await dialog.showSaveDialog(win, { defaultPath: 'history.pdf', filters: [{ name: 'PDF', extensions: ['pdf'] }] });
  if (canceled) return false;
  const page = new BrowserWindow({ show: false, webPreferences: { javascript: false, sandbox: true } });
  try {
    await page.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
    fs.writeFileSync(filePath, await page.webContents.printToPDF({}));
    return true;
  } finally { page.destroy(); }
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(createWindow);
  app.on('window-all-closed', () => app.quit());
}
