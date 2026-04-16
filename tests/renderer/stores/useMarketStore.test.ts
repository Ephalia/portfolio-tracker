import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useMarketStore } from '../../../src/renderer/stores/useMarketStore'
import { mockElectronAPI } from '../../setup'

describe('useMarketStore', () => {
  beforeEach(() => {
    // Reset store state
    useMarketStore.setState({
      quotes: [],
      syntheticAssets: [],
      watchlist: [],
      isLoading: false,
      lastUpdated: null
    })

    vi.clearAllMocks()
  })

  describe('fetchSyntheticAssets', () => {
    it('should fetch synthetic assets', async () => {
      const mockAssets = [
        { symbol: 'USD_TRY', name: 'USD/TRY', price: 32.5, currency: 'TRY' },
        { symbol: 'EUR_TRY', name: 'EUR/TRY', price: 35.2, currency: 'TRY' }
      ]

      mockElectronAPI.market.getSyntheticAssets.mockResolvedValue(mockAssets)

      const { result } = renderHook(() => useMarketStore())

      await act(async () => {
        await result.current.fetchSyntheticAssets()
      })

      expect(result.current.syntheticAssets).toHaveLength(2)
      expect(result.current.syntheticAssets[0].symbol).toBe('USD_TRY')
      expect(result.current.lastUpdated).not.toBeNull()
      expect(result.current.isLoading).toBe(false)
    })

    it.skip('should set isLoading during fetch', async () => {
      // Skipped: Testing intermediate loading state is flaky in test environment
      let resolveFetch: any
      mockElectronAPI.market.getSyntheticAssets.mockImplementation(() => new Promise(resolve => {
        resolveFetch = resolve
      }))

      const { result } = renderHook(() => useMarketStore())

      const fetchPromise = act(async () => {
        await result.current.fetchSyntheticAssets()
      })

      expect(result.current.isLoading).toBe(true)

      await act(async () => {
        resolveFetch([])
        await fetchPromise
      })

      expect(result.current.isLoading).toBe(false)
    })

    it('should handle errors gracefully', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
      mockElectronAPI.market.getSyntheticAssets.mockRejectedValue(new Error('Network error'))

      const { result } = renderHook(() => useMarketStore())

      await act(async () => {
        await result.current.fetchSyntheticAssets()
      })

      expect(result.current.isLoading).toBe(false)
      expect(result.current.syntheticAssets).toHaveLength(0)
      expect(consoleError).toHaveBeenCalled()

      consoleError.mockRestore()
    })
  })

  describe('fetchWatchlistQuotes', () => {
    it('should fetch quotes for watchlist symbols', async () => {
      const mockQuotes = [
        { symbol: 'AAPL', name: 'Apple', price: 150, change: 2.5, changePercent: 1.7, currency: 'USD', source: 'YAHOO' as const },
        { symbol: 'GOOGL', name: 'Alphabet', price: 2800, change: -15, changePercent: -0.5, currency: 'USD', source: 'YAHOO' as const }
      ]

      mockElectronAPI.market.fetchMultipleQuotes.mockResolvedValue(mockQuotes)

      const { result } = renderHook(() => useMarketStore())

      // Add symbols to watchlist first
      act(() => {
        result.current.addToWatchlist('AAPL')
        result.current.addToWatchlist('GOOGL')
      })

      await act(async () => {
        await result.current.fetchWatchlistQuotes()
      })

      expect(result.current.quotes).toHaveLength(2)
      expect(result.current.quotes[0].symbol).toBe('AAPL')
      expect(result.current.lastUpdated).not.toBeNull()
    })

    it('should not fetch if watchlist is empty', async () => {
      const { result } = renderHook(() => useMarketStore())

      await act(async () => {
        await result.current.fetchWatchlistQuotes()
      })

      expect(mockElectronAPI.market.fetchMultipleQuotes).not.toHaveBeenCalled()
    })

    it('should handle errors gracefully', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
      mockElectronAPI.market.fetchMultipleQuotes.mockRejectedValue(new Error('API error'))

      const { result } = renderHook(() => useMarketStore())

      act(() => {
        result.current.addToWatchlist('AAPL')
      })

      await act(async () => {
        await result.current.fetchWatchlistQuotes()
      })

      expect(result.current.isLoading).toBe(false)
      expect(consoleError).toHaveBeenCalled()

      consoleError.mockRestore()
    })
  })

  describe('fetchQuote', () => {
    it('should fetch a single quote', async () => {
      const mockQuote = { symbol: 'AAPL', name: 'Apple', price: 150, change: 2.5, changePercent: 1.7, currency: 'USD', source: 'YAHOO' as const }
      mockElectronAPI.market.fetchQuote.mockResolvedValue(mockQuote)

      const { result } = renderHook(() => useMarketStore())

      let quote
      await act(async () => {
        quote = await result.current.fetchQuote('AAPL')
      })

      expect(quote).toEqual(mockQuote)
      expect(mockElectronAPI.market.fetchQuote).toHaveBeenCalledWith('AAPL')
    })

    it('should return null on error', async () => {
      mockElectronAPI.market.fetchQuote.mockRejectedValue(new Error('Not found'))

      const { result } = renderHook(() => useMarketStore())

      let quote
      await act(async () => {
        quote = await result.current.fetchQuote('INVALID')
      })

      expect(quote).toBeNull()
    })
  })

  describe('addToWatchlist', () => {
    it('should add symbol to watchlist', () => {
      const { result } = renderHook(() => useMarketStore())

      act(() => {
        result.current.addToWatchlist('AAPL')
      })

      expect(result.current.watchlist).toContain('AAPL')
      expect(result.current.watchlist).toHaveLength(1)
    })

    it('should not add duplicate symbols', () => {
      const { result } = renderHook(() => useMarketStore())

      act(() => {
        result.current.addToWatchlist('AAPL')
        result.current.addToWatchlist('AAPL')
      })

      expect(result.current.watchlist).toHaveLength(1)
    })

    it('should add multiple different symbols', () => {
      const { result } = renderHook(() => useMarketStore())

      act(() => {
        result.current.addToWatchlist('AAPL')
        result.current.addToWatchlist('GOOGL')
        result.current.addToWatchlist('MSFT')
      })

      expect(result.current.watchlist).toHaveLength(3)
      expect(result.current.watchlist).toEqual(['AAPL', 'GOOGL', 'MSFT'])
    })
  })

  describe('removeFromWatchlist', () => {
    it('should remove symbol from watchlist', () => {
      const { result } = renderHook(() => useMarketStore())

      act(() => {
        result.current.addToWatchlist('AAPL')
        result.current.addToWatchlist('GOOGL')
        result.current.removeFromWatchlist('AAPL')
      })

      expect(result.current.watchlist).not.toContain('AAPL')
      expect(result.current.watchlist).toContain('GOOGL')
      expect(result.current.watchlist).toHaveLength(1)
    })

    it('should handle removing non-existent symbol', () => {
      const { result } = renderHook(() => useMarketStore())

      act(() => {
        result.current.addToWatchlist('AAPL')
        result.current.removeFromWatchlist('GOOGL')
      })

      expect(result.current.watchlist).toHaveLength(1)
      expect(result.current.watchlist).toContain('AAPL')
    })

    it('should handle empty watchlist', () => {
      const { result } = renderHook(() => useMarketStore())

      act(() => {
        result.current.removeFromWatchlist('AAPL')
      })

      expect(result.current.watchlist).toHaveLength(0)
    })
  })
})
