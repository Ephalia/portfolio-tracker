import { contextBridge, ipcRenderer } from 'electron'
import type { ElectronAPI } from '../shared/types'

const api: ElectronAPI = {
    db: {
        getAssets: () => ipcRenderer.invoke('db:getAssets'),
        getAsset: (id) => ipcRenderer.invoke('db:getAsset', id),
        createAsset: (asset) => ipcRenderer.invoke('db:createAsset', asset),
        updateAsset: (id, asset) => ipcRenderer.invoke('db:updateAsset', id, asset),
        deleteAsset: (id) => ipcRenderer.invoke('db:deleteAsset', id),
        getTransactions: (assetId) => ipcRenderer.invoke('db:getTransactions', assetId),
        createTransaction: (tx) => ipcRenderer.invoke('db:createTransaction', tx),
        deleteTransaction: (id) => ipcRenderer.invoke('db:deleteTransaction', id),
        getPriceHistory: (assetId) => ipcRenderer.invoke('db:getPriceHistory', assetId),
        getSettings: () => ipcRenderer.invoke('db:getSettings'),
        setSetting: (key, value) => ipcRenderer.invoke('db:setSetting', key, value),
        // Cash Flow
        getCashTransactions: () => ipcRenderer.invoke('db:getCashTransactions'),
        createCashTransaction: (tx) => ipcRenderer.invoke('db:createCashTransaction', tx),
        deleteCashTransaction: (id) => ipcRenderer.invoke('db:deleteCashTransaction', id),
        // Portfolio Snapshots
        getPortfolioSnapshots: (days) => ipcRenderer.invoke('db:getPortfolioSnapshots', days),
        getSnapshotByDate: (date) => ipcRenderer.invoke('db:getSnapshotByDate', date),
        upsertPortfolioSnapshot: (snapshot) => ipcRenderer.invoke('db:upsertPortfolioSnapshot', snapshot),
        deleteOldSnapshots: (daysToKeep) => ipcRenderer.invoke('db:deleteOldSnapshots', daysToKeep),
        deleteSnapshotByDate: (date) => ipcRenderer.invoke('db:deleteSnapshotByDate', date),
        deleteInvalidSnapshots: () => ipcRenderer.invoke('db:deleteInvalidSnapshots'),
        // Database Management
        exportDatabase: () => ipcRenderer.invoke('db:export'),
        importDatabase: (data) => ipcRenderer.invoke('db:import', data),
        resetDatabase: () => ipcRenderer.invoke('db:reset')
    },
    market: {
        fetchQuote: (symbol) => ipcRenderer.invoke('market:fetchQuote', symbol),
        fetchMultipleQuotes: (symbols) => ipcRenderer.invoke('market:fetchMultipleQuotes', symbols),
        getSyntheticAssets: () => ipcRenderer.invoke('market:getSyntheticAssets')
    },
    app: {
        minimize: () => ipcRenderer.invoke('app:minimize'),
        maximize: () => ipcRenderer.invoke('app:maximize'),
        close: () => ipcRenderer.invoke('app:close'),
        isMaximized: () => ipcRenderer.invoke('app:isMaximized')
    }
}

contextBridge.exposeInMainWorld('api', api)
