// ==========================================
// Personal Finance OS — Shared Type System
// ==========================================

export type AssetType = 'STOCK' | 'CRYPTO' | 'FIAT' | 'REAL_ESTATE' | 'COMMODITY' | 'PRECIOUS_METAL'
export type AssetProvider = 'YAHOO' | 'MANUAL' | 'BINANCE'
export type TransactionType = 'BUY' | 'SELL' | 'DEPOSIT' | 'WITHDRAW' | 'DIVIDEND' | 'FEE'
export type CashTransactionType = 'INCOME' | 'EXPENSE'

export interface Asset {
    id: string
    symbol: string | null
    name: string
    type: AssetType
    provider: AssetProvider | null
    manual_price: number
    currency: string // USD, EUR, TRY, GBP, etc.
}

export interface Transaction {
    id: string
    asset_id: string
    type: TransactionType
    amount: number
    price: number
    currency: string
    timestamp: string
    note: string | null
}

export interface CashTransaction {
    id: string
    type: CashTransactionType
    category: string
    amount: number
    currency: string // USD, EUR, TRY, GBP
    date: string
    description: string | null
    related_asset_transaction_id: string | null
}

export interface PriceRecord {
    asset_id: string
    price: number
    timestamp: string
}

export interface Setting {
    key: string
    value: string
}

// Market data types
export interface MarketQuote {
    symbol: string
    name: string
    price: number
    change: number
    changePercent: number
    currency: string
    source: 'YAHOO' | 'ALPHA_VANTAGE' | 'SYNTHETIC'
    stale?: boolean
    error?: string
}

export interface SyntheticAsset {
    symbol: string
    name: string
    price: number
    currency: string
}

// Computed types for the dashboard
export interface AssetHolding extends Asset {
    quantity: number
    avgCost: number
    totalCost: number
    currentPrice: number
    currentValue: number
    pnl: number
    pnlPercent: number
}

export interface PortfolioSummary {
    totalValue: number
    totalCost: number
    totalPnl: number
    totalPnlPercent: number
    assetCount: number
}

export interface CashFlowSummary {
    totalIncome: number
    totalExpense: number
    netCash: number
}

export interface PortfolioSnapshot {
    date: string // YYYY-MM-DD format
    total_value: number
    total_cost: number
    total_pnl: number
    asset_count: number
    created_at?: string
}

export interface DatabaseExport {
    version: string
    exportDate: string
    assets: Asset[]
    transactions: Transaction[]
    prices: PriceRecord[]
    settings: Setting[]
    cashTransactions: CashTransaction[]
    portfolioSnapshots: PortfolioSnapshot[]
}

// IPC Channel types
export interface ElectronAPI {
    // Database
    db: {
        getAssets: () => Promise<Asset[]>
        getAsset: (id: string) => Promise<Asset | null>
        createAsset: (asset: Omit<Asset, 'id'>) => Promise<Asset>
        updateAsset: (id: string, asset: Partial<Asset>) => Promise<Asset>
        deleteAsset: (id: string) => Promise<void>
        getTransactions: (assetId?: string) => Promise<Transaction[]>
        createTransaction: (tx: Omit<Transaction, 'id'>) => Promise<Transaction>
        deleteTransaction: (id: string) => Promise<void>
        getPriceHistory: (assetId: string) => Promise<PriceRecord[]>
        getSettings: () => Promise<Setting[]>
        setSetting: (key: string, value: string) => Promise<void>
        // Cash Flow
        getCashTransactions: () => Promise<CashTransaction[]>
        createCashTransaction: (tx: Omit<CashTransaction, 'id'>) => Promise<CashTransaction>
        deleteCashTransaction: (id: string) => Promise<void>
        // Portfolio Snapshots
        getPortfolioSnapshots: (days?: number) => Promise<PortfolioSnapshot[]>
        getSnapshotByDate: (date: string) => Promise<PortfolioSnapshot | null>
        upsertPortfolioSnapshot: (snapshot: Omit<PortfolioSnapshot, 'created_at'>) => Promise<void>
        deleteOldSnapshots: (daysToKeep?: number) => Promise<void>
        deleteSnapshotByDate: (date: string) => Promise<void>
        deleteInvalidSnapshots: () => Promise<void>
        // Database Management
        exportDatabase: () => Promise<DatabaseExport>
        importDatabase: (data: DatabaseExport) => Promise<void>
        resetDatabase: () => Promise<void>
    }
    // Market data
    market: {
        fetchQuote: (symbol: string) => Promise<MarketQuote>
        fetchMultipleQuotes: (symbols: string[]) => Promise<MarketQuote[]>
        getSyntheticAssets: () => Promise<SyntheticAsset[]>
    }
    // App controls
    app: {
        minimize: () => void
        maximize: () => void
        close: () => void
        isMaximized: () => Promise<boolean>
    }
}

declare global {
    interface Window {
        api: ElectronAPI
    }
}
