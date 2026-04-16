import { create } from 'zustand'
import toast from 'react-hot-toast'
import type { MarketQuote, SyntheticAsset } from '../../shared/types'
import { getUserFriendlyMessage, logError } from '../utils/errorHandler'

interface MarketStore {
    quotes: MarketQuote[]
    syntheticAssets: SyntheticAsset[]
    watchlist: string[]
    isLoading: boolean
    lastUpdated: string | null

    // Actions
    fetchSyntheticAssets: () => Promise<void>
    fetchWatchlistQuotes: () => Promise<void>
    fetchQuote: (symbol: string) => Promise<MarketQuote | null>
    addToWatchlist: (symbol: string) => void
    removeFromWatchlist: (symbol: string) => void
}

export const useMarketStore = create<MarketStore>((set, get) => ({
    quotes: [],
    syntheticAssets: [],
    watchlist: [],
    isLoading: false,
    lastUpdated: null,

    fetchSyntheticAssets: async () => {
        set({ isLoading: true })
        try {
            const syntheticAssets = await window.api.market.getSyntheticAssets()
            set({ syntheticAssets, isLoading: false, lastUpdated: new Date().toISOString() })
        } catch (error) {
            console.error('Failed to fetch synthetic assets:', error)
            set({ isLoading: false })
        }
    },

    fetchWatchlistQuotes: async () => {
        const { watchlist } = get()
        if (watchlist.length === 0) return
        set({ isLoading: true })
        try {
            const quotes = await window.api.market.fetchMultipleQuotes(watchlist)
            set({ quotes, isLoading: false, lastUpdated: new Date().toISOString() })
        } catch (error) {
            console.error('Failed to fetch watchlist quotes:', error)
            set({ isLoading: false })
        }
    },

    fetchQuote: async (symbol: string) => {
        try {
            const quote = await window.api.market.fetchQuote(symbol)
            return quote
        } catch {
            return null
        }
    },

    addToWatchlist: (symbol: string) => {
        const { watchlist } = get()
        if (!watchlist.includes(symbol)) {
            set({ watchlist: [...watchlist, symbol] })
        }
    },

    removeFromWatchlist: (symbol: string) => {
        set({ watchlist: get().watchlist.filter(s => s !== symbol) })
    }
}))
