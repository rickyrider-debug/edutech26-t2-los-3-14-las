// Puente seguro entre el juego (página) y la red local (proceso principal de Electron): solo expone
// las funciones del Aula en vivo (lan.js), con los mismos nombres que la app de Android.
const { contextBridge, ipcRenderer } = require('electron');
const call = (m) => (...a) => ipcRenderer.sendSync('cb-lan', m, a);
contextBridge.exposeInMainWorld('CBDesktop', {
  isApp: () => true,
  lanServe: call('lanServe'), lanStop: call('lanStop'), lanBeats: call('lanBeats'), lanFind: call('lanFind'),
  lanFound: call('lanFound'), lanSend: call('lanSend'), lanSendState: call('lanSendState'), lanIps: call('lanIps')
});
