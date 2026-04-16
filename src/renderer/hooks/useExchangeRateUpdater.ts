import { useEffect } from 'react'
import { useAppStore } from '../stores/useAppStore'

// Döviz kurlarını otomatik güncelleyen hook
export function useExchangeRateUpdater() {
    const fetchExchangeRates = useAppStore((state) => state.fetchExchangeRates)

    useEffect(() => {
        // İlk yükleme
        fetchExchangeRates()

        // Her 30 dakikada bir güncelle
        const interval = setInterval(() => {
            fetchExchangeRates()
        }, 30 * 60 * 1000) // 30 dakika

        return () => clearInterval(interval)
    }, [fetchExchangeRates])
}
