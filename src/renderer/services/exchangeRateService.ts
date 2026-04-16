// Exchange Rate Service
// Ücretsiz API: exchangerate-api.com

interface ExchangeRateResponse {
    result: string
    base_code: string
    conversion_rates: {
        [currency: string]: number
    }
}

export async function fetchExchangeRates(baseCurrency: string = 'TRY'): Promise<{ [key: string]: number }> {
    try {
        // Ücretsiz API - günlük 1500 istek limiti
        const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${baseCurrency}`, {
            signal: AbortSignal.timeout(10000) // 10 second timeout
        })

        if (!response.ok) {
            throw new Error(`API returned ${response.status}`)
        }

        const data = await response.json()

        // Validate response structure
        if (!data || !data.rates) {
            console.warn('Invalid API response structure, using fallback rates')
            throw new Error('Invalid response structure')
        }

        // TRY bazlı kurları döndür
        return {
            USD: data.rates?.USD || 0.031,
            EUR: data.rates?.EUR || 0.028,
            TRY: 1,
            GBP: data.rates?.GBP || 0.024
        }
    } catch (error) {
        console.error('Failed to fetch exchange rates, using fallback:', error)

        // Fallback: Güncel yaklaşık kurlar (Mart 2026)
        return {
            USD: 0.031,  // 1 TRY = 0.031 USD (yani 1 USD ≈ 32.26 TRY)
            EUR: 0.028,  // 1 TRY = 0.028 EUR (yani 1 EUR ≈ 35.71 TRY)
            TRY: 1,
            GBP: 0.024   // 1 TRY = 0.024 GBP (yani 1 GBP ≈ 41.67 TRY)
        }
    }
}

// TRY bazlı kurları ters çevir (kullanım kolaylığı için)
export function invertRates(rates: { [key: string]: number }): { [key: string]: number } {
    const inverted: { [key: string]: number } = {}

    for (const [currency, rate] of Object.entries(rates)) {
        if (currency === 'TRY') {
            inverted[currency] = 1
        } else {
            inverted[currency] = 1 / rate
        }
    }

    return inverted
}
