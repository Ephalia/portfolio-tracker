import { useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { useAppStore } from './stores/useAppStore'
import { useExchangeRateUpdater } from './hooks/useExchangeRateUpdater'
import { useSnapshotManager } from './hooks/useSnapshotManager'
import ErrorBoundary from './components/ErrorBoundary'
import Titlebar from './components/Titlebar'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import AssetsPage from './pages/AssetsPage'
import TransactionsPage from './pages/TransactionsPage'
import CashFlowPage from './pages/CashFlowPage'
import MarketsPage from './pages/MarketsPage'
import SettingsPage from './pages/SettingsPage'

export default function App() {
    const { currentPage, settingsHydrated, loadSettings, setCurrentPage, togglePrivacyMode } = useAppStore()

    // Otomatik döviz kuru güncellemesi
    useExchangeRateUpdater()

    // Günlük portföy snapshot yönetimi
    useSnapshotManager()

    useEffect(() => {
        loadSettings()

        // Keyboard shortcuts
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey) {
                switch (e.key.toLowerCase()) {
                    case 'd': e.preventDefault(); setCurrentPage('dashboard'); break
                    case 'a': e.preventDefault(); setCurrentPage('assets'); break
                    case 't': e.preventDefault(); setCurrentPage('transactions'); break
                    case 'w': e.preventDefault(); setCurrentPage('cashflow'); break
                    case 'm': e.preventDefault(); setCurrentPage('markets'); break
                    case 'p': e.preventDefault(); togglePrivacyMode(); break
                }
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [loadSettings, setCurrentPage, togglePrivacyMode])

    const renderPage = () => {
        switch (currentPage) {
            case 'dashboard': return <Dashboard />
            case 'assets': return <AssetsPage />
            case 'transactions': return <TransactionsPage />
            case 'cashflow': return <CashFlowPage />
            case 'markets': return <MarketsPage />
            case 'settings': return <SettingsPage />
            default: return <Dashboard />
        }
    }

    // Don't render until settings are hydrated (prevents theme flicker)
    if (!settingsHydrated) {
        return (
            <div style={{
                height: '100vh',
                background: '#0a0a0f',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
            }}>
                <div style={{ textAlign: 'center', color: '#6366f1' }}>
                    <div style={{ fontSize: 36, marginBottom: 16 }}>💎</div>
                    <div style={{ fontSize: 14, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                        Finance OS
                    </div>
                </div>
            </div>
        )
    }

    return (
        <ErrorBoundary>
            <Toaster
                position="top-right"
                toastOptions={{
                    duration: 4000,
                    style: {
                        background: 'var(--color-bg-secondary)',
                        color: 'var(--color-text-primary)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: 14
                    },
                    success: {
                        iconTheme: {
                            primary: 'var(--color-green)',
                            secondary: 'var(--color-bg-secondary)'
                        }
                    },
                    error: {
                        iconTheme: {
                            primary: 'var(--color-red)',
                            secondary: 'var(--color-bg-secondary)'
                        }
                    }
                }}
            />
            <div style={{
                height: '100vh',
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--color-bg-primary)'
            }}>
                <Titlebar />
                <div style={{
                    flex: 1,
                    display: 'flex',
                    overflow: 'hidden'
                }}>
                    <Sidebar />
                    <main style={{
                        flex: 1,
                        overflow: 'hidden',
                        position: 'relative'
                    }}>
                        {/* Ambient Background Glow */}
                        <div style={{
                            position: 'absolute',
                            top: -200,
                            right: -200,
                            width: 500,
                            height: 500,
                            borderRadius: '50%',
                            background: 'radial-gradient(circle, rgba(99, 102, 241, 0.06) 0%, transparent 70%)',
                            pointerEvents: 'none',
                            zIndex: 0
                        }} />
                        <div style={{
                            position: 'absolute',
                            bottom: -300,
                            left: -200,
                            width: 600,
                            height: 600,
                            borderRadius: '50%',
                            background: 'radial-gradient(circle, rgba(167, 139, 250, 0.04) 0%, transparent 70%)',
                            pointerEvents: 'none',
                            zIndex: 0
                        }} />
                        <div style={{ position: 'relative', zIndex: 1, height: '100%' }}>
                            {renderPage()}
                        </div>
                    </main>
                </div>
            </div>
        </ErrorBoundary>
    )
}
