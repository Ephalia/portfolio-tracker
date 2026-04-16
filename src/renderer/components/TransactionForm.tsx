import { useState } from 'react'
import toast from 'react-hot-toast'
import { useCurrency } from '../hooks/useCurrency'
import { useTranslation } from '../hooks/useTranslation'
import type { TransactionType, Asset } from '../../shared/types'
import { transactionSchema, validateData } from '../utils/validation'

interface TransactionFormProps {
    assets: Asset[]
    onSubmit: (data: {
        asset_id: string
        type: TransactionType
        amount: number
        price: number
        currency: string
        timestamp: string
        note: string | null
        deductFromWallet: boolean
    }) => void
    onCancel: () => void
}

export default function TransactionForm({ assets, onSubmit, onCancel }: TransactionFormProps) {
    const { t } = useTranslation()
    const { format: formatCurrency } = useCurrency()

    const txTypeLabels: Record<TransactionType, { label: string; emoji: string; color: string }> = {
        BUY: { label: t('tx_buy'), emoji: '🟢', color: 'var(--color-green)' },
        SELL: { label: t('tx_sell'), emoji: '🔴', color: 'var(--color-red)' },
        DEPOSIT: { label: t('tx_deposit'), emoji: '📥', color: 'var(--color-blue)' },
        WITHDRAW: { label: t('tx_withdraw'), emoji: '📤', color: 'var(--color-yellow)' },
        DIVIDEND: { label: t('tx_dividend'), emoji: '💎', color: '#a78bfa' },
        FEE: { label: t('tx_fee'), emoji: '💸', color: 'var(--color-text-muted)' }
    }

    const [assetId, setAssetId] = useState('')
    const [txType, setTxType] = useState<TransactionType>('BUY')
    const [amount, setAmount] = useState('')
    const [price, setPrice] = useState('')
    const [currency, setCurrency] = useState('USD')
    const [note, setNote] = useState('')
    const [timestamp, setTimestamp] = useState(new Date().toISOString().slice(0, 16))
    const [deductFromWallet, setDeductFromWallet] = useState(false)

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        const formData = {
            asset_id: assetId,
            type: txType,
            amount: parseFloat(amount),
            price: parseFloat(price),
            currency,
            timestamp,
            note: note.trim() || null
        }

        // Validate form data
        const validation = validateData(transactionSchema, formData)

        if (!validation.success) {
            const firstError = Object.values(validation.errors)[0]?.[0]
            toast.error(firstError || 'Form doğrulama hatası')
            return
        }

        onSubmit({
            ...formData,
            deductFromWallet
        })
    }

    return (
        <div className="glass-card animate-fade-in" style={{ padding: 24, marginBottom: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>{t('tx_new')}</h3>
            <form onSubmit={handleSubmit}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
                    <div>
                        <label htmlFor="tx-asset-id" style={labelStyle}>{t('table_name')} *</label>
                        <select id="tx-asset-id" className="input select" value={assetId} onChange={(e) => setAssetId(e.target.value)} required>
                            <option value="">{t('tx_select')}</option>
                            {assets.map(a => (
                                <option key={a.id} value={a.id}>{a.name} {a.symbol ? `(${a.symbol})` : ''}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="tx-type" style={labelStyle}>{t('tx_type')}</label>
                        <select id="tx-type" className="input select" value={txType} onChange={(e) => setTxType(e.target.value as TransactionType)}>
                            {Object.entries(txTypeLabels).map(([k, v]) => (
                                <option key={k} value={k}>{v.emoji} {v.label}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="tx-amount" style={labelStyle}>{t('tx_amount')} *</label>
                        <input
                            id="tx-amount"
                            className="input"
                            type="number"
                            step="0.0001"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="0.0000"
                            required
                        />
                    </div>
                    <div>
                        <label htmlFor="tx-price" style={labelStyle}>{t('tx_price')} *</label>
                        <input
                            id="tx-price"
                            className="input"
                            type="number"
                            step="0.01"
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            placeholder="0.00"
                            required
                        />
                    </div>
                    <div>
                        <label htmlFor="tx-currency" style={labelStyle}>{t('tx_currency')}</label>
                        <select id="tx-currency" className="input select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                            <option value="USD">USD</option>
                            <option value="EUR">EUR</option>
                            <option value="TRY">TRY</option>
                            <option value="GBP">GBP</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="tx-date" style={labelStyle}>{t('tx_date')}</label>
                        <input id="tx-date" className="input" type="datetime-local" value={timestamp} onChange={(e) => setTimestamp(e.target.value)} />
                    </div>
                    {txType === 'BUY' && (
                        <div role="checkbox" aria-checked={deductFromWallet} tabIndex={0} style={{
                            gridColumn: '1 / -1',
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
                                    {t('tx_deduct_wallet_desc')}
                                </div>
                            </div>
                        </div>
                    )}
                    <div style={{ gridColumn: '1 / -1' }}>
                        <label htmlFor="tx-note" style={labelStyle}>{t('tx_note')}</label>
                        <input id="tx-note" className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('tx_note_placeholder')} />
                    </div>
                </div>
                {amount && price && (
                    <div style={{
                        marginTop: 16,
                        padding: '12px 16px',
                        background: 'rgba(99, 102, 241, 0.08)',
                        border: '1px solid rgba(99, 102, 241, 0.2)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: 14
                    }}>
                        <span style={{ color: 'var(--color-text-muted)' }}>{t('tx_total')}: </span>
                        <span style={{ fontWeight: 700, color: 'var(--color-accent-hover)' }}>
                            {formatCurrency(parseFloat(amount) * parseFloat(price), currency)}
                        </span>
                    </div>
                )}
                <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
                    <button type="submit" className="btn btn-primary">✅ {t('tx_save')}</button>
                    <button type="button" className="btn btn-secondary" onClick={onCancel}>{t('cancel')}</button>
                </div>
            </form>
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
