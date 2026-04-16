import { useEffect, useState } from 'react'
import { useMarketStore } from '../stores/useMarketStore'
import { useCurrency } from '../hooks/useCurrency'
import { useTranslation } from '../hooks/useTranslation'
import type { MarketQuote } from '../../shared/types'

const pinnedIcons: Record<string, string> = {
    'USD_TRY': '💵',
    'EUR_TRY': '💶'
}

export default function MarketsPage() {
    const { t } = useTranslation()
    const { syntheticAssets, quotes, watchlist, isLoading, lastUpdated, fetchSyntheticAssets, fetchWatchlistQuotes, addToWatchlist, removeFromWatchlist } = useMarketStore()
    const { format: formatCurrency } = useCurrency()
    const [searchSymbol, setSearchSymbol] = useState('')
    const [searchResult, setSearchResult] = useState<MarketQuote | null>(null)
    const [searchLoading, setSearchLoading] = useState(false)
    const [searchError, setSearchError] = useState('')

    useEffect(() => {
        fetchSyntheticAssets()
    }, [fetchSyntheticAssets])

    useEffect(() => {
        if (watchlist.length > 0) {
            fetchWatchlistQuotes()
        }
    }, [watchlist, fetchWatchlistQuotes])

    const handleSearch = async () => {
        if (!searchSymbol.trim()) return
        setSearchLoading(true)
        setSearchError('')
        setSearchResult(null)
        try {
            const quote = await window.api.market.fetchQuote(searchSymbol.trim().toUpperCase())
            if (quote.stale) {
                setSearchError('Veri bulunamadı veya sağlayıcılar yanıt vermedi.')
            } else {
                setSearchResult(quote)
            }
        } catch {
            setSearchError('Arama başarısız oldu.')
        }
        setSearchLoading(false)
    }

    const formatTime = (iso: string) =>
        new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })

    return (
        <div style={{ padding: 28, overflow: 'auto', height: '100%' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }} className="animate-fade-in">
                <div>
                    <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 4 }}>
                        <span className="gradient-text">{t('menu_markets')}</span>
                    </h1>
                    <p style={{ color: 'var(--color-text-muted)', fontSize: 14 }}>
                        {t('markets_desc')}
                    </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {lastUpdated && (
                        <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                            {t('markets_last_update')}: {formatTime(lastUpdated)}
                        </span>
                    )}
                    <button
                        className="btn btn-secondary"
                        onClick={() => { fetchSyntheticAssets(); fetchWatchlistQuotes() }}
                        disabled={isLoading}
                    >
                        {isLoading ? '⏳' : '🔄'} {t('markets_refresh')}
                    </button>
                </div>
            </div>

            {/* Pinned Tickers */}
            <div className="stagger" style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 16,
                marginBottom: 28
            }}>
                {syntheticAssets.map((asset) => (
                    <div key={asset.symbol} className="glass-card" style={{ padding: 20 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                            <div style={{
                                width: 40,
                                height: 40,
                                borderRadius: 'var(--radius-md)',
                                background: asset.symbol.includes('USD') ? 'var(--color-green-soft)' :
                                    'var(--color-blue-soft)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 20
                            }}>
                                {pinnedIcons[asset.symbol] || '📊'}
                            </div>
                            <div>
                                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)' }}>
                                    {t(asset.name)}
                                </div>
                                <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                                    {asset.symbol}
                                </div>
                            </div>
                        </div>
                        <div className="blur-target" style={{
                            fontSize: 24,
                            fontWeight: 800,
                            letterSpacing: '-0.02em',
                            color: 'var(--color-text-primary)'
                        }}>
                            {formatCurrency(asset.price, asset.currency)}
                        </div>
                    </div>
                ))}

                {/* Loading state */}
                {syntheticAssets.length === 0 && isLoading && (
                    <div className="glass-card" style={{ padding: 40, textAlign: 'center', gridColumn: '1 / -1' }}>
                        <div style={{ fontSize: 24, marginBottom: 8 }}>⏳</div>
                        <p style={{ color: 'var(--color-text-muted)', fontSize: 14 }}>{t('markets_loading')}</p>
                    </div>
                )}

                {/* Error/empty state */}
                {syntheticAssets.length === 0 && !isLoading && (
                    <div className="glass-card" style={{ padding: 40, textAlign: 'center', gridColumn: '1 / -1' }}>
                        <div style={{ fontSize: 24, marginBottom: 8 }}>⚠️</div>
                        <p style={{ color: 'var(--color-text-muted)', fontSize: 14 }}>
                            {t('markets_error')}
                        </p>
                    </div>
                )}
            </div>

            {/* Search & Add to Watchlist */}
            <div className="glass-card animate-fade-in" style={{ padding: 24, marginBottom: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>🔍 {t('markets_search')}</h3>
                <div style={{ display: 'flex', gap: 12 }}>
                    <input
                        className="input"
                        placeholder={t('markets_search_ph')}
                        value={searchSymbol}
                        onChange={(e) => setSearchSymbol(e.target.value.toUpperCase())}
                        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                        style={{ flex: 1 }}
                    />
                    <button className="btn btn-primary" onClick={handleSearch} disabled={searchLoading}>
                        {searchLoading ? '⏳ ' + t('markets_searching') : '🔎 ' + t('markets_search_btn')}
                    </button>
                </div>

                {searchError && (
                    <div style={{
                        marginTop: 12,
                        padding: '10px 16px',
                        background: 'var(--color-red-soft)',
                        border: '1px solid rgba(239, 68, 68, 0.2)',
                        borderRadius: 'var(--radius-md)',
                        color: 'var(--color-red)',
                        fontSize: 13
                    }}>
                        ⚠️ {searchError}
                    </div>
                )}

                {searchResult && (
                    <div style={{
                        marginTop: 16,
                        padding: 16,
                        background: 'rgba(99, 102, 241, 0.06)',
                        border: '1px solid rgba(99, 102, 241, 0.15)',
                        borderRadius: 'var(--radius-md)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                    }}>
                        <div>
                            <div style={{ fontSize: 15, fontWeight: 700 }}>
                                {t(searchResult.name)}
                                <span className="badge" style={{
                                    marginLeft: 8, background: 'rgba(255,255,255,0.05)', color: 'var(--color-text-muted)'
                                }}>{searchResult.symbol}</span>
                            </div>
                            <div style={{ display: 'flex', gap: 16, marginTop: 6 }}>
                                <span className="blur-target" style={{ fontSize: 20, fontWeight: 800 }}>
                                    ${searchResult.price.toFixed(2)}
                                </span>
                                <span style={{
                                    fontSize: 14,
                                    fontWeight: 600,
                                    color: searchResult.change >= 0 ? 'var(--color-green)' : 'var(--color-red)',
                                    alignSelf: 'center'
                                }}>
                                    {searchResult.change >= 0 ? '▲' : '▼'} {Math.abs(searchResult.changePercent).toFixed(2)}%
                                </span>
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 4 }}>
                                {t('markets_source')}: {searchResult.source}
                            </div>
                        </div>
                        <button
                            className="btn btn-primary"
                            onClick={() => {
                                addToWatchlist(searchResult.symbol)
                                setSearchResult(null)
                                setSearchSymbol('')
                            }}
                        >
                            + {t('markets_add_watchlist')}
                        </button>
                    </div>
                )}
            </div>

            {/* Watchlist */}
            {quotes.length > 0 && (
                <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20 }}>👁️ {t('markets_watchlist')}</h3>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr>
                                    {[t('markets_table_symbol'), t('markets_table_name'), t('markets_table_price'), t('markets_table_change'), t('markets_table_change_pct'), t('markets_source'), ''].map(h => (
                                        <th key={h} style={{
                                            textAlign: 'left',
                                            padding: '10px 12px',
                                            fontSize: 12,
                                            fontWeight: 600,
                                            color: 'var(--color-text-muted)',
                                            borderBottom: '1px solid var(--color-border)',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.04em'
                                        }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {quotes.map(q => (
                                    <tr key={q.symbol} style={{ borderBottom: '1px solid var(--color-border)' }}
                                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>
                                        <td style={{ padding: 12, fontWeight: 700, fontSize: 14 }}>{q.symbol}</td>
                                        <td style={{ padding: 12, fontSize: 13, color: 'var(--color-text-secondary)' }}>{t(q.name)}</td>
                                        <td className="blur-target" style={{ padding: 12, fontSize: 14, fontWeight: 600 }}>
                                            {q.stale ? (
                                                <span style={{ color: 'var(--color-yellow)' }}>⚠️ {t('markets_stale')}</span>
                                            ) : (
                                                `$${q.price.toFixed(2)}`
                                            )}
                                        </td>
                                        <td style={{
                                            padding: 12,
                                            fontSize: 14,
                                            fontWeight: 600,
                                            color: q.change >= 0 ? 'var(--color-green)' : 'var(--color-red)'
                                        }}>
                                            {q.change >= 0 ? '+' : ''}{q.change.toFixed(2)}
                                        </td>
                                        <td style={{
                                            padding: 12,
                                            fontSize: 14,
                                            fontWeight: 600,
                                            color: q.changePercent >= 0 ? 'var(--color-green)' : 'var(--color-red)'
                                        }}>
                                            {q.changePercent >= 0 ? '▲' : '▼'} {Math.abs(q.changePercent).toFixed(2)}%
                                        </td>
                                        <td style={{ padding: 12, fontSize: 12, color: 'var(--color-text-muted)' }}>
                                            <span className="badge" style={{
                                                background: q.source === 'YAHOO' ? 'var(--color-blue-soft)' : 'var(--color-yellow-soft)',
                                                color: q.source === 'YAHOO' ? 'var(--color-blue)' : 'var(--color-yellow)'
                                            }}>{q.source}</span>
                                        </td>
                                        <td style={{ padding: 12 }}>
                                            <button className="btn btn-ghost" style={{ padding: 4, fontSize: 13 }}
                                                onClick={() => removeFromWatchlist(q.symbol)}>
                                                ✕
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Empty watchlist */}
            {watchlist.length === 0 && (
                <div className="glass-card animate-fade-in" style={{ padding: 40, textAlign: 'center' }}>
                    <div style={{ fontSize: 40, marginBottom: 12 }}>📡</div>
                    <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>{t('markets_empty_watchlist')}</h3>
                    <p style={{ color: 'var(--color-text-muted)', fontSize: 14 }}>
                        {t('markets_empty_watchlist_desc')}
                    </p>
                </div>
            )}
        </div>
    )
}
