import { useAppStore } from '../stores/useAppStore'
import { useTranslation } from '../hooks/useTranslation'
import { useState } from 'react'
import Toast from '../components/Toast'
import ConfirmDialog from '../components/ConfirmDialog'

type ToastType = 'success' | 'error' | 'warning' | 'info'

export default function SettingsPage() {
    const { t } = useTranslation()
    const {
        theme, setTheme, language, setLanguage, baseCurrency, setBaseCurrency,
        privacyMode, togglePrivacyMode
    } = useAppStore()

    const [isExporting, setIsExporting] = useState(false)
    const [isImporting, setIsImporting] = useState(false)
    const [isResetting, setIsResetting] = useState(false)
    const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)
    const [confirmDialog, setConfirmDialog] = useState<{
        title: string
        message: string
        onConfirm: () => void
        type: 'danger' | 'warning' | 'info'
    } | null>(null)

    const handleExport = async () => {
        try {
            setIsExporting(true)
            const data = await window.api.db.exportDatabase()

            // Create JSON file and download
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `portfolyo-backup-${new Date().toISOString().split('T')[0]}.json`
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
            URL.revokeObjectURL(url)

            setToast({ message: t('settings_export_success'), type: 'success' })
        } catch (error) {
            console.error('Export failed:', error)
            setToast({ message: t('settings_export_error'), type: 'error' })
        } finally {
            setIsExporting(false)
        }
    }

    const handleImport = async () => {
        try {
            // Create file input
            const input = document.createElement('input')
            input.type = 'file'
            input.accept = '.json'

            input.onchange = async (e) => {
                const file = (e.target as HTMLInputElement).files?.[0]
                if (!file) return

                try {
                    setIsImporting(true)
                    const text = await file.text()
                    const data = JSON.parse(text)

                    // Show confirm dialog
                    setConfirmDialog({
                        title: t('settings_import'),
                        message: t('settings_import_confirm'),
                        type: 'warning',
                        onConfirm: async () => {
                            try {
                                await window.api.db.importDatabase(data)
                                setToast({ message: t('settings_import_success'), type: 'success' })
                                setTimeout(() => window.location.reload(), 2000)
                            } catch (error) {
                                console.error('Import failed:', error)
                                setToast({ message: t('settings_import_error'), type: 'error' })
                            } finally {
                                setIsImporting(false)
                                setConfirmDialog(null)
                            }
                        }
                    })
                } catch (error) {
                    console.error('Import failed:', error)
                    setToast({ message: t('settings_import_error'), type: 'error' })
                    setIsImporting(false)
                }
            }

            input.click()
        } catch (error) {
            console.error('Import failed:', error)
            setToast({ message: t('settings_import_error'), type: 'error' })
        }
    }

    const handleReset = async () => {
        setConfirmDialog({
            title: t('settings_reset'),
            message: t('settings_reset_warning'),
            type: 'danger',
            onConfirm: async () => {
                try {
                    setIsResetting(true)
                    await window.api.db.resetDatabase()
                    setToast({ message: t('settings_reset_success'), type: 'success' })
                    setTimeout(() => window.location.reload(), 2000)
                } catch (error) {
                    console.error('Reset failed:', error)
                    setToast({ message: t('settings_reset_error'), type: 'error' })
                } finally {
                    setIsResetting(false)
                    setConfirmDialog(null)
                }
            }
        })
    }



    return (
        <div style={{ padding: 28, overflow: 'auto', height: '100%' }}>
            {/* Header */}
            <div style={{ marginBottom: 32 }} className="animate-fade-in">
                <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 4 }}>
                    <span className="gradient-text">{t('settings_title')}</span>
                </h1>
                <p style={{ color: 'var(--color-text-muted)', fontSize: 14 }}>
                    {t('settings_desc')}
                </p>
            </div>

            <div style={{ maxWidth: 600, display: 'flex', flexDirection: 'column', gap: 20 }}>
                {/* Theme */}
                <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>{t('settings_theme')}</h3>
                            <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>{t('settings_theme_desc')}</p>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button
                                className={`btn ${theme === 'dark' ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => setTheme('dark')}
                                style={{ padding: '8px 16px', fontSize: 13 }}
                            >
                                {t('settings_dark')}
                            </button>
                            <button
                                className={`btn ${theme === 'light' ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => setTheme('light')}
                                style={{ padding: '8px 16px', fontSize: 13 }}
                            >
                                {t('settings_light')}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Language */}
                <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>{t('settings_lang')}</h3>
                            <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>{t('settings_lang_desc')}</p>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button
                                className={`btn ${language === 'tr' ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => setLanguage('tr')}
                                style={{ padding: '8px 16px', fontSize: 13 }}
                            >
                                🇹🇷 Türkçe
                            </button>
                            <button
                                className={`btn ${language === 'en' ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => setLanguage('en')}
                                style={{ padding: '8px 16px', fontSize: 13 }}
                            >
                                🇺🇸 English
                            </button>
                        </div>
                    </div>
                </div>

                {/* Base Currency */}
                <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>{t('settings_base_curr')}</h3>
                            <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>{t('settings_base_curr_desc')}</p>
                        </div>
                        <select
                            className="input select"
                            style={{ width: 140 }}
                            value={baseCurrency}
                            onChange={(e) => setBaseCurrency(e.target.value)}
                        >
                            <option value="USD">🇺🇸 USD</option>
                            <option value="EUR">🇪🇺 EUR</option>
                            <option value="TRY">🇹🇷 TRY</option>
                            <option value="GBP">🇬🇧 GBP</option>
                            <option value="JPY">🇯🇵 JPY</option>
                            <option value="CHF">🇨🇭 CHF</option>
                        </select>
                    </div>
                </div>

                {/* Privacy */}
                <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>{t('settings_privacy')}</h3>
                            <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>{t('settings_privacy_desc')}</p>
                        </div>
                        <button
                            className={`btn ${privacyMode ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={togglePrivacyMode}
                            style={{ padding: '8px 16px', fontSize: 13 }}
                        >
                            {privacyMode ? t('settings_privacy_on') : t('settings_privacy_off')}
                        </button>
                    </div>
                </div>

                {/* Data Management */}
                <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>
                        {t('settings_data_management') || 'Data Management'}
                    </h3>
                    <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 16 }}>
                        {t('settings_data_management_desc') || 'Export, import, or reset your database'}
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {/* Export */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 2 }}>
                                    {t('settings_export') || 'Export Database'}
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                                    {t('settings_export_desc') || 'Download all data as JSON file'}
                                </div>
                            </div>
                            <button
                                className="btn btn-secondary"
                                onClick={handleExport}
                                disabled={isExporting}
                                style={{ padding: '8px 16px', fontSize: 13 }}
                            >
                                {isExporting ? '⏳ Exporting...' : '📥 Export'}
                            </button>
                        </div>

                        {/* Import */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 2 }}>
                                    {t('settings_import') || 'Import Database'}
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                                    {t('settings_import_desc') || 'Restore data from JSON file'}
                                </div>
                            </div>
                            <button
                                className="btn btn-secondary"
                                onClick={handleImport}
                                disabled={isImporting}
                                style={{ padding: '8px 16px', fontSize: 13 }}
                            >
                                {isImporting ? '⏳ Importing...' : '📤 Import'}
                            </button>
                        </div>

                        {/* Reset */}
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: 12,
                            background: 'rgba(255, 59, 48, 0.1)',
                            borderRadius: 8,
                            border: '1px solid rgba(255, 59, 48, 0.2)'
                        }}>
                            <div>
                                <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 2, color: '#ff3b30' }}>
                                    {t('settings_reset')}
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                                    {t('settings_reset_desc')}
                                </div>
                            </div>
                            <button
                                className="btn"
                                onClick={handleReset}
                                disabled={isResetting}
                                style={{
                                    padding: '8px 16px',
                                    fontSize: 13,
                                    background: 'rgba(255, 59, 48, 0.2)',
                                    color: '#ff3b30',
                                    border: '1px solid #ff3b30'
                                }}
                            >
                                {isResetting ? '⏳ Resetting...' : '🗑️ Reset'}
                            </button>
                        </div>
                    </div>
                </div>

                {/* About */}
                <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>{t('settings_about')}</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                            <span style={{ color: 'var(--color-text-muted)' }}>{t('settings_app')}</span>
                            <span style={{ fontWeight: 500 }}>Personal Finance OS</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                            <span style={{ color: 'var(--color-text-muted)' }}>{t('settings_version')}</span>
                            <span style={{ fontWeight: 500 }}>1.2.0</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                            <span style={{ color: 'var(--color-text-muted)' }}>{t('settings_license')}</span>
                            <span style={{ fontWeight: 500 }}>MIT</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                            <span style={{ color: 'var(--color-text-muted)' }}>{t('settings_data_storage')}</span>
                            <span style={{ fontWeight: 500 }}>{t('settings_local_100')}</span>
                        </div>
                    </div>
                </div>

                {/* Keyboard Shortcuts */}
                <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>{t('settings_shortcuts')}</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {[
                            ['Ctrl + P', t('settings_toggle_privacy')],
                            ['Ctrl + D', t('menu_dashboard')],
                            ['Ctrl + A', t('menu_assets')],
                            ['Ctrl + T', t('menu_transactions')],
                            ['Ctrl + M', t('menu_markets')],
                            ['Ctrl + W', t('menu_cashflow')]
                        ].map(([key, desc]) => (
                            <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                                <span style={{ color: 'var(--color-text-muted)' }}>{desc}</span>
                                <kbd style={{
                                    padding: '2px 8px',
                                    background: 'rgba(255,255,255,0.05)',
                                    border: '1px solid var(--color-border)',
                                    borderRadius: 4,
                                    fontSize: 12,
                                    fontFamily: 'var(--font-sans)',
                                    color: 'var(--color-text-secondary)'
                                }}>{key}</kbd>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Toast Notification */}
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}

            {/* Confirm Dialog */}
            {confirmDialog && (
                <ConfirmDialog
                    title={confirmDialog.title}
                    message={confirmDialog.message}
                    confirmText={t('settings_reset')}
                    cancelText={t('cancel')}
                    type={confirmDialog.type}
                    onConfirm={confirmDialog.onConfirm}
                    onCancel={() => setConfirmDialog(null)}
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
