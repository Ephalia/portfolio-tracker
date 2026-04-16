// ==========================================
// Data Provider Engine
// Yahoo Finance (Primary)
// ==========================================

import axios from 'axios'
import type { MarketQuote, SyntheticAsset } from '../shared/types'


// ===== YAHOO FINANCE (Primary - Unofficial/Scraping) =====

async function fetchYahooQuote(symbol: string): Promise<MarketQuote> {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1d`

    const response = await axios.get(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 8000
    })

    const data = response.data
    const meta = data.chart?.result?.[0]?.meta

    if (!meta) {
        throw new Error(`Yahoo: No data for ${symbol}`)
    }

    const regularPrice = meta.regularMarketPrice ?? 0
    const previousClose = meta.chartPreviousClose ?? meta.previousClose ?? regularPrice
    const change = regularPrice - previousClose
    const changePercent = previousClose > 0 ? (change / previousClose) * 100 : 0

    return {
        symbol: symbol,
        name: meta.longName || meta.shortName || symbol,
        price: regularPrice,
        change,
        changePercent,
        currency: meta.currency || 'USD',
        source: 'YAHOO'
    }
}

export async function fetchQuote(symbol: string): Promise<MarketQuote> {
    try {
        return await fetchYahooQuote(symbol)
    } catch (yahooError) {
        console.warn(`Yahoo failed for ${symbol}:`, (yahooError as Error).message)

        // Return stale/error state
        return {
            symbol,
            name: symbol,
            price: 0,
            change: 0,
            changePercent: 0,
            currency: 'USD',
            source: 'YAHOO',
            stale: true,
            error: 'Data provider failed'
        }
    }
}

export async function fetchMultipleQuotes(symbols: string[]): Promise<MarketQuote[]> {
    const results: MarketQuote[] = []
    for (const symbol of symbols) {
        try {
            const quote = await fetchQuote(symbol)
            results.push(quote)
        } catch {
            results.push({
                symbol,
                name: symbol,
                price: 0,
                change: 0,
                changePercent: 0,
                currency: 'USD',
                source: 'YAHOO',
                stale: true,
                error: 'Fetch failed'
            })
        }
    }
    return results
}

// Removed fetchGoldPriceOrg due to 401 unauthorized security blocks.
// We now rely on Yahoo Finance / Alpha Vantage via fetchQuote for GC=F (Gold) and SI=F (Silver)

export async function getSyntheticAssets(): Promise<SyntheticAsset[]> {
    try {
        const [usdTry, eurTry] = await Promise.all([
            fetchQuote('USDTRY=X').catch(() => null),
            fetchQuote('EURTRY=X').catch(() => null)
        ])

        const usdTryRate = usdTry?.price || 0
        const eurTryRate = eurTry?.price || 0

        const results: SyntheticAsset[] = []

        // USD/TRY
        if (usdTry) {
            results.push({
                symbol: 'USD_TRY',
                name: 'USD/TRY',
                price: usdTryRate,
                currency: 'TRY'
            })
        }

        // EUR/TRY
        if (eurTry) {
            results.push({
                symbol: 'EUR_TRY',
                name: 'EUR/TRY',
                price: eurTryRate,
                currency: 'TRY'
            })
        }

        return results
    } catch (error) {
        console.error('Synthetic asset calculation failed:', error)
        return []
    }
}
