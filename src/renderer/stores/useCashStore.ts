import { create } from 'zustand'
import toast from 'react-hot-toast'
import type { CashTransaction, CashFlowSummary } from '../../shared/types'
import { getUserFriendlyMessage, logError } from '../utils/errorHandler'
import { useAppStore } from './useAppStore'

interface CashStore {
    cashTransactions: CashTransaction[]
    isLoading: boolean

    // Actions
    loadCashTransactions: () => Promise<void>
    addCashTransaction: (tx: Omit<CashTransaction, 'id'>) => Promise<CashTransaction>
    removeCashTransaction: (id: string) => Promise<void>

    // Computed
    getCashFlowSummary: () => CashFlowSummary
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

export const useCashStore = create<CashStore>((set, get) => ({
    cashTransactions: [],
    isLoading: false,

    loadCashTransactions: async () => {
        set({ isLoading: true })
        try {
            const cashTransactions = await window.api.db.getCashTransactions()
            set({ cashTransactions, isLoading: false })
        } catch (error) {
            logError(error, { context: 'loadCashTransactions' })
            toast.error(getUserFriendlyMessage(error))
            set({ isLoading: false })
        }
    },

    addCashTransaction: async (tx) => {
        try {
            const created = await window.api.db.createCashTransaction(tx)
            await get().loadCashTransactions()
            toast.success('Nakit işlemi başarıyla eklendi')
            return created
        } catch (error) {
            logError(error, { context: 'addCashTransaction', tx })
            toast.error(getUserFriendlyMessage(error))
            throw error
        }
    },

    removeCashTransaction: async (id) => {
        try {
            await window.api.db.deleteCashTransaction(id)
            await get().loadCashTransactions()
            toast.success('Nakit işlemi başarıyla silindi')
        } catch (error) {
            logError(error, { context: 'removeCashTransaction', id })
            toast.error(getUserFriendlyMessage(error))
            throw error
        }
    },

    getCashFlowSummary: () => {
        const { cashTransactions } = get()
        const { baseCurrency, exchangeRates } = useAppStore.getState()

        const totalIncome = cashTransactions
            .filter(t => t.type === 'INCOME')
            .reduce((sum, t) => {
                const convertedAmount = convertToBaseCurrency(
                    t.amount,
                    t.currency || 'TRY',
                    baseCurrency,
                    exchangeRates
                )
                return sum + convertedAmount
            }, 0)

        const totalExpense = cashTransactions
            .filter(t => t.type === 'EXPENSE')
            .reduce((sum, t) => {
                const convertedAmount = convertToBaseCurrency(
                    t.amount,
                    t.currency || 'TRY',
                    baseCurrency,
                    exchangeRates
                )
                return sum + convertedAmount
            }, 0)

        return {
            totalIncome,
            totalExpense,
            netCash: totalIncome - totalExpense
        }
    }
}))
