import { useEffect, useState, useMemo } from 'react'
import { useAssetStore } from '../stores/useAssetStore'
import { useCashStore } from '../stores/useCashStore'
import { useTranslation } from '../hooks/useTranslation'
import NetLiquidAssetsCard from '../components/NetLiquidAssetsCard'
import DashboardStats from '../components/DashboardStats'
import PerformanceChart from '../components/PerformanceChart'
import PortfolioDistribution from '../components/PortfolioDistribution'
import PerformersWidget from '../components/PerformersWidget'

export default function Dashboard() {
    const { holdings, loadAssets, getPortfolioSummary } = useAssetStore()
    const { loadCashTransactions, getCashFlowSummary } = useCashStore()
    const { t } = useTranslation()

    // Memoize expensive calculations
    const summary = useMemo(() => getPortfolioSummary(), [holdings])
    const cashSummary = useMemo(() => getCashFlowSummary(), [])
    const netLiquidAssets = useMemo(() => summary.totalValue + cashSummary.netCash, [summary, cashSummary])

    const [snapshots, setSnapshots] = useState<any[]>([])
    const [isLoadingSnapshots, setIsLoadingSnapshots] = useState(true)

    useEffect(() => {
        loadAssets()
        loadCashTransactions()
    }, [loadAssets, loadCashTransactions])

    // Load portfolio snapshots
    useEffect(() => {
        const loadSnapshots = async () => {
            try {
                setIsLoadingSnapshots(true)
                // Delete invalid snapshots (0 or negative values) first
                await window.api.db.deleteInvalidSnapshots()
                const data = await window.api.db.getPortfolioSnapshots(30)
                setSnapshots(data)
            } catch (error) {
                console.error('Failed to load snapshots:', error)
            } finally {
                setIsLoadingSnapshots(false)
            }
        }
        loadSnapshots()
    }, [holdings]) // Reload when holdings change

    return (
        <div style={{ padding: 28, overflow: 'auto', height: '100%' }}>
            {/* Header */}
            <div style={{ marginBottom: 28 }} className="animate-fade-in">
                <h1 style={{
                    fontSize: 28,
                    fontWeight: 800,
                    letterSpacing: '-0.02em',
                    marginBottom: 4
                }}>
                    <span className="gradient-text">{t('dash_title')}</span>
                </h1>
                <p style={{ color: 'var(--color-text-muted)', fontSize: 14 }}>
                    {t('dash_desc')}
                </p>
            </div>

            {/* Stats Grid */}
            <div className="stagger" style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: 16,
                marginBottom: 28
            }}>
                {/* Net Liquid Assets - Full Width */}
                <NetLiquidAssetsCard
                    summary={summary}
                    cashSummary={cashSummary}
                    netLiquidAssets={netLiquidAssets}
                />

                {/* Stats Cards */}
                <DashboardStats
                    summary={summary}
                    cashSummary={cashSummary}
                    netLiquidAssets={netLiquidAssets}
                />
            </div>

            {/* Charts Grid */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
                gap: 16,
                marginBottom: 28
            }}>
                <PerformanceChart
                    snapshots={snapshots}
                    isLoading={isLoadingSnapshots}
                />
                <PortfolioDistribution holdings={holdings} />
            </div>

            {/* Performers */}
            <PerformersWidget holdings={holdings} />
        </div>
    )
}
