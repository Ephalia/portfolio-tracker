import { z } from 'zod'

// Asset validation schema
export const assetSchema = z.object({
    symbol: z.string().nullable(),
    name: z.string().min(1, 'Varlık adı gereklidir').max(100, 'Varlık adı çok uzun'),
    type: z.enum(['STOCK', 'CRYPTO', 'FIAT', 'REAL_ESTATE', 'COMMODITY', 'PRECIOUS_METAL'], {
        errorMap: () => ({ message: 'Geçersiz varlık tipi' })
    }),
    provider: z.enum(['YAHOO', 'MANUAL', 'BINANCE']).nullable(),
    manual_price: z.number().min(0, 'Fiyat negatif olamaz'),
    currency: z.string().min(3, 'Geçersiz para birimi').max(3, 'Geçersiz para birimi')
})

// Transaction validation schema
export const transactionSchema = z.object({
    asset_id: z.string().min(1, 'Varlık seçilmelidir'),
    type: z.enum(['BUY', 'SELL', 'DEPOSIT', 'WITHDRAW', 'DIVIDEND', 'FEE'], {
        errorMap: () => ({ message: 'Geçersiz işlem tipi' })
    }),
    amount: z.number()
        .positive('Miktar pozitif olmalıdır')
        .finite('Geçersiz miktar'),
    price: z.number()
        .nonnegative('Fiyat negatif olamaz')
        .finite('Geçersiz fiyat'),
    currency: z.string().min(3, 'Geçersiz para birimi').max(3, 'Geçersiz para birimi'),
    timestamp: z.string().refine((val) => {
        // Accept both date (YYYY-MM-DD) and datetime (ISO) formats
        const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(val)
        const dateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val)
        return dateOnly || dateTime
    }, 'Geçersiz tarih formatı'),
    note: z.string().max(500, 'Not çok uzun').nullable()
})

// Cash transaction validation schema
export const cashTransactionSchema = z.object({
    type: z.enum(['INCOME', 'EXPENSE'], {
        errorMap: () => ({ message: 'Geçersiz işlem tipi' })
    }),
    category: z.string().min(1, 'Kategori seçilmelidir').max(50, 'Kategori adı çok uzun'),
    amount: z.number()
        .positive('Miktar pozitif olmalıdır')
        .finite('Geçersiz miktar'),
    date: z.string().refine((val) => {
        // Accept both date (YYYY-MM-DD) and datetime (ISO) formats
        const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(val)
        const dateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val)
        return dateOnly || dateTime
    }, 'Geçersiz tarih formatı'),
    description: z.string().max(500, 'Açıklama çok uzun').nullable(),
    related_asset_transaction_id: z.string().nullable()
})

// Settings validation schema
export const settingsSchema = z.object({
    theme: z.enum(['light', 'dark']),
    language: z.enum(['en', 'tr']),
    base_currency: z.string().min(3).max(3),
    pinned_markets: z.array(z.string())
})

// Helper function to validate and return errors
export function validateData<T>(
    schema: z.ZodSchema<T>,
    data: unknown
): { success: true; data: T } | { success: false; errors: Record<string, string[]> } {
    const result = schema.safeParse(data)

    if (result.success) {
        return { success: true, data: result.data }
    }

    const errors: Record<string, string[]> = {}
    // Zod 4.x uses 'issues' instead of 'errors'
    const issues = result.error.issues || result.error.errors || []
    issues.forEach((err) => {
        const path = err.path.join('.')
        if (!errors[path]) {
            errors[path] = []
        }
        errors[path].push(err.message)
    })

    return { success: false, errors }
}

// Partial validation for updates
export const assetUpdateSchema = assetSchema.partial()
export const transactionUpdateSchema = transactionSchema.partial()
export const cashTransactionUpdateSchema = cashTransactionSchema.partial()
