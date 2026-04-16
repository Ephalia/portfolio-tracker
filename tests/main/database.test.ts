import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import Database from 'better-sqlite3'
import * as db from '../../src/main/database'
import type { Asset, Transaction, CashTransaction, PortfolioSnapshot } from '../../src/shared/types'

// Mock electron app
vi.mock('electron', () => ({
  app: {
    getPath: vi.fn(() => ':memory:'),
    isPackaged: false
  }
}))

describe('Database Operations', () => {
  beforeEach(() => {
    db.initDatabase()
  })

  afterEach(() => {
    db.closeDatabase()
  })

  describe('Asset CRUD Operations', () => {
    it('should create an asset with all required fields', () => {
      const asset = db.createAsset({
        symbol: 'AAPL',
        name: 'Apple Inc.',
        type: 'STOCK',
        provider: 'YAHOO',
        manual_price: 150.0,
        currency: 'USD'
      })

      expect(asset).toHaveProperty('id')
      expect(asset.symbol).toBe('AAPL')
      expect(asset.name).toBe('Apple Inc.')
      expect(asset.type).toBe('STOCK')
      expect(asset.currency).toBe('USD')
    })

    it('should create an asset with default currency USD', () => {
      const asset = db.createAsset({
        symbol: 'BTC',
        name: 'Bitcoin',
        type: 'CRYPTO',
        provider: 'BINANCE',
        manual_price: 50000
      } as any)

      expect(asset.currency).toBe('USD')
    })

    it('should retrieve all assets ordered by name', () => {
      db.createAsset({ symbol: 'AAPL', name: 'Apple', type: 'STOCK', provider: 'YAHOO', manual_price: 150, currency: 'USD' })
      db.createAsset({ symbol: 'GOOGL', name: 'Alphabet', type: 'STOCK', provider: 'YAHOO', manual_price: 2800, currency: 'USD' })

      const assets = db.getAssets()
      expect(assets).toHaveLength(2)
      expect(assets[0].name).toBe('Alphabet')
      expect(assets[1].name).toBe('Apple')
    })

    it('should retrieve a single asset by id', () => {
      const created = db.createAsset({ symbol: 'TSLA', name: 'Tesla', type: 'STOCK', provider: 'YAHOO', manual_price: 700, currency: 'USD' })
      const retrieved = db.getAsset(created.id)

      expect(retrieved).not.toBeNull()
      expect(retrieved?.id).toBe(created.id)
      expect(retrieved?.symbol).toBe('TSLA')
    })

    it('should return null for non-existent asset', () => {
      const asset = db.getAsset('non-existent-id')
      expect(asset).toBeNull()
    })

    it('should update an asset', () => {
      const asset = db.createAsset({ symbol: 'AAPL', name: 'Apple', type: 'STOCK', provider: 'YAHOO', manual_price: 150, currency: 'USD' })
      const updated = db.updateAsset(asset.id, { manual_price: 160, name: 'Apple Inc.' })

      expect(updated.manual_price).toBe(160)
      expect(updated.name).toBe('Apple Inc.')
      expect(updated.symbol).toBe('AAPL')
    })

    it('should throw error when updating non-existent asset', () => {
      expect(() => db.updateAsset('non-existent', { manual_price: 100 })).toThrow('Asset non-existent not found')
    })

    it('should delete an asset', () => {
      const asset = db.createAsset({ symbol: 'AAPL', name: 'Apple', type: 'STOCK', provider: 'YAHOO', manual_price: 150, currency: 'USD' })
      db.deleteAsset(asset.id)

      const retrieved = db.getAsset(asset.id)
      expect(retrieved).toBeNull()
    })

    it('should support PRECIOUS_METAL asset type', () => {
      const gold = db.createAsset({
        symbol: 'GOLD',
        name: 'Gold',
        type: 'PRECIOUS_METAL',
        provider: 'MANUAL',
        manual_price: 2000,
        currency: 'USD'
      })

      expect(gold.type).toBe('PRECIOUS_METAL')
    })
  })

  describe('Transaction CRUD Operations', () => {
    let assetId: string

    beforeEach(() => {
      const asset = db.createAsset({ symbol: 'AAPL', name: 'Apple', type: 'STOCK', provider: 'YAHOO', manual_price: 150, currency: 'USD' })
      assetId = asset.id
    })

    it('should create a BUY transaction', () => {
      const tx = db.createTransaction({
        asset_id: assetId,
        type: 'BUY',
        amount: 10,
        price: 150,
        currency: 'USD',
        timestamp: new Date().toISOString(),
        note: 'Initial purchase'
      })

      expect(tx).toHaveProperty('id')
      expect(tx.type).toBe('BUY')
      expect(tx.amount).toBe(10)
      expect(tx.price).toBe(150)
    })

    it('should create transaction with default timestamp', () => {
      const before = new Date().toISOString()
      const tx = db.createTransaction({
        asset_id: assetId,
        type: 'BUY',
        amount: 5,
        price: 150,
        currency: 'USD',
        timestamp: new Date().toISOString(),
        note: null
      })
      const after = new Date().toISOString()

      expect(tx.timestamp).toBeDefined()
      expect(tx.timestamp >= before && tx.timestamp <= after).toBe(true)
    })

    it('should retrieve all transactions ordered by timestamp DESC', () => {
      db.createTransaction({ asset_id: assetId, type: 'BUY', amount: 10, price: 150, currency: 'USD', timestamp: '2024-01-01T00:00:00Z', note: null })
      db.createTransaction({ asset_id: assetId, type: 'SELL', amount: 5, price: 160, currency: 'USD', timestamp: '2024-01-02T00:00:00Z', note: null })

      const txs = db.getTransactions()
      expect(txs).toHaveLength(2)
      expect(txs[0].type).toBe('SELL')
      expect(txs[1].type).toBe('BUY')
    })

    it('should retrieve transactions for specific asset', () => {
      const asset2 = db.createAsset({ symbol: 'GOOGL', name: 'Alphabet', type: 'STOCK', provider: 'YAHOO', manual_price: 2800, currency: 'USD' })

      db.createTransaction({ asset_id: assetId, type: 'BUY', amount: 10, price: 150, currency: 'USD', timestamp: new Date().toISOString(), note: null })
      db.createTransaction({ asset_id: asset2.id, type: 'BUY', amount: 5, price: 2800, currency: 'USD', timestamp: new Date().toISOString(), note: null })

      const txs = db.getTransactions(assetId)
      expect(txs).toHaveLength(1)
      expect(txs[0].asset_id).toBe(assetId)
    })

    it('should delete a transaction', () => {
      const tx = db.createTransaction({ asset_id: assetId, type: 'BUY', amount: 10, price: 150, currency: 'USD', timestamp: new Date().toISOString(), note: null })
      db.deleteTransaction(tx.id)

      const txs = db.getTransactions()
      expect(txs).toHaveLength(0)
    })

    it('should cascade delete transactions when asset is deleted', () => {
      db.createTransaction({ asset_id: assetId, type: 'BUY', amount: 10, price: 150, currency: 'USD', timestamp: new Date().toISOString(), note: null })
      db.deleteAsset(assetId)

      const txs = db.getTransactions()
      expect(txs).toHaveLength(0)
    })
  })

  describe('Price History Operations', () => {
    let assetId: string

    beforeEach(() => {
      const asset = db.createAsset({ symbol: 'AAPL', name: 'Apple', type: 'STOCK', provider: 'YAHOO', manual_price: 150, currency: 'USD' })
      assetId = asset.id
    })

    it('should insert price record', () => {
      db.insertPrice(assetId, 150.5)
      const history = db.getPriceHistory(assetId)

      expect(history).toHaveLength(1)
      expect(history[0].price).toBe(150.5)
      expect(history[0].asset_id).toBe(assetId)
    })

    it('should retrieve price history ordered by timestamp DESC', () => {
      db.insertPrice(assetId, 150, '2024-01-01T10:00:00Z')
      db.insertPrice(assetId, 155, '2024-01-01T11:00:00Z')
      db.insertPrice(assetId, 160, '2024-01-01T12:00:00Z')

      const history = db.getPriceHistory(assetId)
      expect(history).toHaveLength(3)
      expect(history[0].price).toBe(160)
      expect(history[2].price).toBe(150)
    })

    it('should limit price history to 365 records', () => {
      for (let i = 0; i < 400; i++) {
        db.insertPrice(assetId, 150 + i)
      }

      const history = db.getPriceHistory(assetId)
      expect(history).toHaveLength(365)
    })
  })

  describe('Settings Operations', () => {
    it('should retrieve all settings', () => {
      const settings = db.getSettings()
      expect(settings.length).toBeGreaterThan(0)

      const themeSettings = settings.find(s => s.key === 'theme')
      expect(themeSettings).toBeDefined()
      expect(themeSettings?.value).toBe('dark')
    })

    it('should set a new setting', () => {
      db.setSetting('test_key', 'test_value')
      const settings = db.getSettings()

      const testSetting = settings.find(s => s.key === 'test_key')
      expect(testSetting?.value).toBe('test_value')
    })

    it('should update existing setting', () => {
      db.setSetting('theme', 'light')
      const settings = db.getSettings()

      const themeSetting = settings.find(s => s.key === 'theme')
      expect(themeSetting?.value).toBe('light')
    })

    it('should have default settings after initialization', () => {
      const settings = db.getSettings()
      const keys = settings.map(s => s.key)

      expect(keys).toContain('theme')
      expect(keys).toContain('language')
      expect(keys).toContain('base_currency')
      expect(keys).toContain('pinned_markets')
    })
  })

  describe('Cash Transaction Operations', () => {
    it('should create an income transaction', () => {
      const tx = db.createCashTransaction({
        type: 'INCOME',
        category: 'Salary',
        amount: 5000,
        date: '2024-01-01',
        description: 'Monthly salary',
        related_asset_transaction_id: null
      })

      expect(tx).toHaveProperty('id')
      expect(tx.type).toBe('INCOME')
      expect(tx.amount).toBe(5000)
    })

    it('should create an expense transaction', () => {
      const tx = db.createCashTransaction({
        type: 'EXPENSE',
        category: 'Rent',
        amount: 1500,
        date: '2024-01-01',
        description: 'Monthly rent',
        related_asset_transaction_id: null
      })

      expect(tx.type).toBe('EXPENSE')
      expect(tx.category).toBe('Rent')
    })

    it('should retrieve all cash transactions ordered by date DESC', () => {
      db.createCashTransaction({ type: 'INCOME', category: 'Salary', amount: 5000, date: '2024-01-01', description: null, related_asset_transaction_id: null })
      db.createCashTransaction({ type: 'EXPENSE', category: 'Rent', amount: 1500, date: '2024-01-02', description: null, related_asset_transaction_id: null })

      const txs = db.getCashTransactions()
      expect(txs).toHaveLength(2)
      expect(txs[0].date).toBe('2024-01-02')
      expect(txs[1].date).toBe('2024-01-01')
    })

    it('should delete a cash transaction', () => {
      const tx = db.createCashTransaction({ type: 'INCOME', category: 'Salary', amount: 5000, date: '2024-01-01', description: null, related_asset_transaction_id: null })
      db.deleteCashTransaction(tx.id)

      const txs = db.getCashTransactions()
      expect(txs).toHaveLength(0)
    })
  })

  describe('Portfolio Snapshot Operations', () => {
    it('should upsert a portfolio snapshot', () => {
      db.upsertPortfolioSnapshot({
        date: '2024-01-01',
        total_value: 10000,
        total_cost: 8000,
        total_pnl: 2000,
        asset_count: 5
      })

      const snapshot = db.getSnapshotByDate('2024-01-01')
      expect(snapshot).not.toBeNull()
      expect(snapshot?.total_value).toBe(10000)
      expect(snapshot?.total_pnl).toBe(2000)
    })

    it('should update existing snapshot on conflict', () => {
      db.upsertPortfolioSnapshot({
        date: '2024-01-01',
        total_value: 10000,
        total_cost: 8000,
        total_pnl: 2000,
        asset_count: 5
      })

      db.upsertPortfolioSnapshot({
        date: '2024-01-01',
        total_value: 11000,
        total_cost: 8000,
        total_pnl: 3000,
        asset_count: 5
      })

      const snapshot = db.getSnapshotByDate('2024-01-01')
      expect(snapshot?.total_value).toBe(11000)
      expect(snapshot?.total_pnl).toBe(3000)
    })

    it('should retrieve snapshots ordered by date DESC', () => {
      db.upsertPortfolioSnapshot({ date: '2024-01-01', total_value: 10000, total_cost: 8000, total_pnl: 2000, asset_count: 5 })
      db.upsertPortfolioSnapshot({ date: '2024-01-02', total_value: 11000, total_cost: 8000, total_pnl: 3000, asset_count: 5 })
      db.upsertPortfolioSnapshot({ date: '2024-01-03', total_value: 12000, total_cost: 8000, total_pnl: 4000, asset_count: 5 })

      const snapshots = db.getPortfolioSnapshots(2)
      expect(snapshots).toHaveLength(2)
      expect(snapshots[0].date).toBe('2024-01-03')
      expect(snapshots[1].date).toBe('2024-01-02')
    })

    it('should delete old snapshots', () => {
      const oldDate = new Date()
      oldDate.setDate(oldDate.getDate() - 400)
      const recentDate = new Date()
      recentDate.setDate(recentDate.getDate() - 10)

      db.upsertPortfolioSnapshot({
        date: oldDate.toISOString().split('T')[0],
        total_value: 5000,
        total_cost: 4000,
        total_pnl: 1000,
        asset_count: 3
      })

      db.upsertPortfolioSnapshot({
        date: recentDate.toISOString().split('T')[0],
        total_value: 10000,
        total_cost: 8000,
        total_pnl: 2000,
        asset_count: 5
      })

      db.deleteOldSnapshots(365)
      const snapshots = db.getPortfolioSnapshots(100)

      expect(snapshots).toHaveLength(1)
      expect(snapshots[0].total_value).toBe(10000)
    })
  })

  describe('Database Constraints', () => {
    it('should enforce foreign key constraint on transactions', () => {
      expect(() => {
        db.createTransaction({
          asset_id: 'non-existent-asset',
          type: 'BUY',
          amount: 10,
          price: 150,
          currency: 'USD',
          timestamp: new Date().toISOString(),
          note: null
        })
      }).toThrow()
    })

    it('should enforce CHECK constraint on asset type', () => {
      expect(() => {
        db.createAsset({
          symbol: 'TEST',
          name: 'Test',
          type: 'INVALID_TYPE' as any,
          provider: 'MANUAL',
          manual_price: 100,
          currency: 'USD'
        })
      }).toThrow()
    })

    it('should enforce CHECK constraint on transaction type', () => {
      const asset = db.createAsset({ symbol: 'AAPL', name: 'Apple', type: 'STOCK', provider: 'YAHOO', manual_price: 150, currency: 'USD' })

      expect(() => {
        db.createTransaction({
          asset_id: asset.id,
          type: 'INVALID_TYPE' as any,
          amount: 10,
          price: 150,
          currency: 'USD',
          timestamp: new Date().toISOString(),
          note: null
        })
      }).toThrow()
    })
  })
})
