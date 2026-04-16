import { useCurrency } from '../hooks/useCurrency'
import { useTranslation } from '../hooks/useTranslation'
import { getValueColor, getTrendArrow } from '../utils/colorUtils'
import type { AssetHolding } from '../../shared/types'

interface PerformersWidgetProps {
    holdings: AssetHolding[]
}

export default function PerformersWidget({ holdings }: PerformersWidgetProps) {
    const { format: formatCurrency } = useCurrency()
    const { t } = useTranslation()

    // Calculate best and worst performers
    const performers = holdings
        .filter((h) => h.quantity > 0)
        .map((h) => ({
            name: h.name,
            symbol: h.symbol,
            pnlPercent: h.pnlPercent ?? 0,
            pnl: h.pnl ?? 0
        }))
        .filter((p) => typeof p.pnlPercent === 'number' && !isNaN(p.pnlPercent))
        .sort((a, b) => b.pnlPercent - a.pnlPercent)

    const bestPerformers = performers.slice(0, 3)
    const worstPerformers = performers.slice(-3).reverse()

    if (performers.length === 0) {
        return (
            <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20, color: 'var(--color-text-primary)' }}>
                    {t('dash_performers')}
                </h3>
                <div style={{
                    height: 200,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 12
                }}>
                    <div style={{ fontSize: 48 }}>🏆</div>
                    <div style={{
                        fontSize: 14,
                        color: 'var(--color-text-muted)',
                        textAlign: 'center'
                    }}>
                        {t('dash_no_performers')}
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20, color: 'var(--color-text-primary)' }}>
                {t('dash_performers')}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                {/* Best Performers */}
                <div>
                    <div style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: 'var(--color-text-secondary)',
                        marginBottom: 12,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6
                    }}>
                        <span>🏆</span>
                        <span>{t('dash_best')}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {bestPerformers.map((p, idx) => (
                            <div key={idx} style={{
                                padding: 12,
                                background: 'rgba(16, 185, 129, 0.1)',
                                border: '1px solid rgba(16, 185, 129, 0.2)',
                                borderRadius: 'var(--radius-sm)'
                            }}>
                                <div style={{
                                    fontSize: 13,
                                    fontWeight: 600,
                                    color: 'var(--color-text-primary)',
                                    marginBottom: 4
                                }}>
                                    {p.symbol || p.name}
                                </div>
                                <div style={{
                                    fontSize: 12,
                                    color: 'var(--color-green)',
                                    fontWeight: 600
                                }}>
                                    {getTrendArrow(p.pnl)} {p.pnlPercent.toFixed(2)}%
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Worst Performers */}
                <div>
                    <div style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: 'var(--color-text-secondary)',
                        marginBottom: 12,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6
                    }}>
                        <span>📉</span>
                        <span>{t('dash_worst')}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {worstPerformers.map((p, idx) => (
                            <div key={idx} style={{
                                padding: 12,
                                background: 'rgba(239, 68, 68, 0.1)',
                                border: '1px solid rgba(239, 68, 68, 0.2)',
                                borderRadius: 'var(--radius-sm)'
                            }}>
                                <div style={{
                                    fontSize: 13,
                                    fontWeight: 600,
                                    color: 'var(--color-text-primary)',
                                    marginBottom: 4
                                }}>
                                    {p.symbol || p.name}
                                </div>
                                <div style={{
                                    fontSize: 12,
                                    color: 'var(--color-red)',
                                    fontWeight: 600
                                }}>
                                    {getTrendArrow(p.pnl)} {Math.abs(p.pnlPercent).toFixed(2)}%
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}
