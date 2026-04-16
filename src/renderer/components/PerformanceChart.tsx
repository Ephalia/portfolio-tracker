import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { useCurrency } from '../hooks/useCurrency'
import { useTranslation } from '../hooks/useTranslation'
import { useState } from 'react'

interface PerformanceChartProps {
    snapshots: any[]
    isLoading: boolean
}

export default function PerformanceChart({ snapshots, isLoading }: PerformanceChartProps) {
    const { format: formatCurrency } = useCurrency()
    const { t } = useTranslation()
    const [showAllValues, setShowAllValues] = useState(false)

    // Area chart data from snapshots
    const sparkData = snapshots
        .slice()
        .reverse() // Oldest to newest for chart
        .map((snapshot) => {
            const date = new Date(snapshot.date)
            return {
                date: date.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' }),
                fullDate: date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
                value: snapshot.total_value
            }
        })

    const hasEnoughDataForChart = snapshots.length >= 2
    const tableData = sparkData.slice().reverse()
    const displayedTableData = showAllValues ? tableData : tableData.slice(0, 5)
    const hasMoreData = tableData.length > 5

    if (isLoading) {
        return (
            <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20, color: 'var(--color-text-primary)' }}>
                    {t('dash_performance')}
                </h3>
                <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ fontSize: 14, color: 'var(--color-text-muted)' }}>
                        {t('dash_loading')}
                    </div>
                </div>
            </div>
        )
    }

    if (!hasEnoughDataForChart) {
        return (
            <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20, color: 'var(--color-text-primary)' }}>
                    {t('dash_performance')}
                </h3>
                <div style={{
                    height: 260,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 12
                }}>
                    <div style={{ fontSize: 48 }}>📊</div>
                    <div style={{
                        fontSize: 14,
                        color: 'var(--color-text-muted)',
                        textAlign: 'center',
                        maxWidth: 300
                    }}>
                        {t('dash_no_data')}
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20, color: 'var(--color-text-primary)' }}>
                {t('dash_performance')}
            </h3>
            <div style={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={sparkData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                        <XAxis
                            dataKey="date"
                            stroke="var(--color-text-muted)"
                            style={{ fontSize: 11 }}
                            tickLine={false}
                        />
                        <YAxis
                            stroke="var(--color-text-muted)"
                            style={{ fontSize: 11 }}
                            tickLine={false}
                            tickFormatter={(value) => {
                                if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`
                                if (value >= 1000) return `${(value / 1000).toFixed(0)}K`
                                return value.toString()
                            }}
                        />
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
                                fontWeight: 600,
                                marginBottom: 4
                            }}
                            itemStyle={{
                                color: '#fff'
                            }}
                            formatter={(value: number, name: string, props: any) => [
                                formatCurrency(value),
                                props.payload.fullDate
                            ]}
                        />
                        <Area
                            type="monotone"
                            dataKey="value"
                            stroke="#6366f1"
                            strokeWidth={2.5}
                            fill="url(#colorValue)"
                            connectNulls={false}
                            dot={{ r: 5, fill: '#6366f1', stroke: '#fff', strokeWidth: 2 }}
                            activeDot={{ r: 8, fill: '#6366f1', stroke: '#fff', strokeWidth: 2 }}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
            {/* Value Table Below Chart */}
            <div style={{ marginTop: 20 }}>
                {showAllValues ? (
                    <div style={{
                        maxHeight: '300px',
                        overflowY: 'auto',
                        overflowX: 'hidden',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-sm)',
                        background: 'rgba(0,0,0,0.2)'
                    }}>
                        <table style={{ width: '100%', fontSize: 12 }}>
                            <thead style={{
                                position: 'sticky',
                                top: 0,
                                background: 'var(--color-bg-elevated)',
                                zIndex: 1,
                                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                            }}>
                                <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                                    <th style={{ textAlign: 'left', padding: '8px 4px', color: 'var(--color-text-muted)', fontWeight: 600 }}>{t('dash_date')}</th>
                                    <th style={{ textAlign: 'right', padding: '8px 4px', color: 'var(--color-text-muted)', fontWeight: 600 }}>{t('dash_portfolio_value')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tableData.map((item, idx) => (
                                    <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                        <td style={{ padding: '6px 4px', color: 'var(--color-text-secondary)' }}>{item.fullDate}</td>
                                        <td className="blur-target" style={{ padding: '6px 4px', textAlign: 'right', fontWeight: 600, color: 'var(--color-text-primary)' }}>
                                            {formatCurrency(item.value)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <table style={{ width: '100%', fontSize: 12 }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                                <th style={{ textAlign: 'left', padding: '8px 4px', color: 'var(--color-text-muted)', fontWeight: 600 }}>{t('dash_date')}</th>
                                <th style={{ textAlign: 'right', padding: '8px 4px', color: 'var(--color-text-muted)', fontWeight: 600 }}>{t('dash_portfolio_value')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {displayedTableData.map((item, idx) => (
                                <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                    <td style={{ padding: '6px 4px', color: 'var(--color-text-secondary)' }}>{item.fullDate}</td>
                                    <td className="blur-target" style={{ padding: '6px 4px', textAlign: 'right', fontWeight: 600, color: 'var(--color-text-primary)' }}>
                                        {formatCurrency(item.value)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
                {hasMoreData && (
                    <div style={{ marginTop: 12, textAlign: 'center' }}>
                        <button
                            className="btn btn-secondary"
                            style={{ fontSize: 12, padding: '6px 16px' }}
                            onClick={() => setShowAllValues(!showAllValues)}
                        >
                            {showAllValues ? t('dash_show_less') : t('dash_show_more')}
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}
