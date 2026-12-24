const path = require('node:path');
const { app, BrowserWindow } = require('electron');
const { criarConfiguracao } = require('./configuracao');
const { registrarCanais } = require('./canais');

const TELAS = path.join(__dirname, '..', 'renderer');
let janela = null;

function abrirSplash() {
  const splash = new BrowserWindow({
    width: 380,
    height: 220,
    frame: false,
    resizable: false,
    backgroundColor: '#0d3b38',
    webPreferences: { sandbox: true, spellcheck: false }
  });
  splash.loadFile(path.join(TELAS, 'splash.html'));
  return splash;
}

function abrirJanela(splash) {
  janela = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#f3f6f6',
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  });

  // O app nunca navega para outro endereço nem abre janelas novas.
  janela.webContents.on('will-navigate', evento => evento.preventDefault());
  janela.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  janela.once('ready-to-show', () => {
    janela.show();
    if (!splash.isDestroyed()) splash.destroy();
  });
  janela.loadFile(path.join(TELAS, 'index.html'));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!janela) return;
    if (janela.isMinimized()) janela.restore();
    janela.focus();
  });

  app.whenReady().then(() => {
    const splash = abrirSplash();
    registrarCanais(criarConfiguracao(app.getPath('userData')), () => janela);
    abrirJanela(splash);
  });

  app.on('window-all-closed', () => app.quit());
}
