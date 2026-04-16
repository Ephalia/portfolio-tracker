import { useState, useEffect } from 'react'
import { useAssetStore } from '../stores/useAssetStore'
import { useMarketStore } from '../stores/useMarketStore'
import { useCurrency } from '../hooks/useCurrency'
import { useTranslation } from '../hooks/useTranslation'
import type { AssetType, AssetProvider } from '../../shared/types'
import ConfirmDialog from '../components/ConfirmDialog'
import toast from 'react-hot-toast'

// providerLabels moved to component

export default function AssetsPage() {
    const { assets, holdings, loadAssets, addAsset, removeAsset, updateAsset } = useAssetStore()
    const { fetchQuote } = useMarketStore()
    const { format: formatCurrency } = useCurrency()
    const { t } = useTranslation()

    const assetTypeLabels: Record<AssetType, string> = {
        STOCK: t('assets_type_stock'),
        CRYPTO: t('assets_type_crypto'),
        FIAT: t('assets_type_currency'),
        REAL_ESTATE: t('assets_type_property'),
        COMMODITY: t('assets_type_commodity'),
        PRECIOUS_METAL: t('assets_type_metal')
    }

    const providerLabels: Record<AssetProvider, string> = {
        YAHOO: 'Yahoo Finance',
        BINANCE: 'Binance',
        MANUAL: t('provider_manual')
    }

    const [showForm, setShowForm] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [deleteId, setDeleteId] = useState<string | null>(null)

    // Form state
    const [name, setName] = useState('')
    const [symbol, setSymbol] = useState('')
    const [type, setType] = useState<AssetType>('STOCK')
    const [provider, setProvider] = useState<AssetProvider>('MANUAL')
    const [manualPrice, setManualPrice] = useState('')
    const [currency, setCurrency] = useState('USD')

    useEffect(() => {
        loadAssets()
    }, [loadAssets])

    const resetForm = () => {
        setName('')
        setSymbol('')
        setType('STOCK')
        setProvider('MANUAL')
        setManualPrice('')
        setCurrency('USD')
        setEditingId(null)
        setShowForm(false)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!name.trim()) return

        let finalPrice = parseFloat(manualPrice) || 0
        let finalCurrency = currency

        // Yahoo Finance sağlayıcısı seçiliyse ve sembol varsa otomatik fiyat çek
        if (provider === 'YAHOO' && symbol.trim()) {
            try {
                toast.loading('Fiyat bilgisi çekiliyor...', { id: 'fetch-price' })
                const quote = await fetchQuote(symbol.trim())
                if (quote && quote.price > 0) {
                    finalPrice = quote.price
                    finalCurrency = quote.currency || currency
                    toast.success(`Fiyat başarıyla çekildi: ${finalPrice.toFixed(2)} ${finalCurrency}`, { id: 'fetch-price' })
                } else {
                    toast.error('Fiyat bilgisi alınamadı, manuel fiyat kullanılacak', { id: 'fetch-price' })
                }
            } catch (error) {
                console.error('Price fetch error:', error)
                toast.error('Fiyat çekilirken hata oluştu, manuel fiyat kullanılacak', { id: 'fetch-price' })
            }
        }

        if (editingId) {
            await updateAsset(editingId, {
                name: name.trim(),
                symbol: symbol.trim() || null,
                type,
                provider,
                manual_price: finalPrice,
                currency: finalCurrency
            })
        } else {
            await addAsset({
                name: name.trim(),
                symbol: symbol.trim() || null,
                type,
                provider,
                manual_price: finalPrice,
                currency: finalCurrency
            })
        }
        resetForm()
    }

    const handleEdit = (assetId: string) => {
        const asset = assets.find(a => a.id === assetId)
        if (!asset) return
        setName(asset.name)
        setSymbol(asset.symbol || '')
        setType(asset.type)
        setProvider(asset.provider || 'MANUAL')
        setManualPrice(asset.manual_price?.toString() || '')
        setCurrency(asset.currency || 'USD')
        setEditingId(assetId)
        setShowForm(true)
    }

    const handleDelete = async (id: string) => {
        setDeleteId(id)
    }

    const confirmDelete = async () => {
        if (deleteId) {
            await removeAsset(deleteId)
            setDeleteId(null)
        }
    }

    return (
        <div style={{ padding: 28, overflow: 'auto', height: '100%' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }} className="animate-fade-in">
                <div>
                    <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 4 }}>
                        <span className="gradient-text">{t('assets_title')}</span>
                    </h1>
                    <p style={{ color: 'var(--color-text-muted)', fontSize: 14 }}>
                        {t('assets_desc')}
                    </p>
                </div>
                <button
                    className="btn btn-primary"
                    onClick={() => { resetForm(); setShowForm(true) }}
                >
                    + {t('assets_add_btn')}
                </button>
            </div>

            {/* Add/Edit Form */}
            {showForm && (
                <div className="glass-card animate-fade-in" style={{ padding: 24, marginBottom: 24 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>
                        {editingId ? t('edit_asset_title') : t('add_asset_title')}
                    </h3>
                    <form onSubmit={handleSubmit}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
                            <div>
                                <label htmlFor="asset-name" style={labelStyle}>{t('asset_name')} *</label>
                                <input
                                    id="asset-name"
                                    className="input"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Apple Inc."
                                    required
                                />
                            </div>
                            <div>
                                <label htmlFor="asset-symbol" style={labelStyle}>{t('asset_symbol')}</label>
                                <input
                                    id="asset-symbol"
                                    className="input"
                                    value={symbol}
                                    onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                                    placeholder="AAPL"
                                />
                            </div>
                            <div>
                                <label htmlFor="asset-type" style={labelStyle}>{t('asset_type')}</label>
                                <select
                                    id="asset-type"
                                    className="input select"
                                    value={type}
                                    onChange={(e) => setType(e.target.value as AssetType)}
                                >
                                    {Object.entries(assetTypeLabels).map(([k, v]) => (
                                        <option key={k} value={k}>{v}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="asset-provider" style={labelStyle}>{t('asset_provider')}</label>
                                <select
                                    id="asset-provider"
                                    className="input select"
                                    value={provider}
                                    onChange={(e) => setProvider(e.target.value as AssetProvider)}
                                >
                                    {Object.entries(providerLabels).map(([k, v]) => (
                                        <option key={k} value={k}>{v}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="asset-currency" style={labelStyle}>Para Birimi</label>
                                <select
                                    id="asset-currency"
                                    className="input select"
                                    value={currency}
                                    onChange={(e) => setCurrency(e.target.value)}
                                >
                                    <option value="USD">USD ($)</option>
                                    <option value="EUR">EUR (€)</option>
                                    <option value="TRY">TRY (₺)</option>
                                    <option value="GBP">GBP (£)</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="asset-manual-price" style={labelStyle}>{t('table_current_price')} ({currency})</label>
                                <input
                                    id="asset-manual-price"
                                    className="input"
                                    type="number"
                                    step="0.01"
                                    value={manualPrice}
                                    onChange={(e) => setManualPrice(e.target.value)}
                                    placeholder="0.00"
                                />
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
                            <button type="submit" className="btn btn-primary">
                                {editingId ? '💾 ' + t('save_changes') : '✅ ' + t('add')}
                            </button>
                            <button type="button" className="btn btn-secondary" onClick={resetForm}>
                                {t('cancel')}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Assets Grid */}
            {holdings.length > 0 ? (
                <div className="stagger" style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                    gap: 16
                }}>
                    {holdings.map((h) => (
                        <div key={h.id} className="glass-card" style={{ padding: 20 }}>
                            {/* Card Header */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                                        <span style={{ fontSize: 16, fontWeight: 700 }}>{h.name}</span>
                                        {h.symbol && (
                                            <span style={{
                                                fontSize: 11,
                                                padding: '2px 8px',
                                                background: 'rgba(255,255,255,0.05)',
                                                borderRadius: 4,
                                                color: 'var(--color-text-muted)'
                                            }}>{h.symbol}</span>
                                        )}
                                    </div>
                                    <span className="badge" style={{
                                        background: h.type === 'CRYPTO' ? 'var(--color-yellow-soft)' :
                                            h.type === 'STOCK' ? 'var(--color-blue-soft)' :
                                                h.type === 'COMMODITY' ? 'var(--color-green-soft)' :
                                                    'rgba(255,255,255,0.05)',
                                        color: h.type === 'CRYPTO' ? 'var(--color-yellow)' :
                                            h.type === 'STOCK' ? 'var(--color-blue)' :
                                                h.type === 'COMMODITY' ? 'var(--color-green)' :
                                                    'var(--color-text-secondary)'
                                    }}>{assetTypeLabels[h.type]}</span>
                                </div>
                                <div style={{ display: 'flex', gap: 4 }}>
                                    <button aria-label="Düzenle" className="btn btn-ghost" style={{ padding: 6, fontSize: 14 }} onClick={() => handleEdit(h.id)}>✏️</button>
                                    <button aria-label="Sil" className="btn btn-ghost" style={{ padding: 6, fontSize: 14 }} onClick={() => handleDelete(h.id)}>🗑️</button>
                                </div>
                            </div>

                            {/* Card Body */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                <div>
                                    <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginBottom: 2 }}>{t('table_quantity')}</div>
                                    <div className="blur-target" style={{ fontSize: 15, fontWeight: 600 }}>{h.quantity.toFixed(4)}</div>
                                </div>
                                <div>
                                    <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginBottom: 2 }}>{t('table_current_price')}</div>
                                    <div className="blur-target" style={{ fontSize: 15, fontWeight: 600 }}>
                                        {h.manual_price.toFixed(2)} {h.currency || 'USD'}
                                    </div>
                                </div>
                                <div>
                                    <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginBottom: 2 }}>{t('table_current_val')}</div>
                                    <div className="blur-target" style={{ fontSize: 15, fontWeight: 700 }}>{formatCurrency(h.currentValue)}</div>
                                </div>
                                <div>
                                    <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginBottom: 2 }}>{t('table_pnl')}</div>
                                    <div className="blur-target" style={{
                                        fontSize: 15,
                                        fontWeight: 700,
                                        color: h.pnl >= 0 ? 'var(--color-green)' : 'var(--color-red)'
                                    }}>
                                        {h.pnl >= 0 ? '+' : ''}{formatCurrency(h.pnl)}
                                        <span style={{ fontSize: 11, marginLeft: 4 }}>
                                            ({h.pnlPercent >= 0 ? '▲' : '▼'}{Math.abs(h.pnlPercent).toFixed(1)}%)
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : !showForm && (
                <div className="glass-card animate-fade-in" style={{ padding: 60, textAlign: 'center' }}>
                    <div style={{ fontSize: 48, marginBottom: 16 }}>💰</div>
                    <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>{t('dash_empty_dist')}</h3>
                    <p style={{ color: 'var(--color-text-muted)', fontSize: 14, marginBottom: 20 }}>
                        {t('assets_desc')}
                    </p>
                    <button className="btn btn-primary" onClick={() => setShowForm(true)}>
                        + {t('assets_add_btn')}
                    </button>
                </div>
            )}

            {/* Delete Confirmation Dialog */}
            {deleteId && (
                <ConfirmDialog
                    title={t('delete_confirm')}
                    message="Bu varlığı silmek tüm ilgili işlemleri de silecektir. Bu işlem geri alınamaz."
                    confirmText="Sil"
                    cancelText="İptal"
                    onConfirm={confirmDelete}
                    onCancel={() => setDeleteId(null)}
                    type="danger"
                />
            )}
        </div>
    )
}

const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: 12,
    fontWeight: 500,
    color: 'var(--color-text-muted)',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: '0.04em'
}
