import { expect, vi, beforeEach } from 'vitest'
import '@testing-library/jest-dom'

// Mock Zustand persist middleware to avoid localStorage issues in tests
vi.mock('zustand/middleware', async () => {
  const actual = await vi.importActual('zustand/middleware')
  return {
    ...actual,
    persist: (config: any) => config // Return config directly, bypassing persistence
  }
})

// Mock window event listeners for happy-dom compatibility
if (typeof window !== 'undefined') {
  const eventListeners = new Map<string, Set<EventListener>>()

  window.addEventListener = vi.fn((event: string, handler: EventListener) => {
    if (!eventListeners.has(event)) {
      eventListeners.set(event, new Set())
    }
    eventListeners.get(event)!.add(handler)
  })

  window.removeEventListener = vi.fn((event: string, handler: EventListener) => {
    eventListeners.get(event)?.delete(handler)
  })
}

// Mock Electron API
const mockElectronAPI = {
  db: {
    getAssets: vi.fn(),
    getAsset: vi.fn(),
    createAsset: vi.fn(),
    updateAsset: vi.fn(),
    deleteAsset: vi.fn(),
    getTransactions: vi.fn(),
    createTransaction: vi.fn(),
    deleteTransaction: vi.fn(),
    getPriceHistory: vi.fn(),
    getSettings: vi.fn(),
    setSetting: vi.fn(),
    getCashTransactions: vi.fn(),
    createCashTransaction: vi.fn(),
    deleteCashTransaction: vi.fn(),
    getPortfolioSnapshots: vi.fn(),
    getSnapshotByDate: vi.fn(),
    upsertPortfolioSnapshot: vi.fn(),
    deleteOldSnapshots: vi.fn()
  },
  market: {
    fetchQuote: vi.fn(),
    fetchMultipleQuotes: vi.fn(),
    getSyntheticAssets: vi.fn()
  },
  app: {
    minimize: vi.fn(),
    maximize: vi.fn(),
    close: vi.fn(),
    isMaximized: vi.fn()
  }
}

// Setup global window.api
global.window = {
  ...global.window,
  api: mockElectronAPI
} as any

// Reset all mocks before each test
beforeEach(() => {
  vi.clearAllMocks()
})

export { mockElectronAPI }
