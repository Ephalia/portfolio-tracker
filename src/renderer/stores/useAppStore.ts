import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import toast from 'react-hot-toast'
import { fetchExchangeRates, invertRates } from '../services/exchangeRateService'
import { getUserFriendlyMessage, logError } from '../utils/errorHandler'

type Theme = 'dark' | 'light'
type Language = 'en' | 'tr'
type Page = 'dashboard' | 'assets' | 'transactions' | 'cashflow' | 'markets' | 'settings'

interface AppStore {
    theme: Theme
    language: Language
    baseCurrency: string
    exchangeRates: { [key: string]: number }
    currentPage: Page
    privacyMode: boolean
    sidebarCollapsed: boolean
    settingsHydrated: boolean

    // Actions
    setTheme: (theme: Theme) => void
    setLanguage: (lang: Language) => void
    setBaseCurrency: (currency: string) => void
    setExchangeRates: (rates: { [key: string]: number }) => void
    fetchExchangeRates: () => Promise<void>
    setCurrentPage: (page: Page) => void
    togglePrivacyMode: () => void
    toggleSidebar: () => void
    loadSettings: () => Promise<void>
}

export const useAppStore = create<AppStore>()(
    persist(
        (set, get) => ({
            theme: 'dark',
            language: 'tr',
            baseCurrency: 'TRY',
            exchangeRates: {
                USD: 32.50,
                EUR: 35.20,
                TRY: 1,
                GBP: 41.30
            },
            currentPage: 'dashboard',
            privacyMode: false,
            sidebarCollapsed: false,
            settingsHydrated: false,

            setTheme: (theme) => {
                set({ theme })
                // Direct DOM manipulation
                document.documentElement.classList.remove('light', 'dark')
                document.documentElement.classList.add(theme)
                // Async DB update
                window.api.db.setSetting('theme', theme).catch((error) => {
                    logError(error, { context: 'setTheme', theme })
                    toast.error('Tema ayarı kaydedilemedi')
                })
            },

            setLanguage: (language) => {
                set({ language })
                window.api.db.setSetting('language', language).catch((error) => {
                    logError(error, { context: 'setLanguage', language })
                    toast.error('Dil ayarı kaydedilemedi')
                })
            },

            setBaseCurrency: (baseCurrency) => {
                set({ baseCurrency })
                window.api.db.setSetting('base_currency', baseCurrency).catch((error) => {
                    logError(error, { context: 'setBaseCurrency', baseCurrency })
                    toast.error('Para birimi ayarı kaydedilemedi')
                })
            },

            setExchangeRates: (exchangeRates) => {
                set({ exchangeRates })
            },

            fetchExchangeRates: async () => {
                try {
                    const rates = await fetchExchangeRates('TRY')
                    // API TRY bazlı döndürüyor, biz ters çeviriyoruz
                    // Örnek: API'den 0.031 gelirse (1 TRY = 0.031 USD)
                    // Biz 32.26 olarak saklıyoruz (1 USD = 32.26 TRY)
                    const invertedRates = invertRates(rates)
                    set({ exchangeRates: invertedRates })
                } catch (error) {
                    logError(error, { context: 'fetchExchangeRates' })
                    // Don't show toast for exchange rate failures - use cached rates
                }
            },

            setCurrentPage: (currentPage) => set({ currentPage }),

            togglePrivacyMode: () => {
                const next = !get().privacyMode
                set({ privacyMode: next })
                if (next) {
                    document.body.classList.add('privacy-blur')
                } else {
                    document.body.classList.remove('privacy-blur')
                }
            },

            toggleSidebar: () => set({ sidebarCollapsed: !get().sidebarCollapsed }),

            // Hydration Pattern: Read from SQLite but respect persist
            loadSettings: async () => {
                try {
                    // Start with what we have in localStorage (via persist)
                    const currentTheme = get().theme
                    document.documentElement.classList.remove('light', 'dark')
                    document.documentElement.classList.add(currentTheme)

                    // Fetch exchange rates
                    await get().fetchExchangeRates()

                    // Then fetch authoritative settings from DB
                    const settings = await window.api.db.getSettings()
                    if (!settings || settings.length === 0) {
                        set({ settingsHydrated: true })
                        return
                    }

                    const map = Object.fromEntries(settings.map(s => [s.key, s.value]))
                    const dbTheme = (map.theme as Theme) || currentTheme

                    // Apply DB theme if different
                    if (dbTheme !== currentTheme) {
                        document.documentElement.classList.remove('light', 'dark')
                        document.documentElement.classList.add(dbTheme)
                    }

                    set({
                        theme: dbTheme,
                        language: (map.language as Language) || get().language,
                        baseCurrency: map.base_currency || get().baseCurrency,
                        settingsHydrated: true
                    })
                } catch (error) {
                    logError(error, { context: 'loadSettings' })
                    toast.error(getUserFriendlyMessage(error))
                    set({ settingsHydrated: true })
                }
            }
        }),
        {
            name: 'finance-os-storage', // unique name
            partialize: (state) => ({
                theme: state.theme,
                language: state.language,
                baseCurrency: state.baseCurrency,
                sidebarCollapsed: state.sidebarCollapsed,
                privacyMode: state.privacyMode
            })
        }
    )
)
