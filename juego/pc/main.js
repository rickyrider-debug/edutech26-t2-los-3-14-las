// CELLBOUND para PC (Electron): abre el mismo juego HTML5 en una ventana propia, sin internet.
// F11 = pantalla completa. La partida se guarda en la carpeta de datos del usuario (%APPDATA%\CELLBOUND).
const { app, BrowserWindow, Menu, shell, ipcMain } = require('electron');
const lan = require('./lan'); // Aula en vivo por Wi-Fi (v2.12)
const path = require('path');

app.setName('CELLBOUND');
if (!app.requestSingleInstanceLock()) app.quit();

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 640, minHeight: 360,
    title: 'CELLBOUND: The Microscopic Battle', backgroundColor: '#1a1008',
    icon: path.join(__dirname, 'icon.png'), autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, spellcheck: false }
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'www', 'index.html'));
  win.once('ready-to-show', () => { win.show(); win.focus(); });
  // F11 (o Alt+Enter) pantalla completa; los enlaces externos se abren en el navegador.
  // Ojo: no hay atajo para recargar, porque Ctrl (fijar puntería) + R (disparo continuo) son controles del juego.
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) e.preventDefault(); });
}
app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
// el juego pide al proceso principal las funciones de red del aula (solo las de lan.js)
const LAN_OK = ['lanServe', 'lanStop', 'lanBeats', 'lanFind', 'lanFound', 'lanSend', 'lanSendState', 'lanIps'];
ipcMain.on('cb-lan', (e, m, args) => { try { e.returnValue = LAN_OK.includes(m) ? lan[m](...(args || [])) : null; } catch (err) { e.returnValue = null; } });
app.on('before-quit', () => lan.lanStop());
app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
