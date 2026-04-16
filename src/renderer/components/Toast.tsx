import { useEffect } from 'react'

interface ToastProps {
    message: string
    type?: 'success' | 'error' | 'warning' | 'info'
    onClose: () => void
    duration?: number
}

export default function Toast({ message, type = 'info', onClose, duration = 3000 }: ToastProps) {
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose()
        }, duration)

        return () => clearTimeout(timer)
    }, [duration, onClose])

    const getIcon = () => {
        switch (type) {
            case 'success': return '✓'
            case 'error': return '✕'
            case 'warning': return '⚠'
            case 'info': return 'ℹ'
        }
    }

    const getColor = () => {
        switch (type) {
            case 'success': return '#34C759'
            case 'error': return '#FF3B30'
            case 'warning': return '#FF9500'
            case 'info': return '#007AFF'
        }
    }

    return (
        <div
            className="toast-container"
            style={{
                position: 'fixed',
                top: 24,
                right: 24,
                zIndex: 10000,
                animation: 'slideInRight 0.3s ease-out'
            }}
        >
            <div
                className="glass-card"
                style={{
                    padding: '16px 20px',
                    minWidth: 320,
                    maxWidth: 480,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    background: 'rgba(30, 30, 30, 0.95)',
                    backdropFilter: 'blur(20px)',
                    border: `1px solid ${getColor()}33`,
                    boxShadow: `0 8px 32px rgba(0, 0, 0, 0.4), 0 0 0 1px ${getColor()}22`
                }}
            >
                <div
                    style={{
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        background: `${getColor()}22`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 16,
                        color: getColor(),
                        fontWeight: 600,
                        flexShrink: 0
                    }}
                >
                    {getIcon()}
                </div>
                <div style={{ flex: 1, fontSize: 14, color: 'var(--color-text-primary)' }}>
                    {message}
                </div>
                <button
                    onClick={onClose}
                    style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--color-text-muted)',
                        cursor: 'pointer',
                        fontSize: 18,
                        padding: 4,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: 0.6,
                        transition: 'opacity 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
                    onMouseLeave={(e) => e.currentTarget.style.opacity = '0.6'}
                >
                    ×
                </button>
            </div>
        </div>
    )
}
