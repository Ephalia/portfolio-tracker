import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts'
import { useCurrency } from '../hooks/useCurrency'
import { useTranslation } from '../hooks/useTranslation'
import type { PortfolioSummary, CashFlowSummary } from '../../shared/types'

interface NetLiquidAssetsCardProps {
    summary: PortfolioSummary
    cashSummary: CashFlowSummary
    netLiquidAssets: number
}

export default function NetLiquidAssetsCard({ summary, cashSummary, netLiquidAssets }: NetLiquidAssetsCardProps) {
    const { format: formatCurrency } = useCurrency()
    const { t } = useTranslation()

    return (
        <div className="glass-card" style={{ padding: 24, gridColumn: '1 / -1' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 24, alignItems: 'center' }}>
                {/* Left: Info */}
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                        <div style={{
                            width: 48,
                            height: 48,
                            borderRadius: 'var(--radius-md)',
                            background: 'linear-gradient(135deg, var(--color-accent), var(--color-accent-hover))',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 24
                        }}>💎</div>
                        <span style={{ color: 'var(--color-text-secondary)', fontSize: 14, fontWeight: 600 }}>
                            {t('dash_net_liquid_assets')}
                        </span>
                    </div>
                    <div className="blur-target" style={{
                        fontSize: 36,
                        fontWeight: 800,
                        letterSpacing: '-0.02em',
                        background: 'linear-gradient(135deg, var(--color-accent), var(--color-accent-hover))',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text',
                        marginBottom: 8
                    }}>
                        {formatCurrency(netLiquidAssets)}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                        {t('dash_portfolio')}: {formatCurrency(summary.totalValue)} + {t('dash_cash')}: {formatCurrency(cashSummary.netCash)}
                    </div>
                </div>

                {/* Right: Pie Chart */}
                <div>
                    <div style={{ height: 180 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={[
                                        { name: t('dash_portfolio'), value: summary.totalValue },
                                        { name: t('dash_cash'), value: Math.max(0, cashSummary.netCash) }
                                    ]}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={50}
                                    outerRadius={75}
                                    paddingAngle={3}
                                    dataKey="value"
                                    strokeWidth={0}
                                >
                                    <Cell fill="#6366f1" />
                                    <Cell fill="#10b981" />
                                </Pie>
                                <Tooltip
                                    contentStyle={{
                                        background: 'var(--color-bg-elevated)',
                                        border: '1px solid var(--color-border)',
                                        borderRadius: 'var(--radius-md)',
                                        color: '#fff',
                                        fontSize: 13
                                    }}
                                    labelStyle={{
                                        color: '#fff',
                                        fontWeight: 600
                                    }}
                                    itemStyle={{
                                        color: '#fff'
                                    }}
                                    formatter={(value, name) => [formatCurrency(Number(value)), name]}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    {/* Legend */}
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginTop: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
                            <div style={{ width: 10, height: 10, borderRadius: 3, background: '#6366f1' }} />
                            <span style={{ color: 'var(--color-text-secondary)' }}>{t('dash_portfolio')}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
                            <div style={{ width: 10, height: 10, borderRadius: 3, background: '#10b981' }} />
                            <span style={{ color: 'var(--color-text-secondary)' }}>{t('dash_cash')}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
