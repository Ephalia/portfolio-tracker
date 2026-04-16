import { Component, ReactNode } from 'react'
import { logError } from '../utils/errorHandler'

interface Props {
    children: ReactNode
    fallback?: ReactNode
}

interface State {
    hasError: boolean
    error: Error | null
}

export default class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props)
        this.state = {
            hasError: false,
            error: null
        }
    }

    static getDerivedStateFromError(error: Error): State {
        return {
            hasError: true,
            error
        }
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
        logError(error, {
            componentStack: errorInfo.componentStack,
            errorBoundary: true
        })
    }

    handleReset = (): void => {
        this.setState({
            hasError: false,
            error: null
        })
    }

    render(): ReactNode {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback
            }

            return (
                <div style={{
                    height: '100vh',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'var(--color-bg-primary)',
                    padding: 24
                }}>
                    <div style={{
                        maxWidth: 500,
                        textAlign: 'center',
                        padding: 40,
                        background: 'var(--color-bg-secondary)',
                        borderRadius: 'var(--radius-lg)',
                        border: '1px solid var(--color-border)'
                    }}>
                        <div style={{
                            fontSize: 64,
                            marginBottom: 24
                        }}>⚠️</div>

                        <h1 style={{
                            fontSize: 24,
                            fontWeight: 700,
                            marginBottom: 12,
                            color: 'var(--color-text-primary)'
                        }}>
                            Bir Hata Oluştu
                        </h1>

                        <p style={{
                            fontSize: 14,
                            color: 'var(--color-text-muted)',
                            marginBottom: 24,
                            lineHeight: 1.6
                        }}>
                            Uygulama beklenmeyen bir hatayla karşılaştı.
                            Lütfen uygulamayı yeniden başlatmayı deneyin.
                        </p>

                        {this.state.error && (
                            <details style={{
                                marginBottom: 24,
                                textAlign: 'left',
                                padding: 16,
                                background: 'rgba(239, 68, 68, 0.1)',
                                borderRadius: 'var(--radius-md)',
                                border: '1px solid rgba(239, 68, 68, 0.2)'
                            }}>
                                <summary style={{
                                    cursor: 'pointer',
                                    fontSize: 13,
                                    fontWeight: 600,
                                    color: 'var(--color-red)',
                                    marginBottom: 8
                                }}>
                                    Hata Detayları
                                </summary>
                                <pre style={{
                                    fontSize: 11,
                                    color: 'var(--color-text-secondary)',
                                    overflow: 'auto',
                                    maxHeight: 200,
                                    fontFamily: 'monospace'
                                }}>
                                    {this.state.error.message}
                                    {'\n\n'}
                                    {this.state.error.stack}
                                </pre>
                            </details>
                        )}

                        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                            <button
                                className="btn btn-primary"
                                onClick={this.handleReset}
                                style={{ minWidth: 120 }}
                            >
                                Tekrar Dene
                            </button>
                            <button
                                className="btn btn-secondary"
                                onClick={() => window.location.reload()}
                                style={{ minWidth: 120 }}
                            >
                                Yenile
                            </button>
                        </div>
                    </div>
                </div>
            )
        }

        return this.props.children
    }
}
