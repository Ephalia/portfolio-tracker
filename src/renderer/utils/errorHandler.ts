// Error Handler Utilities for Portfolyo Application

export class AppError extends Error {
    constructor(
        message: string,
        public code: string,
        public statusCode: number = 500,
        public isOperational: boolean = true
    ) {
        super(message)
        this.name = 'AppError'
        Error.captureStackTrace(this, this.constructor)
    }
}

export class DatabaseError extends AppError {
    constructor(message: string, public originalError?: unknown) {
        super(message, 'DATABASE_ERROR', 500)
        this.name = 'DatabaseError'
    }
}

export class NetworkError extends AppError {
    constructor(message: string, public originalError?: unknown) {
        super(message, 'NETWORK_ERROR', 503)
        this.name = 'NetworkError'
    }
}

export class ValidationError extends AppError {
    constructor(message: string, public fields?: Record<string, string[]>) {
        super(message, 'VALIDATION_ERROR', 400)
        this.name = 'ValidationError'
    }
}

export class NotFoundError extends AppError {
    constructor(resource: string) {
        super(`${resource} not found`, 'NOT_FOUND', 404)
        this.name = 'NotFoundError'
    }
}

// Retry logic for failed operations
export async function retryOperation<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    delayMs: number = 1000
): Promise<T> {
    let lastError: Error | unknown

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await operation()
        } catch (error) {
            lastError = error

            if (attempt < maxRetries) {
                // Exponential backoff
                const delay = delayMs * Math.pow(2, attempt - 1)
                await new Promise(resolve => setTimeout(resolve, delay))
            }
        }
    }

    throw lastError
}

// Error logger
export function logError(error: Error | unknown, context?: Record<string, unknown>): void {
    const errorInfo = {
        timestamp: new Date().toISOString(),
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        context,
        ...(error instanceof AppError && {
            code: error.code,
            statusCode: error.statusCode,
            isOperational: error.isOperational
        })
    }

    console.error('[Error]', errorInfo)

    // In production, you could send this to an error tracking service
    // e.g., Sentry, LogRocket, etc.
}

// User-friendly error messages
export function getUserFriendlyMessage(error: Error | unknown): string {
    if (error instanceof ValidationError) {
        return error.message
    }

    if (error instanceof DatabaseError) {
        return 'Veritabanı hatası oluştu. Lütfen tekrar deneyin.'
    }

    if (error instanceof NetworkError) {
        return 'Ağ bağlantısı hatası. İnternet bağlantınızı kontrol edin.'
    }

    if (error instanceof NotFoundError) {
        return error.message
    }

    if (error instanceof AppError) {
        return error.message
    }

    // Generic error
    return 'Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.'
}

// Safe async wrapper for store operations
export async function safeAsync<T>(
    operation: () => Promise<T>,
    errorMessage?: string
): Promise<{ data?: T; error?: Error }> {
    try {
        const data = await operation()
        return { data }
    } catch (error) {
        const appError = error instanceof AppError
            ? error
            : new AppError(errorMessage || 'Operation failed', 'UNKNOWN_ERROR')

        logError(appError, { originalError: error })
        return { error: appError }
    }
}
