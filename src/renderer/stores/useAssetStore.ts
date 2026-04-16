import { create } from 'zustand'
import toast from 'react-hot-toast'
import type { Asset, Transaction, AssetHolding, PortfolioSummary } from '../../shared/types'
import { useAppStore } from './useAppStore'
import { getUserFriendlyMessage, logError } from '../utils/errorHandler'

interface AssetStore {
    assets: Asset[]
    holdings: AssetHolding[]
    transactions: Transaction[]
    isLoading: boolean
    selectedAssetId: string | null

    // Actions
    loadAssets: () => Promise<void>
    loadTransactions: (assetId?: string) => Promise<void>
    addAsset: (asset: Omit<Asset, 'id'>) => Promise<void>
    updateAsset: (id: string, updates: Partial<Asset>) => Promise<void>
    removeAsset: (id: string) => Promise<void>
    addTransaction: (tx: Omit<Transaction, 'id'>) => Promise<Transaction>
    removeTransaction: (id: string) => Promise<void>
    selectAsset: (id: string | null) => void

    // Computed
    getPortfolioSummary: () => PortfolioSummary
}

function convertToBaseCurrency(
    amount: number,
    fromCurrency: string,
    baseCurrency: string,
    exchangeRates: { [key: string]: number }
): number {
    if (fromCurrency === baseCurrency) return amount

    // Her para birimi TRY cinsinden saklanıyor (1 USD = 32.50 TRY gibi)
    const fromRate = exchangeRates[fromCurrency] || 1
    const baseRate = exchangeRates[baseCurrency] || 1

    // Önce TRY'ye çevir, sonra base currency'e
    const amountInTRY = amount * fromRate
    return amountInTRY / baseRate
}

function computeHoldings(
    assets: Asset[],
    transactions: Transaction[],
    baseCurrency: string,
    exchangeRates: { [key: string]: number }
): AssetHolding[] {
    return assets.map((asset) => {
        const assetTxs = transactions.filter((t) => t.asset_id === asset.id)

        let totalQuantity = 0
        let totalCost = 0

        for (const tx of assetTxs) {
            // Her transaction'ın tutarını base currency'e çevir
            const costInBaseCurrency = convertToBaseCurrency(
                tx.amount * tx.price,
                tx.currency,
                baseCurrency,
                exchangeRates
            )

            if (tx.type === 'BUY' || tx.type === 'DEPOSIT') {
                totalCost += costInBaseCurrency
                totalQuantity += tx.amount
            } else if (tx.type === 'SELL' || tx.type === 'WITHDRAW') {
                // Weighted average cost reduction
                if (totalQuantity > 0) {
                    const avgCostPerUnit = totalCost / totalQuantity
                    totalCost -= tx.amount * avgCostPerUnit
                }
                totalQuantity -= tx.amount
            }
        }

        totalQuantity = Math.max(0, totalQuantity)
        totalCost = Math.max(0, totalCost)
        const avgCost = totalQuantity > 0 ? totalCost / totalQuantity : 0

        // Convert asset price from its currency to base currency
        const currentPriceInAssetCurrency = asset.manual_price || 0
        const currentPriceInBaseCurrency = convertToBaseCurrency(
            currentPriceInAssetCurrency,
            asset.currency || 'USD',
            baseCurrency,
            exchangeRates
        )

        const currentValue = totalQuantity * currentPriceInBaseCurrency
        const pnl = currentValue - totalCost
        const pnlPercent = totalCost > 0 ? ((currentValue - totalCost) / totalCost) * 100 : 0

        return {
            ...asset,
            quantity: totalQuantity,
            avgCost,
            totalCost,
            currentPrice: currentPriceInBaseCurrency,
            currentValue,
            pnl,
            pnlPercent
        }
    })
}

export const useAssetStore = create<AssetStore>((set, get) => ({
    assets: [],
    holdings: [],
    transactions: [],
    isLoading: false,
    selectedAssetId: null,

    loadAssets: async () => {
        set({ isLoading: true })
        try {
            const assets = await window.api.db.getAssets()
            const transactions = await window.api.db.getTransactions()
            const { baseCurrency, exchangeRates } = useAppStore.getState()
            const holdings = computeHoldings(assets, transactions, baseCurrency, exchangeRates)
            set({ assets, transactions, holdings, isLoading: false })
        } catch (error) {
            logError(error, { context: 'loadAssets' })
            toast.error(getUserFriendlyMessage(error))
            set({ isLoading: false })
        }
    },

    loadTransactions: async (assetId) => {
        try {
            const transactions = await window.api.db.getTransactions(assetId)
            const { assets } = get()
            const allTxs = assetId ? [...get().transactions.filter(t => t.asset_id !== assetId), ...transactions] : transactions
            const { baseCurrency, exchangeRates } = useAppStore.getState()
            const holdings = computeHoldings(assets, allTxs, baseCurrency, exchangeRates)
            set({ transactions: allTxs, holdings })
        } catch (error) {
            logError(error, { context: 'loadTransactions', assetId })
            toast.error(getUserFriendlyMessage(error))
        }
    },

    addAsset: async (asset) => {
        try {
            await window.api.db.createAsset(asset)
            await get().loadAssets()
            toast.success('Varlık başarıyla eklendi')
        } catch (error) {
            logError(error, { context: 'addAsset', asset })
            toast.error(getUserFriendlyMessage(error))
            throw error
        }
    },

    updateAsset: async (id, updates) => {
        try {
            await window.api.db.updateAsset(id, updates)
            await get().loadAssets()
            toast.success('Varlık başarıyla güncellendi')
        } catch (error) {
            logError(error, { context: 'updateAsset', id, updates })
            toast.error(getUserFriendlyMessage(error))
            throw error
        }
    },

    removeAsset: async (id) => {
        try {
            await window.api.db.deleteAsset(id)
            await get().loadAssets()
            toast.success('Varlık başarıyla silindi')
        } catch (error) {
            logError(error, { context: 'removeAsset', id })
            toast.error(getUserFriendlyMessage(error))
            throw error
        }
    },

    addTransaction: async (tx) => {
        try {
            const created = await window.api.db.createTransaction(tx)
            await get().loadAssets()
            toast.success('İşlem başarıyla eklendi')
            return created
        } catch (error) {
            logError(error, { context: 'addTransaction', tx })
            toast.error(getUserFriendlyMessage(error))
            throw error
        }
    },

    removeTransaction: async (id) => {
        try {
            await window.api.db.deleteTransaction(id)
            await get().loadAssets()
            toast.success('İşlem başarıyla silindi')
        } catch (error) {
            logError(error, { context: 'removeTransaction', id })
            toast.error(getUserFriendlyMessage(error))
            throw error
        }
    },

    selectAsset: (id) => set({ selectedAssetId: id }),

    getPortfolioSummary: () => {
        const { holdings } = get()
        const totalValue = holdings.reduce((sum, h) => sum + h.currentValue, 0)
        const totalCost = holdings.reduce((sum, h) => sum + h.totalCost, 0)
        const totalPnl = totalValue - totalCost
        const totalPnlPercent = totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : 0
        return {
            totalValue,
            totalCost,
            totalPnl,
            totalPnlPercent,
            assetCount: holdings.length
        }
    }
}))
