const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('mo', {
  mini: (on) => ipcRenderer.send('mini', on),
  pdf: (html) => ipcRenderer.invoke('pdf', html)
});
