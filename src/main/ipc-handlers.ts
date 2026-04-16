import { ipcMain, BrowserWindow } from 'electron'
import * as db from './database'
import * as providers from './providers'
import { z } from 'zod'
import { checkRateLimit, getRateLimitKey } from './rateLimiter'

// Import validation schemas
const assetSchema = z.object({
    symbol: z.string().nullable(),
    name: z.string().min(1).max(100),
    type: z.enum(['STOCK', 'CRYPTO', 'FIAT', 'REAL_ESTATE', 'COMMODITY', 'PRECIOUS_METAL']),
    provider: z.enum(['YAHOO', 'MANUAL', 'BINANCE']).nullable(),
    manual_price: z.number().min(0),
    currency: z.string().min(3).max(3)
})

const transactionSchema = z.object({
    asset_id: z.string().min(1),
    type: z.enum(['BUY', 'SELL', 'DEPOSIT', 'WITHDRAW', 'DIVIDEND', 'FEE']),
    amount: z.number().positive().finite(),
    price: z.number().nonnegative().finite(),
    currency: z.string().min(3).max(3),
    timestamp: z.string(),
    note: z.string().max(500).nullable()
})

const cashTransactionSchema = z.object({
    type: z.enum(['INCOME', 'EXPENSE']),
    category: z.string().min(1).max(50),
    amount: z.number().positive().finite(),
    date: z.string(),
    description: z.string().max(500).nullable(),
    related_asset_transaction_id: z.string().nullable()
})

// Error handler wrapper for IPC handlers with rate limiting
function handleIpcError<T extends (...args: any[]) => any>(
    handler: T,
    rateLimitType: 'read' | 'write' | 'market' = 'read'
): (...args: Parameters<T>) => Promise<ReturnType<T>> {
    return async (...args: Parameters<T>) => {
        try {
            // Rate limiting check
            const event = args[0]
            const channel = event?.sender?.getURL() || 'unknown'
            const key = getRateLimitKey(channel, event?.sender?.id)
            await checkRateLimit(key, rateLimitType)

            return await handler(...args)
        } catch (error) {
            console.error('IPC Handler Error:', error)
            throw error instanceof Error ? error : new Error(String(error))
        }
    }
}

export function registerIpcHandlers(): void {
    // ===== ASSETS =====
    ipcMain.handle('db:getAssets', handleIpcError(() => db.getAssets(), 'read'))
    ipcMain.handle('db:getAsset', handleIpcError((_, id: string) => db.getAsset(id), 'read'))
    ipcMain.handle('db:createAsset', handleIpcError((_, asset) => {
        const validated = assetSchema.parse(asset)
        return db.createAsset(validated)
    }, 'write'))
    ipcMain.handle('db:updateAsset', handleIpcError((_, id: string, updates) => {
        const validated = assetSchema.partial().parse(updates)
        return db.updateAsset(id, validated)
    }, 'write'))
    ipcMain.handle('db:deleteAsset', handleIpcError((_, id: string) => db.deleteAsset(id), 'write'))

    // ===== TRANSACTIONS =====
    ipcMain.handle('db:getTransactions', handleIpcError((_, assetId?: string) => db.getTransactions(assetId), 'read'))
    ipcMain.handle('db:createTransaction', handleIpcError((_, tx) => {
        const validated = transactionSchema.parse(tx)
        return db.createTransaction(validated)
    }, 'write'))
    ipcMain.handle('db:deleteTransaction', handleIpcError((_, id: string) => db.deleteTransaction(id), 'write'))

    // ===== PRICES =====
    ipcMain.handle('db:getPriceHistory', handleIpcError((_, assetId: string) => db.getPriceHistory(assetId), 'read'))

    // ===== SETTINGS =====
    ipcMain.handle('db:getSettings', handleIpcError(() => db.getSettings(), 'read'))
    ipcMain.handle('db:setSetting', handleIpcError((_, key: string, value: string) => db.setSetting(key, value), 'write'))

    // ===== CASH TRANSACTIONS =====
    ipcMain.handle('db:getCashTransactions', handleIpcError(() => db.getCashTransactions(), 'read'))
    ipcMain.handle('db:createCashTransaction', handleIpcError((_, tx) => {
        const validated = cashTransactionSchema.parse(tx)
        return db.createCashTransaction(validated)
    }, 'write'))
    ipcMain.handle('db:deleteCashTransaction', handleIpcError((_, id: string) => db.deleteCashTransaction(id), 'write'))

    // ===== PORTFOLIO SNAPSHOTS =====
    ipcMain.handle('db:getPortfolioSnapshots', handleIpcError((_, days?: number) => db.getPortfolioSnapshots(days), 'read'))
    ipcMain.handle('db:getSnapshotByDate', handleIpcError((_, date: string) => db.getSnapshotByDate(date), 'read'))
    ipcMain.handle('db:upsertPortfolioSnapshot', handleIpcError((_, snapshot) => db.upsertPortfolioSnapshot(snapshot), 'write'))
    ipcMain.handle('db:deleteOldSnapshots', handleIpcError((_, daysToKeep?: number) => db.deleteOldSnapshots(daysToKeep), 'write'))
    ipcMain.handle('db:deleteSnapshotByDate', handleIpcError((_, date: string) => db.deleteSnapshotByDate(date), 'write'))
    ipcMain.handle('db:deleteInvalidSnapshots', handleIpcError(() => db.deleteInvalidSnapshots(), 'write'))

    // ===== DATABASE MANAGEMENT =====
    ipcMain.handle('db:export', handleIpcError(() => db.exportDatabase(), 'read'))
    ipcMain.handle('db:import', handleIpcError((_, data) => db.importDatabase(data), 'write'))
    ipcMain.handle('db:reset', handleIpcError(() => db.resetDatabase(), 'write'))

    // ===== MARKET DATA =====
    ipcMain.handle('market:fetchQuote', handleIpcError((_, symbol: string) => providers.fetchQuote(symbol), 'market'))
    ipcMain.handle('market:fetchMultipleQuotes', handleIpcError((_, symbols: string[]) => providers.fetchMultipleQuotes(symbols), 'market'))
    ipcMain.handle('market:getSyntheticAssets', handleIpcError(() => providers.getSyntheticAssets(), 'read'))

    // ===== APP CONTROLS =====
    ipcMain.handle('app:minimize', handleIpcError((event) => {
        const win = BrowserWindow.fromWebContents(event.sender)
        win?.minimize()
    }))
    ipcMain.handle('app:maximize', handleIpcError((event) => {
        const win = BrowserWindow.fromWebContents(event.sender)
        if (win?.isMaximized()) {
            win.unmaximize()
        } else {
            win?.maximize()
        }
    }))
    ipcMain.handle('app:close', handleIpcError((event) => {
        const win = BrowserWindow.fromWebContents(event.sender)
        win?.close()
    }))
    ipcMain.handle('app:isMaximized', handleIpcError((event) => {
        const win = BrowserWindow.fromWebContents(event.sender)
        return win?.isMaximized() ?? false
    }))
}
