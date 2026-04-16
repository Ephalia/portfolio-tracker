import { useState, useEffect } from 'react'
import { useAssetStore } from '../stores/useAssetStore'
import { useCashStore } from '../stores/useCashStore'
import { useCurrency } from '../hooks/useCurrency'
import { useTranslation } from '../hooks/useTranslation'
import type { TransactionType } from '../../shared/types'
import TransactionForm from '../components/TransactionForm'
import ConfirmDialog from '../components/ConfirmDialog'

export default function TransactionsPage() {
    const { t } = useTranslation()

    const txTypeLabels: Record<TransactionType, { label: string; emoji: string; color: string }> = {
        BUY: { label: t('tx_buy'), emoji: '🟢', color: 'var(--color-green)' },
        SELL: { label: t('tx_sell'), emoji: '🔴', color: 'var(--color-red)' },
        DEPOSIT: { label: t('tx_deposit'), emoji: '📥', color: 'var(--color-blue)' },
        WITHDRAW: { label: t('tx_withdraw'), emoji: '📤', color: 'var(--color-yellow)' },
        DIVIDEND: { label: t('tx_dividend'), emoji: '💎', color: '#a78bfa' },
        FEE: { label: t('tx_fee'), emoji: '💸', color: 'var(--color-text-muted)' }
    }

    const { assets, transactions, loadAssets, addTransaction, removeTransaction } = useAssetStore()
    const { addCashTransaction } = useCashStore()
    const { format: formatCurrency } = useCurrency()
    const [showForm, setShowForm] = useState(false)
    const [formKey, setFormKey] = useState(0)
    const [filterAssetId, setFilterAssetId] = useState<string>('all')
    const [deleteId, setDeleteId] = useState<string | null>(null)

    useEffect(() => {
        loadAssets()
    }, [loadAssets])

    const handleFormSubmit = async (data: any) => {
        const createdTx = await addTransaction({
            asset_id: data.asset_id,
            type: data.type,
            amount: data.amount,
            price: data.price,
            currency: data.currency,
            timestamp: data.timestamp,
            note: data.note
        })

        // Deduct from wallet if checked (only for BUY transactions)
        if (data.deductFromWallet && data.type === 'BUY' && createdTx) {
            const totalCost = data.amount * data.price
            const assetName = assets.find(a => a.id === data.asset_id)?.name || 'Varlık'

            await addCashTransaction({
                type: 'EXPENSE',
                category: 'Yatırım',
                amount: totalCost,
                date: data.timestamp,
                description: `${assetName} alımı (Otomatik)`,
                related_asset_transaction_id: createdTx.id
            })
        }

        setShowForm(false)
        setFormKey(prev => prev + 1)
    }

    const handleDelete = async (id: string) => {
        setDeleteId(id)
    }

    const confirmDelete = async () => {
        if (deleteId) {
            await removeTransaction(deleteId)
            setDeleteId(null)
        }
    }

    const filteredTxs = filterAssetId === 'all'
        ? transactions
        : transactions.filter(t => t.asset_id === filterAssetId)

    const getAssetName = (id: string) => assets.find(a => a.id === id)?.name || 'Bilinmeyen'
    const getAssetSymbol = (id: string) => assets.find(a => a.id === id)?.symbol || ''

    return (
        <div style={{ padding: 28, overflow: 'auto', height: '100%' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }} className="animate-fade-in">
                <div>
                    <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 4 }}>
                        <span className="gradient-text">{t('menu_transactions')}</span>
                    </h1>
                    <p style={{ color: 'var(--color-text-muted)', fontSize: 14 }}>
                        {t('tx_desc')}
                    </p>
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                    {/* Filter */}
                    <select
                        className="input select"
                        style={{ width: 200 }}
                        value={filterAssetId}
                        onChange={(e) => setFilterAssetId(e.target.value)}
                    >
                        <option value="all">{t('tx_all_assets')}</option>
                        {assets.map(a => (
                            <option key={a.id} value={a.id}>{a.name} {a.symbol ? `(${a.symbol})` : ''}</option>
                        ))}
                    </select>
                    <button className="btn btn-primary" onClick={() => setShowForm(true)}>
                        + {t('tx_add_btn')}
                    </button>
                </div>
            </div>

            {/* Add Form */}
            {showForm && (
                <TransactionForm
                    key={formKey}
                    assets={assets}
                    onSubmit={handleFormSubmit}
                    onCancel={() => setShowForm(false)}
                />
            )}

            {/* Transaction List */}
            {filteredTxs.length > 0 ? (
                <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr>
                                    {[t('tx_table_date'), t('tx_table_asset'), t('tx_table_type'), t('tx_table_amount'), t('tx_table_price'), t('tx_table_total'), t('tx_table_note'), ''].map(h => (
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
                                {filteredTxs.map(tx => {
                                    const meta = txTypeLabels[tx.type]
                                    return (
                                        <tr key={tx.id} style={{ borderBottom: '1px solid var(--color-border)' }}
                                            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                                            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>
                                            <td style={{ padding: '12px', fontSize: 13, color: 'var(--color-text-secondary)' }}>
                                                {new Date(tx.timestamp).toLocaleDateString('tr-TR', {
                                                    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
                                                })}
                                            </td>
                                            <td style={{ padding: '12px', fontSize: 14, fontWeight: 600 }}>
                                                {getAssetName(tx.asset_id)}
                                                {getAssetSymbol(tx.asset_id) && (
                                                    <span style={{ fontSize: 11, color: 'var(--color-text-muted)', marginLeft: 6 }}>
                                                        {getAssetSymbol(tx.asset_id)}
                                                    </span>
                                                )}
                                            </td>
                                            <td style={{ padding: '12px' }}>
                                                <span style={{ color: meta.color, fontWeight: 600, fontSize: 13 }}>
                                                    {meta.emoji} {meta.label}
                                                </span>
                                            </td>
                                            <td className="blur-target" style={{ padding: '12px', fontSize: 14 }}>{tx.amount.toFixed(4)}</td>
                                            <td className="blur-target" style={{ padding: '12px', fontSize: 14 }}>{formatCurrency(tx.price, tx.currency)}</td>
                                            <td className="blur-target" style={{ padding: '12px', fontSize: 14, fontWeight: 600 }}>
                                                {formatCurrency(tx.amount * tx.price, tx.currency)}
                                            </td>
                                            <td style={{ padding: '12px', fontSize: 13, color: 'var(--color-text-muted)', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {tx.note || '—'}
                                            </td>
                                            <td style={{ padding: '12px' }}>
                                                <button aria-label="Sil" className="btn btn-ghost" style={{ padding: 4, fontSize: 13 }} onClick={() => handleDelete(tx.id)}>
                                                    🗑️
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <div className="glass-card animate-fade-in" style={{ padding: 60, textAlign: 'center' }}>
                    <div style={{ fontSize: 48, marginBottom: 16 }}>📋</div>
                    <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>{t('tx_empty')}</h3>
                    <p style={{ color: 'var(--color-text-muted)', fontSize: 14, marginBottom: 20 }}>
                        {t('tx_empty_desc')}
                    </p>
                    <button className="btn btn-primary" onClick={() => setShowForm(true)}>
                        + {t('tx_add_btn')}
                    </button>
                </div>
            )}

            {/* Delete Confirmation Dialog */}
            {deleteId && (
                <ConfirmDialog
                    title={t('tx_delete_confirm')}
                    message="Bu işlem geri alınamaz. İşlemi silmek istediğinizden emin misiniz?"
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
