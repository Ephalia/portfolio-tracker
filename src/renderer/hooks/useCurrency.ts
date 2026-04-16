import { useCallback } from 'react'
import { useAppStore } from '../stores/useAppStore'

export const useCurrency = () => {
    const { baseCurrency, language } = useAppStore()

    const format = useCallback((value: number, currency?: string) => {
        const targetCurrency = currency || baseCurrency
        const locale = language === 'tr' ? 'tr-TR' : 'en-US'

        try {
            return new Intl.NumberFormat(locale, {
                style: 'currency',
                currency: targetCurrency,
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }).format(value)
        } catch (e) {
            // Fallback if currency code is invalid
            return `${value.toFixed(2)} ${targetCurrency}`
        }
    }, [baseCurrency, language])

    return { format, baseCurrency }
}
