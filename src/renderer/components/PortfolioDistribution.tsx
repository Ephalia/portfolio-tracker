import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts'
import { useCurrency } from '../hooks/useCurrency'
import { useTranslation } from '../hooks/useTranslation'
import type { AssetHolding, AssetType } from '../../shared/types'

const COLORS = ['#6366f1', '#a78bfa', '#f472b6', '#10b981', '#f59e0b', '#3b82f6', '#ef4444', '#14b8a6']

// Helper function to get translated asset type label
function getAssetTypeLabel(type: AssetType, t: (key: string) => string): string {
    const typeMap: Record<AssetType, string> = {
        'STOCK': t('assets_type_stock'),
        'CRYPTO': t('assets_type_crypto'),
        'FIAT': t('assets_type_currency'),
        'PRECIOUS_METAL': t('assets_type_metal'),
        'COMMODITY': t('assets_type_commodity'),
        'REAL_ESTATE': t('assets_type_property')
    }
    return typeMap[type] || type
}

interface PortfolioDistributionProps {
    holdings: AssetHolding[]
}

export default function PortfolioDistribution({ holdings }: PortfolioDistributionProps) {
    const { format: formatCurrency } = useCurrency()
    const { t } = useTranslation()

    // Pie chart data
    const pieData = holdings
        .filter((h) => h.currentValue > 0)
        .map((h) => ({
            name: h.name,
            value: h.currentValue,
            symbol: h.symbol
        }))

    // Group by asset type
    const byType = holdings.reduce((acc, h) => {
        if (h.currentValue > 0) {
            acc[h.type] = (acc[h.type] || 0) + h.currentValue
        }
        return acc
    }, {} as Record<AssetType, number>)

    const typeData = Object.entries(byType).map(([type, value]) => ({
        name: getAssetTypeLabel(type as AssetType, t),
        value
    }))

    if (holdings.length === 0 || pieData.length === 0) {
        return (
            <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20, color: 'var(--color-text-primary)' }}>
                    {t('dash_distribution')}
                </h3>
                <div style={{
                    height: 300,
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
                        textAlign: 'center'
                    }}>
                        {t('dash_no_assets')}
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20, color: 'var(--color-text-primary)' }}>
                {t('dash_distribution')}
            </h3>
            <div style={{ height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={typeData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            outerRadius={100}
                            fill="#8884d8"
                            dataKey="value"
                            strokeWidth={0}
                        >
                            {typeData.map((_, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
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
        </div>
    )
}
