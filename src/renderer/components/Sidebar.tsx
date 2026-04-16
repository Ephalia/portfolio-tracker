import { useAppStore } from '../stores/useAppStore'
import { useTranslation } from '../hooks/useTranslation'
import Logo from './Logo'

type Page = 'dashboard' | 'assets' | 'transactions' | 'cashflow' | 'markets' | 'settings'

export default function Sidebar() {
    const { currentPage, setCurrentPage, sidebarCollapsed, toggleSidebar, privacyMode, togglePrivacyMode } = useAppStore()
    const { t } = useTranslation()

    const navItems: { id: Page; label: string; icon: string }[] = [
        { id: 'dashboard', label: t('menu_dashboard'), icon: '📊' },
        { id: 'assets', label: t('menu_assets'), icon: '💰' },
        { id: 'transactions', label: t('menu_transactions'), icon: '📋' },
        { id: 'cashflow', label: t('menu_cashflow'), icon: '💸' },
        { id: 'markets', label: t('menu_markets'), icon: '📡' },
        { id: 'settings', label: t('menu_settings'), icon: '⚙️' }
    ]

    return (
        <div style={{
            width: sidebarCollapsed ? 64 : 220,
            height: '100%',
            background: 'var(--color-bg-secondary)',
            borderRight: '1px solid var(--color-border)',
            display: 'flex',
            flexDirection: 'column',
            transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            overflow: 'hidden',
            flexShrink: 0
        }}>
            {/* Logo */}
            <div style={{
                padding: sidebarCollapsed ? '20px 12px' : '20px 16px',
                display: 'flex',
                justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                alignItems: 'center',
                borderBottom: '1px solid var(--color-border)'
            }}>
                <Logo
                    size={sidebarCollapsed ? 36 : 40}
                    variant={sidebarCollapsed ? 'icon' : 'full'}
                />
            </div>

            {/* Collapse Toggle */}
            <button onClick={toggleSidebar} style={{
                margin: '12px auto',
                width: 40,
                height: 40,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'transparent',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--color-text-secondary)',
                cursor: 'pointer',
                fontSize: 16,
                transition: 'all 0.2s'
            }}>
                {sidebarCollapsed ? '→' : '←'}
            </button>

            {/* Navigation */}
            <nav style={{ flex: 1, padding: '8px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                {navItems.map((item) => {
                    const isActive = currentPage === item.id
                    return (
                        <button
                            key={item.id}
                            onClick={() => setCurrentPage(item.id)}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 12,
                                padding: sidebarCollapsed ? '12px 0' : '12px 16px',
                                justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                                background: isActive
                                    ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(99, 102, 241, 0.05))'
                                    : 'transparent',
                                border: isActive ? '1px solid rgba(99, 102, 241, 0.25)' : '1px solid transparent',
                                borderRadius: 'var(--radius-md)',
                                color: isActive ? 'var(--color-accent-hover)' : 'var(--color-text-secondary)',
                                cursor: 'pointer',
                                fontSize: 14,
                                fontWeight: isActive ? 600 : 400,
                                fontFamily: 'var(--font-sans)',
                                transition: 'all 0.2s',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden'
                            }}
                        >
                            <span style={{ fontSize: 18, flexShrink: 0 }}>{item.icon}</span>
                            {!sidebarCollapsed && <span>{item.label}</span>}
                        </button>
                    )
                })}
            </nav>

            {/* Bottom Actions */}
            <div style={{ padding: '12px 8px', borderTop: '1px solid var(--color-border)' }}>
                <button
                    onClick={togglePrivacyMode}
                    title="Gizlilik Modu"
                    style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: sidebarCollapsed ? '10px 0' : '10px 16px',
                        justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                        background: privacyMode
                            ? 'var(--color-yellow-soft)'
                            : 'transparent',
                        border: privacyMode
                            ? '1px solid rgba(245, 158, 11, 0.3)'
                            : '1px solid transparent',
                        borderRadius: 'var(--radius-md)',
                        color: privacyMode ? 'var(--color-yellow)' : 'var(--color-text-muted)',
                        cursor: 'pointer',
                        fontSize: 14,
                        fontFamily: 'var(--font-sans)',
                        transition: 'all 0.2s'
                    }}
                >
                    <span style={{ fontSize: 18, flexShrink: 0 }}>{privacyMode ? '🔒' : '👁️'}</span>
                    {!sidebarCollapsed && <span>{privacyMode ? t('settings_privacy_on') : t('settings_privacy')}</span>}
                </button>
            </div>
        </div>
    )
}
