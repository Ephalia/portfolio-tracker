import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { useCashStore } from '../stores/useCashStore'
import { useAssetStore } from '../stores/useAssetStore'
import { useCurrency } from '../hooks/useCurrency'
import { useTranslation } from '../hooks/useTranslation'
import type { CashTransactionType } from '../../shared/types'
import ConfirmDialog from '../components/ConfirmDialog'
import { cashTransactionSchema, validateData } from '../utils/validation'

const categoryOptions = {
    INCOME: ['Maaş', 'Freelance', 'Yatırım Geliri', 'Temettü', 'Kira Geliri', 'Hediye', 'Diğer'],
    EXPENSE: ['Kira', 'Fatura', 'Market', 'Ulaşım', 'Yatırım', 'Eğlence', 'Sağlık', 'Eğitim', 'Diğer']
}

export default function CashFlowPage() {
    const { t } = useTranslation()
    const { cashTransactions, loadCashTransactions, addCashTransaction, removeCashTransaction, getCashFlowSummary } = useCashStore()
    const { assets, loadAssets, addTransaction } = useAssetStore()
    const { format: formatCurrency } = useCurrency()
    const summary = getCashFlowSummary()

    const [showForm, setShowForm] = useState(false)
    const [txType, setTxType] = useState<CashTransactionType>('INCOME')
    const [category, setCategory] = useState('Maaş')
    const [amount, setAmount] = useState('')
    const [currency, setCurrency] = useState('TRY')
    const [date, setDate] = useState(new Date().toISOString().slice(0, 16))
    const [description, setDescription] = useState('')
    const [deleteId, setDeleteId] = useState<string | null>(null)

    // Buy-from-wallet state
    const [showBuyForm, setShowBuyForm] = useState(false)
    const [buyAssetId, setBuyAssetId] = useState('')
    const [buyAmount, setBuyAmount] = useState('')
    const [buyPrice, setBuyPrice] = useState('')
    const [deductFromWallet, setDeductFromWallet] = useState(true)

    useEffect(() => {
        loadCashTransactions()
        loadAssets()
    }, [loadCashTransactions, loadAssets])

    const resetForm = () => {
        setTxType('INCOME')
        setCategory('Maaş')
        setAmount('')
        setCurrency('TRY')
        setDate(new Date().toISOString().slice(0, 16))
        setDescription('')
        setShowForm(false)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const formData = {
            type: txType,
            category,
            amount: parseFloat(amount),
            currency,
            date,
            description: description.trim() || null,
            related_asset_transaction_id: null
        }

        // Validate form data
        const validation = validateData(cashTransactionSchema, formData)

        if (!validation.success) {
            const firstError = Object.values(validation.errors)[0]?.[0]
            toast.error(firstError || 'Form doğrulama hatası')
            return
        }

        try {
            await addCashTransaction(formData)
            resetForm()
        } catch (error) {
            // Error already handled in store
        }
    }

    const handleBuyAsset = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!buyAssetId || !buyAmount || !buyPrice) {
            toast.error('Lütfen tüm alanları doldurun')
            return
        }

        const parsedAmount = parseFloat(buyAmount)
        const parsedPrice = parseFloat(buyPrice)

        if (isNaN(parsedAmount) || isNaN(parsedPrice) || parsedAmount <= 0 || parsedPrice < 0) {
            toast.error('Geçersiz miktar veya fiyat')
            return
        }

        const totalCost = parsedAmount * parsedPrice

        try {
            // Create asset transaction
            await addTransaction({
                asset_id: buyAssetId,
                type: 'BUY',
                amount: parsedAmount,
                price: parsedPrice,
                currency: 'USD',
                timestamp: new Date().toISOString(),
                note: deductFromWallet ? 'Cüzdandan düşüldü' : null
            })

            // If deduct from wallet is checked, also create expense entry
            if (deductFromWallet) {
                await addCashTransaction({
                    type: 'EXPENSE',
                    category: 'Yatırım',
                    amount: totalCost,
                    currency: 'TRY',
                    date: new Date().toISOString(),
                    description: `${assets.find(a => a.id === buyAssetId)?.name || 'Varlık'} alımı`,
                    related_asset_transaction_id: null
                })
            }

            setBuyAssetId('')
            setBuyAmount('')
            setBuyPrice('')
            setDeductFromWallet(true)
            setShowBuyForm(false)
        } catch (error) {
            // Errors already handled in stores
        }
    }

    const handleDelete = async (id: string) => {
        setDeleteId(id)
    }

    const confirmDelete = async () => {
        if (deleteId) {
            await removeCashTransaction(deleteId)
            setDeleteId(null)
        }
    }

    return (
        <div style={{ padding: 28, overflow: 'auto', height: '100%' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }} className="animate-fade-in">
                <div>
                    <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 4 }}>
                        <span className="gradient-text">{t('menu_cashflow')}</span>
                    </h1>
                    <p style={{ color: 'var(--color-text-muted)', fontSize: 14 }}>
                        {t('cashflow_desc')}
                    </p>
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                    <button className="btn btn-secondary" onClick={() => { setShowBuyForm(true); setShowForm(false) }}>
                        🛒 {t('cashflow_buy_from_wallet')}
                    </button>
                    <button className="btn btn-primary" onClick={() => { setShowForm(true); setShowBuyForm(false) }}>
                        + {t('tx_add_btn')}
                    </button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="stagger" style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 16,
                marginBottom: 28
            }}>
                {/* Total Income */}
                <div className="glass-card" style={{ padding: 24 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                        <div style={{
                            width: 40, height: 40, borderRadius: 'var(--radius-md)',
                            background: 'var(--color-green-soft)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20
                        }}>📥</div>
                        <span style={{ color: 'var(--color-text-secondary)', fontSize: 13, fontWeight: 500 }}>{t('cashflow_total_income')}</span>
                    </div>
                    <div className="stat-value blur-target" style={{ color: 'var(--color-green)' }}>
                        {formatCurrency(summary.totalIncome)}
                    </div>
                </div>

                {/* Total Expense */}
                <div className="glass-card" style={{ padding: 24 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                        <div style={{
                            width: 40, height: 40, borderRadius: 'var(--radius-md)',
                            background: 'var(--color-red-soft)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20
                        }}>📤</div>
                        <span style={{ color: 'var(--color-text-secondary)', fontSize: 13, fontWeight: 500 }}>{t('cashflow_total_expense')}</span>
                    </div>
                    <div className="stat-value blur-target" style={{ color: 'var(--color-red)' }}>
                        {formatCurrency(summary.totalExpense)}
                    </div>
                </div>

                {/* Net Cash */}
                <div className="glass-card" style={{ padding: 24 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                        <div style={{
                            width: 40, height: 40, borderRadius: 'var(--radius-md)',
                            background: summary.netCash >= 0 ? 'var(--color-accent-glow)' : 'var(--color-red-soft)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20
                        }}>💰</div>
                        <span style={{ color: 'var(--color-text-secondary)', fontSize: 13, fontWeight: 500 }}>{t('cashflow_net_cash')}</span>
                    </div>
                    <div className="stat-value blur-target" style={{
                        color: summary.netCash >= 0 ? 'var(--color-accent-hover)' : 'var(--color-red)'
                    }}>
                        {formatCurrency(summary.netCash)}
                    </div>
                </div>
            </div>

            {/* Add Transaction Form */}
            {showForm && (
                <div className="glass-card animate-fade-in" style={{ padding: 24, marginBottom: 24 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>{t('cashflow_new_tx')}</h3>
                    <form onSubmit={handleSubmit}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
                            <div>
                                <label style={labelStyle}>{t('cashflow_type')}</label>
                                <div style={{ display: 'flex', gap: 8 }}>
                                    <button type="button"
                                        className={`btn ${txType === 'INCOME' ? 'btn-primary' : 'btn-secondary'}`}
                                        style={{ flex: 1, padding: '8px 12px', fontSize: 13 }}
                                        onClick={() => { setTxType('INCOME'); setCategory(categoryOptions.INCOME[0]) }}>
                                        📥 {t('cashflow_income')}
                                    </button>
                                    <button type="button"
                                        className={`btn ${txType === 'EXPENSE' ? 'btn-primary' : 'btn-secondary'}`}
                                        style={{ flex: 1, padding: '8px 12px', fontSize: 13 }}
                                        onClick={() => { setTxType('EXPENSE'); setCategory(categoryOptions.EXPENSE[0]) }}>
                                        📤 {t('cashflow_expense')}
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label htmlFor="cf-category" style={labelStyle}>{t('cashflow_category')}</label>
                                <select id="cf-category" className="input select" value={category} onChange={(e) => setCategory(e.target.value)}>
                                    {categoryOptions[txType].map(c => (
                                        <option key={c} value={c}>{t(c)}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="cf-amount" style={labelStyle}>{t('cashflow_amount')}</label>
                                <input id="cf-amount" className="input" type="number" step="0.01" value={amount}
                                    onChange={(e) => setAmount(e.target.value)} placeholder="0.00" required />
                            </div>
                            <div>
                                <label htmlFor="cf-currency" style={labelStyle}>Para Birimi</label>
                                <select
                                    id="cf-currency"
                                    className="input select"
                                    value={currency}
                                    onChange={(e) => setCurrency(e.target.value)}
                                >
                                    <option value="TRY">TRY (₺)</option>
                                    <option value="USD">USD ($)</option>
                                    <option value="EUR">EUR (€)</option>
                                    <option value="GBP">GBP (£)</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="cf-date" style={labelStyle}>{t('cashflow_date')}</label>
                                <input id="cf-date" className="input" type="datetime-local" value={date}
                                    onChange={(e) => setDate(e.target.value)} />
                            </div>
                            <div style={{ gridColumn: '1 / -1' }}>
                                <label htmlFor="cf-desc" style={labelStyle}>{t('cashflow_desc_label')}</label>
                                <input id="cf-desc" className="input" value={description}
                                    onChange={(e) => setDescription(e.target.value)} placeholder={t('cashflow_desc_placeholder')} />
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
                            <button type="submit" className="btn btn-primary">✅ {t('tx_save')}</button>
                            <button type="button" className="btn btn-secondary" onClick={resetForm}>{t('cancel')}</button>
                        </div>
                    </form>
                </div>
            )}

            {/* Buy Asset from Wallet Form */}
            {showBuyForm && (
                <div className="glass-card animate-fade-in" style={{ padding: 24, marginBottom: 24 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>🛒 {t('cashflow_buy_asset_title')}</h3>
                    <form onSubmit={handleBuyAsset}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
                            <div>
                                <label htmlFor="buy-asset" style={labelStyle}>{t('cashflow_asset')}</label>
                                <select id="buy-asset" className="input select" value={buyAssetId} onChange={(e) => setBuyAssetId(e.target.value)} required>
                                    <option value="">{t('tx_select')}</option>
                                    {assets.map(a => (
                                        <option key={a.id} value={a.id}>{a.name} {a.symbol ? `(${a.symbol})` : ''}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="buy-quantity" style={labelStyle}>{t('cashflow_quantity')}</label>
                                <input id="buy-quantity" className="input" type="number" step="0.0001" value={buyAmount}
                                    onChange={(e) => setBuyAmount(e.target.value)} placeholder="0.00" required />
                            </div>
                            <div>
                                <label htmlFor="buy-price" style={labelStyle}>{t('cashflow_unit_price')}</label>
                                <input id="buy-price" className="input" type="number" step="0.01" value={buyPrice}
                                    onChange={(e) => setBuyPrice(e.target.value)} placeholder="0.00" required />
                            </div>
                        </div>

                        {/* Deduct from wallet checkbox */}
                        <div role="checkbox" aria-checked={deductFromWallet} tabIndex={0} style={{
                            marginTop: 16,
                            padding: '12px 16px',
                            background: deductFromWallet ? 'rgba(99, 102, 241, 0.08)' : 'rgba(255,255,255,0.02)',
                            border: `1px solid ${deductFromWallet ? 'rgba(99, 102, 241, 0.2)' : 'var(--color-border)'}`,
                            borderRadius: 'var(--radius-md)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            cursor: 'pointer'
                        }} onClick={() => setDeductFromWallet(!deductFromWallet)} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setDeductFromWallet(!deductFromWallet); } }}>
                            <div style={{
                                width: 20, height: 20, borderRadius: 4,
                                border: `2px solid ${deductFromWallet ? 'var(--color-accent)' : 'var(--color-border)'}`,
                                background: deductFromWallet ? 'var(--color-accent)' : 'transparent',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: 12, color: '#fff', fontWeight: 700, transition: 'all 0.2s'
                            }}>
                                {deductFromWallet && '✓'}
                            </div>
                            <div>
                                <div style={{ fontSize: 14, fontWeight: 500 }}>{t('tx_deduct_wallet')}</div>
                                <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                                    {t('cashflow_deduct_desc')}
                                </div>
                            </div>
                        </div>

                        {/* Total Preview */}
                        {buyAmount && buyPrice && (
                            <div style={{
                                marginTop: 12,
                                padding: '10px 16px',
                                background: 'rgba(239, 68, 68, 0.06)',
                                border: '1px solid rgba(239, 68, 68, 0.15)',
                                borderRadius: 'var(--radius-md)',
                                fontSize: 14
                            }}>
                                <span style={{ color: 'var(--color-text-muted)' }}>{t('cashflow_total_cost')}</span>
                                <span style={{ fontWeight: 700, color: 'var(--color-red)' }}>
                                    -{formatCurrency(parseFloat(buyAmount) * parseFloat(buyPrice))}
                                </span>
                            </div>
                        )}

                        <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
                            <button type="submit" className="btn btn-primary">🛒 {t('cashflow_buy_btn')}</button>
                            <button type="button" className="btn btn-secondary" onClick={() => setShowBuyForm(false)}>{t('cancel')}</button>
                        </div>
                    </form>
                </div>
            )}

            {/* Transaction History */}
            {cashTransactions.length > 0 ? (
                <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20 }}>{t('cashflow_history')}</h3>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr>
                                    {[t('cashflow_table_date'), t('cashflow_table_type'), t('cashflow_table_category'), t('cashflow_table_amount'), t('cashflow_table_desc'), ''].map(h => (
                                        <th key={h} style={{
                                            textAlign: 'left', padding: '10px 12px', fontSize: 12, fontWeight: 600,
                                            color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border)',
                                            textTransform: 'uppercase', letterSpacing: '0.04em'
                                        }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {cashTransactions.map(tx => (
                                    <tr key={tx.id} style={{ borderBottom: '1px solid var(--color-border)' }}
                                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>
                                        <td style={{ padding: 12, fontSize: 13, color: 'var(--color-text-secondary)' }}>
                                            {new Date(tx.date).toLocaleDateString('tr-TR', {
                                                day: '2-digit', month: '2-digit', year: 'numeric'
                                            })}
                                        </td>
                                        <td style={{ padding: 12 }}>
                                            <span className="badge" style={{
                                                background: tx.type === 'INCOME' ? 'var(--color-green-soft)' : 'var(--color-red-soft)',
                                                color: tx.type === 'INCOME' ? 'var(--color-green)' : 'var(--color-red)'
                                            }}>
                                                {tx.type === 'INCOME' ? '📥 ' + t('cashflow_income') : '📤 ' + t('cashflow_expense')}
                                            </span>
                                        </td>
                                        <td style={{ padding: 12, fontSize: 13, fontWeight: 500 }}>{t(tx.category)}</td>
                                        <td className="blur-target" style={{
                                            padding: 12, fontSize: 14, fontWeight: 700,
                                            color: tx.type === 'INCOME' ? 'var(--color-green)' : 'var(--color-red)'
                                        }}>
                                            {tx.type === 'INCOME' ? '+' : '-'}{tx.amount.toFixed(2)} {tx.currency || 'TRY'}
                                        </td>
                                        <td style={{ padding: 12, fontSize: 13, color: 'var(--color-text-muted)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {tx.description || '—'}
                                        </td>
                                        <td style={{ padding: 12 }}>
                                            <button aria-label="Sil" className="btn btn-ghost" style={{ padding: 4, fontSize: 13 }}
                                                onClick={() => handleDelete(tx.id)}>🗑️</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <div className="glass-card animate-fade-in" style={{ padding: 60, textAlign: 'center' }}>
                    <div style={{ fontSize: 48, marginBottom: 16 }}>💸</div>
                    <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>{t('cashflow_empty')}</h3>
                    <p style={{ color: 'var(--color-text-muted)', fontSize: 14, marginBottom: 20 }}>
                        {t('cashflow_empty_desc')}
                    </p>
                    <button className="btn btn-primary" onClick={() => setShowForm(true)}>
                        + {t('tx_add_btn')}
                    </button>
                </div>
            )}

            {/* Delete Confirmation Dialog */}
            {deleteId && (
                <ConfirmDialog
                    title="Nakit İşlemini Sil"
                    message="Bu nakit işlemini silmek istediğinize emin misiniz? Bu işlem geri alınamaz."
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
    display: 'block', fontSize: 12, fontWeight: 500,
    color: 'var(--color-text-muted)', marginBottom: 6,
    textTransform: 'uppercase', letterSpacing: '0.04em'
}
