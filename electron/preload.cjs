const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('budgetApi', {
  loadBudgetStore: () => ipcRenderer.invoke('budget-store:load'),
  saveBudgetStore: (store) => ipcRenderer.invoke('budget-store:save', store),
});
