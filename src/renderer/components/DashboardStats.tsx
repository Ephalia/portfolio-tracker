import { useCurrency } from '../hooks/useCurrency'
import { useTranslation } from '../hooks/useTranslation'
import { getValueColor, getTrendArrow } from '../utils/colorUtils'
import type { PortfolioSummary, CashFlowSummary } from '../../shared/types'

interface DashboardStatsProps {
    summary: PortfolioSummary
    cashSummary: CashFlowSummary
    netLiquidAssets: number
}

export default function DashboardStats({ summary, cashSummary, netLiquidAssets }: DashboardStatsProps) {
    const { format: formatCurrency } = useCurrency()
    const { t } = useTranslation()

    return (
        <div className="stagger" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 16,
            marginBottom: 28
        }}>
            {/* Net Worth */}
            <div className="glass-card" style={{ padding: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                    <div style={{
                        width: 40,
                        height: 40,
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--color-accent-glow)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 20
                    }}>💎</div>
                    <span style={{ color: 'var(--color-text-secondary)', fontSize: 13, fontWeight: 500 }}>
                        {t('dash_net_worth')}
                    </span>
                </div>
                <div className="stat-value blur-target" style={{ marginBottom: 6 }}>
                    {formatCurrency(summary.totalValue)}
                </div>
                <div style={{
                    fontSize: 13,
                    color: 'var(--color-text-muted)'
                }}>
                    {summary.assetCount} {t('dash_asset_count')}
                </div>
            </div>

            {/* Total Cost */}
            <div className="glass-card" style={{ padding: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                    <div style={{
                        width: 40,
                        height: 40,
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--color-accent-glow)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 20
                    }}>💰</div>
                    <span style={{ color: 'var(--color-text-secondary)', fontSize: 13, fontWeight: 500 }}>
                        {t('dash_total_cost')}
                    </span>
                </div>
                <div className="stat-value blur-target">
                    {formatCurrency(summary.totalCost)}
                </div>
            </div>

            {/* P&L */}
            <div className="glass-card" style={{ padding: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                    <div style={{
                        width: 40,
                        height: 40,
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--color-accent-glow)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 20
                    }}>📈</div>
                    <span style={{ color: 'var(--color-text-secondary)', fontSize: 13, fontWeight: 500 }}>
                        {t('dash_pnl')}
                    </span>
                </div>
                <div className="stat-value blur-target" style={{
                    color: getValueColor(summary.totalPnl),
                    marginBottom: 6
                }}>
                    {getTrendArrow(summary.totalPnl)} {formatCurrency(Math.abs(summary.totalPnl))}
                </div>
                <div style={{
                    fontSize: 13,
                    color: getValueColor(summary.totalPnlPercent)
                }}>
                    {summary.totalPnlPercent >= 0 ? '+' : ''}{summary.totalPnlPercent.toFixed(2)}%
                </div>
            </div>
        </div>
    )
}
