const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('budgetApi', {
  loadBudgetStore: () => ipcRenderer.invoke('budget-store:load'),
  saveBudgetStore: (store) => ipcRenderer.invoke('budget-store:save', store),
  exportBudgetStore: () => ipcRenderer.invoke('budget-store:export'),
  importBudgetStore: () => ipcRenderer.invoke('budget-store:import'),
});
