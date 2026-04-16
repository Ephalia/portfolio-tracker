import { useState, useEffect } from 'react'
import Logo from './Logo'

export default function Titlebar() {
    const [isMaximized, setIsMaximized] = useState(false)

    useEffect(() => {
        window.api.app.isMaximized().then(setIsMaximized)
    }, [])

    return (
        <div className="titlebar-drag" style={{
            height: 40,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 12px',
            background: 'var(--color-bg-secondary)',
            borderBottom: '1px solid var(--color-border)',
            position: 'relative',
            zIndex: 100,
            userSelect: 'none'
        }}>
            {/* App Title */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Logo size={24} variant="icon" />
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-secondary)' }}>
                    Portfolio
                </span>
            </div>

            {/* Window Controls */}
            <div className="titlebar-no-drag" style={{ display: 'flex', gap: 2 }}>
                <button onClick={() => window.api.app.minimize()} style={controlBtnStyle}>
                    <svg width="10" height="1" viewBox="0 0 10 1"><rect width="10" height="1" fill="currentColor" /></svg>
                </button>
                <button onClick={async () => {
                    await window.api.app.maximize()
                    setIsMaximized(!isMaximized)
                }} style={controlBtnStyle}>
                    {isMaximized ? (
                        <svg width="10" height="10" viewBox="0 0 10 10">
                            <rect x="2" y="0" width="8" height="8" rx="1" fill="none" stroke="currentColor" strokeWidth="1" />
                            <rect x="0" y="2" width="8" height="8" rx="1" fill="var(--color-bg-secondary)" stroke="currentColor" strokeWidth="1" />
                        </svg>
                    ) : (
                        <svg width="10" height="10" viewBox="0 0 10 10">
                            <rect width="10" height="10" rx="1" fill="none" stroke="currentColor" strokeWidth="1.2" />
                        </svg>
                    )}
                </button>
                <button onClick={() => window.api.app.close()} style={{
                    ...controlBtnStyle,
                    borderRadius: '0 0 0 0'
                }} onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-red)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>
                    <svg width="10" height="10" viewBox="0 0 10 10">
                        <line x1="1" y1="1" x2="9" y2="9" stroke="currentColor" strokeWidth="1.2" />
                        <line x1="9" y1="1" x2="1" y2="9" stroke="currentColor" strokeWidth="1.2" />
                    </svg>
                </button>
            </div>
        </div>
    )
}

const controlBtnStyle: React.CSSProperties = {
    width: 36,
    height: 28,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'transparent',
    border: 'none',
    color: 'var(--color-text-secondary)',
    cursor: 'pointer',
    borderRadius: 4,
    transition: 'background 0.15s'
}
