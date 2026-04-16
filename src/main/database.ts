import Database from 'better-sqlite3'
import { app } from 'electron'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import type { Asset, Transaction, PriceRecord, Setting, CashTransaction, PortfolioSnapshot } from '../shared/types'

let db: Database.Database | null = null

export function getDbPath(): string {
    const userDataPath = app.getPath('userData')
    // Handle in-memory database for tests
    if (userDataPath === ':memory:') {
        return ':memory:'
    }
    return path.join(userDataPath, 'finance.db')
}

export function initDatabase(): void {
    try {
        const dbPath = getDbPath()
        db = new Database(dbPath)

    // Enable WAL mode for better performance
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')

    // Create settings table
    db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    `)

    // Check if we need migration (v1.2) for PRECIOUS_METAL support
    try {
        const typeCheck = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='assets'").get() as { sql: string }

        // Migration v1.3: Add currency column
        if (typeCheck && !typeCheck.sql.includes('currency')) {
            console.log('Migrating assets table for currency support...')
            const migrationTx = db.transaction(() => {
                // Add currency column with default USD
                db!.exec("ALTER TABLE assets ADD COLUMN currency TEXT DEFAULT 'USD'")
            })
            migrationTx()
            console.log('Currency migration successful.')
        }

        // Migration v1.4: Add currency column to cash_transactions
        const cashTxCheck = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='cash_transactions'").get() as { sql: string } | undefined
        if (cashTxCheck && !cashTxCheck.sql.includes('currency')) {
            console.log('Migrating cash_transactions table for currency support...')
            const migrationTx = db.transaction(() => {
                db!.exec("ALTER TABLE cash_transactions ADD COLUMN currency TEXT DEFAULT 'TRY'")
            })
            migrationTx()
            console.log('Cash transactions currency migration successful.')
        }

        if (typeCheck && !typeCheck.sql.includes('PRECIOUS_METAL')) {
            console.log('Migrating assets table for PRECIOUS_METAL support...')

            const transaction = db.transaction(() => {
                db!.exec("ALTER TABLE assets RENAME TO assets_old")

                db!.exec(`
                    CREATE TABLE assets (
                        id TEXT PRIMARY KEY,
                        symbol TEXT,
                        name TEXT NOT NULL,
                        type TEXT NOT NULL CHECK(type IN ('STOCK', 'CRYPTO', 'FIAT', 'REAL_ESTATE', 'COMMODITY', 'PRECIOUS_METAL')),
                        provider TEXT,
                        manual_price REAL DEFAULT 0,
                        currency TEXT DEFAULT 'USD'
                    )
                `)

                db!.exec("INSERT INTO assets SELECT id, symbol, name, type, provider, manual_price, 'USD' FROM assets_old")
                db!.exec("DROP TABLE assets_old")
            })

            transaction()
            console.log('Migration successful.')
        }

        // REPAIR: Check for broken foreign keys in TRANSACTIONS table pointing to assets_old
        const txSqlCheck = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='transactions'").get() as { sql: string }
        if (txSqlCheck && txSqlCheck.sql.includes('assets_old')) {
            console.log('Repairing transactions table foreign keys...')
            db.pragma('foreign_keys = OFF')
            const repairTx = db.transaction(() => {
                // Create temp table with data
                db!.exec("CREATE TABLE transactions_temp AS SELECT * FROM transactions")
                // Drop broken table
                db!.exec("DROP TABLE transactions")
                // Recreate table with correct FK
                db!.exec(`
                    CREATE TABLE transactions (
                      id TEXT PRIMARY KEY,
                      asset_id TEXT NOT NULL,
                      type TEXT NOT NULL CHECK(type IN ('BUY', 'SELL', 'DEPOSIT', 'WITHDRAW', 'DIVIDEND', 'FEE')),
                      amount REAL NOT NULL,
                      price REAL NOT NULL,
                      currency TEXT NOT NULL,
                      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                      note TEXT,
                      FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
                    )
                 `)
                // Restore data
                db!.exec("INSERT INTO transactions SELECT * FROM transactions_temp")
                db!.exec("DROP TABLE transactions_temp")
            })
            repairTx()
            db.pragma('foreign_keys = ON')
            console.log('Transactions table repaired.')
        }

        // REPAIR: Check for broken foreign keys in PRICES table
        const priceSqlCheck = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='prices'").get() as { sql: string }
        if (priceSqlCheck && priceSqlCheck.sql.includes('assets_old')) {
            console.log('Repairing prices table foreign keys...')
            db.pragma('foreign_keys = OFF')
            const repairPrice = db.transaction(() => {
                db!.exec("CREATE TABLE prices_temp AS SELECT * FROM prices")
                db!.exec("DROP TABLE prices")
                db!.exec(`
                    CREATE TABLE prices (
                      asset_id TEXT NOT NULL,
                      price REAL NOT NULL,
                      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                      FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
                    )
                 `)
                db!.exec("INSERT INTO prices SELECT * FROM prices_temp")
                db!.exec("DROP TABLE prices_temp")
            })
            repairPrice()
            db.pragma('foreign_keys = ON')
            console.log('Prices table repaired.')
        }

    } catch (err) {
        console.warn('Migration warning (or already migrated):', err)
    }

    // Create other tables if not exist
    db.exec(`
    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY,
      symbol TEXT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('STOCK', 'CRYPTO', 'FIAT', 'REAL_ESTATE', 'COMMODITY', 'PRECIOUS_METAL')),
      provider TEXT,
      manual_price REAL DEFAULT 0,
      currency TEXT DEFAULT 'USD'
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      asset_id TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('BUY', 'SELL', 'DEPOSIT', 'WITHDRAW', 'DIVIDEND', 'FEE')),
      amount REAL NOT NULL,
      price REAL NOT NULL,
      currency TEXT NOT NULL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      note TEXT,
      FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS prices (
      asset_id TEXT NOT NULL,
      price REAL NOT NULL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cash_transactions (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL CHECK(type IN ('INCOME', 'EXPENSE')),
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'TRY',
      date DATETIME DEFAULT CURRENT_TIMESTAMP,
      description TEXT,
      related_asset_transaction_id TEXT,
      FOREIGN KEY(related_asset_transaction_id) REFERENCES transactions(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS portfolio_snapshots (
      date TEXT PRIMARY KEY,
      total_value REAL NOT NULL,
      total_cost REAL NOT NULL,
      total_pnl REAL NOT NULL,
      asset_count INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Performance indexes for faster queries
    CREATE INDEX IF NOT EXISTS idx_transactions_asset ON transactions(asset_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_timestamp ON transactions(timestamp DESC);
    CREATE INDEX IF NOT EXISTS idx_prices_asset_time ON prices(asset_id, timestamp DESC);
    CREATE INDEX IF NOT EXISTS idx_cash_date ON cash_transactions(date);
    CREATE INDEX IF NOT EXISTS idx_snapshot_date ON portfolio_snapshots(date DESC);
    `)

    // Insert default settings if not exist
    const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)')
    insertSetting.run('theme', 'dark')
    insertSetting.run('language', 'tr')
    insertSetting.run('base_currency', 'USD')
    // v1.1 settings
    insertSetting.run('pinned_markets', '["USD_TRY","EUR_TRY"]')

    // Migration: Remove gold/silver from existing pinned_markets (v1.2)
    try {
        const currentPinned = db.prepare('SELECT value FROM settings WHERE key = ?').get('pinned_markets') as { value: string } | undefined
        if (currentPinned) {
            const markets = JSON.parse(currentPinned.value)
            const filtered = markets.filter((m: string) => m !== 'GOLD_GR_TRY' && m !== 'SILVER_GR_TRY')
            if (filtered.length !== markets.length) {
                db.prepare('UPDATE settings SET value = ? WHERE key = ?').run(JSON.stringify(filtered), 'pinned_markets')
                console.log('Migrated pinned_markets: removed gold/silver')
            }
        }
    } catch (err) {
        console.warn('Migration warning for pinned_markets:', err)
    }
    } catch (error) {
        console.error('Failed to initialize database:', error)
        throw new Error(`Database initialization failed: ${error instanceof Error ? error.message : String(error)}`)
    }
}

export function closeDatabase(): void {
    if (db) {
        db.close()
        db = null
    }
}

function getDb(): Database.Database {
    if (!db) throw new Error('Database not initialized')
    return db
}

// ===== ASSETS =====

export function getAssets(): Asset[] {
    try {
        return getDb().prepare('SELECT * FROM assets ORDER BY name').all() as Asset[]
    } catch (error) {
        console.error('Failed to get assets:', error)
        throw new Error('Failed to retrieve assets from database')
    }
}

export function getAsset(id: string): Asset | null {
    try {
        return (getDb().prepare('SELECT * FROM assets WHERE id = ?').get(id) as Asset) || null
    } catch (error) {
        console.error('Failed to get asset:', error)
        throw new Error('Failed to retrieve asset from database')
    }
}

export function createAsset(asset: Omit<Asset, 'id'>): Asset {
    try {
        const id = uuidv4()
        const currency = asset.currency || 'USD'
        const manual_price = asset.manual_price || 0
        getDb()
            .prepare('INSERT INTO assets (id, symbol, name, type, provider, manual_price, currency) VALUES (?, ?, ?, ?, ?, ?, ?)')
            .run(id, asset.symbol, asset.name, asset.type, asset.provider, manual_price, currency)
        return {
            id,
            symbol: asset.symbol,
            name: asset.name,
            type: asset.type,
            provider: asset.provider,
            manual_price,
            currency
        }
    } catch (error) {
        console.error('Failed to create asset:', error)
        throw new Error('Failed to create asset in database')
    }
}

export function updateAsset(id: string, updates: Partial<Asset>): Asset {
    try {
        const current = getAsset(id)
        if (!current) throw new Error(`Asset ${id} not found`)

        const merged = { ...current, ...updates }
        getDb()
            .prepare('UPDATE assets SET symbol = ?, name = ?, type = ?, provider = ?, manual_price = ?, currency = ? WHERE id = ?')
            .run(merged.symbol, merged.name, merged.type, merged.provider, merged.manual_price, merged.currency, id)
        return merged
    } catch (error) {
        console.error('Failed to update asset:', error)
        throw new Error(error instanceof Error ? error.message : 'Failed to update asset in database')
    }
}

export function deleteAsset(id: string): void {
    try {
        getDb().prepare('DELETE FROM assets WHERE id = ?').run(id)
    } catch (error) {
        console.error('Failed to delete asset:', error)
        throw new Error('Failed to delete asset from database')
    }
}

// ===== TRANSACTIONS =====

export function getTransactions(assetId?: string): Transaction[] {
    try {
        if (assetId) {
            return getDb()
                .prepare('SELECT * FROM transactions WHERE asset_id = ? ORDER BY timestamp DESC')
                .all(assetId) as Transaction[]
        }
        return getDb().prepare('SELECT * FROM transactions ORDER BY timestamp DESC').all() as Transaction[]
    } catch (error) {
        console.error('Failed to get transactions:', error)
        throw new Error('Failed to retrieve transactions from database')
    }
}

export function createTransaction(tx: Omit<Transaction, 'id'>): Transaction {
    try {
        const id = uuidv4()
        getDb()
            .prepare(
                'INSERT INTO transactions (id, asset_id, type, amount, price, currency, timestamp, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
            )
            .run(id, tx.asset_id, tx.type, tx.amount, tx.price, tx.currency, tx.timestamp || new Date().toISOString(), tx.note)
        return { id, ...tx }
    } catch (error) {
        console.error('Failed to create transaction:', error)
        throw new Error('Failed to create transaction in database')
    }
}

export function deleteTransaction(id: string): void {
    try {
        getDb().prepare('DELETE FROM transactions WHERE id = ?').run(id)
    } catch (error) {
        console.error('Failed to delete transaction:', error)
        throw new Error('Failed to delete transaction from database')
    }
}

// ===== PRICES =====

export function getPriceHistory(assetId: string): PriceRecord[] {
    return getDb()
        .prepare('SELECT * FROM prices WHERE asset_id = ? ORDER BY timestamp DESC LIMIT 365')
        .all(assetId) as PriceRecord[]
}

export function insertPrice(assetId: string, price: number, timestamp?: string): void {
    if (timestamp) {
        getDb()
            .prepare('INSERT INTO prices (asset_id, price, timestamp) VALUES (?, ?, ?)')
            .run(assetId, price, timestamp)
    } else {
        getDb()
            .prepare('INSERT INTO prices (asset_id, price) VALUES (?, ?)')
            .run(assetId, price)
    }
}

// ===== SETTINGS =====

export function getSettings(): Setting[] {
    return getDb().prepare('SELECT * FROM settings').all() as Setting[]
}

export function setSetting(key: string, value: string): void {
    getDb()
        .prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
        .run(key, value)
}

// ===== CASH TRANSACTIONS =====

export function getCashTransactions(): CashTransaction[] {
    try {
        return getDb()
            .prepare('SELECT * FROM cash_transactions ORDER BY date DESC')
            .all() as CashTransaction[]
    } catch (error) {
        console.error('Failed to get cash transactions:', error)
        throw new Error('Failed to retrieve cash transactions from database')
    }
}

export function createCashTransaction(tx: Omit<CashTransaction, 'id'>): CashTransaction {
    try {
        const id = uuidv4()
        getDb()
            .prepare(
                'INSERT INTO cash_transactions (id, type, category, amount, currency, date, description, related_asset_transaction_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
            )
            .run(id, tx.type, tx.category, tx.amount, tx.currency || 'TRY', tx.date || new Date().toISOString(), tx.description, tx.related_asset_transaction_id)
        return { id, ...tx, currency: tx.currency || 'TRY' }
    } catch (error) {
        console.error('Failed to create cash transaction:', error)
        throw new Error('Failed to create cash transaction in database')
    }
}

export function deleteCashTransaction(id: string): void {
    try {
        getDb().prepare('DELETE FROM cash_transactions WHERE id = ?').run(id)
    } catch (error) {
        console.error('Failed to delete cash transaction:', error)
        throw new Error('Failed to delete cash transaction from database')
    }
}

// ===== PORTFOLIO SNAPSHOTS =====

export function getPortfolioSnapshots(days: number = 30): PortfolioSnapshot[] {
    return getDb()
        .prepare('SELECT * FROM portfolio_snapshots ORDER BY date DESC LIMIT ?')
        .all(days) as PortfolioSnapshot[]
}

export function getSnapshotByDate(date: string): PortfolioSnapshot | null {
    return (getDb()
        .prepare('SELECT * FROM portfolio_snapshots WHERE date = ?')
        .get(date) as PortfolioSnapshot) || null
}

export function upsertPortfolioSnapshot(snapshot: Omit<PortfolioSnapshot, 'created_at'>): void {
    getDb()
        .prepare(`
            INSERT INTO portfolio_snapshots (date, total_value, total_cost, total_pnl, asset_count)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(date) DO UPDATE SET
                total_value = excluded.total_value,
                total_cost = excluded.total_cost,
                total_pnl = excluded.total_pnl,
                asset_count = excluded.asset_count,
                created_at = CURRENT_TIMESTAMP
        `)
        .run(snapshot.date, snapshot.total_value, snapshot.total_cost, snapshot.total_pnl, snapshot.asset_count)
}

export function deleteOldSnapshots(daysToKeep: number = 365): void {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep)
    const cutoffStr = cutoffDate.toISOString().split('T')[0]
    getDb().prepare('DELETE FROM portfolio_snapshots WHERE date < ?').run(cutoffStr)
}

export function deleteSnapshotByDate(date: string): void {
    getDb().prepare('DELETE FROM portfolio_snapshots WHERE date = ?').run(date)
}

export function deleteInvalidSnapshots(): void {
    // Delete snapshots with 0 or negative total_value
    getDb().prepare('DELETE FROM portfolio_snapshots WHERE total_value <= 0').run()
}

// ===== DATABASE EXPORT/IMPORT/RESET =====

export interface DatabaseExport {
    version: string
    exportDate: string
    assets: Asset[]
    transactions: Transaction[]
    prices: PriceRecord[]
    settings: Setting[]
    cashTransactions: CashTransaction[]
    portfolioSnapshots: PortfolioSnapshot[]
}

export function exportDatabase(): DatabaseExport {
    try {
        const db = getDb()
        return {
            version: '1.2.0',
            exportDate: new Date().toISOString(),
            assets: db.prepare('SELECT * FROM assets').all() as Asset[],
            transactions: db.prepare('SELECT * FROM transactions').all() as Transaction[],
            prices: db.prepare('SELECT * FROM prices').all() as PriceRecord[],
            settings: db.prepare('SELECT * FROM settings').all() as Setting[],
            cashTransactions: db.prepare('SELECT * FROM cash_transactions').all() as CashTransaction[],
            portfolioSnapshots: db.prepare('SELECT * FROM portfolio_snapshots').all() as PortfolioSnapshot[]
        }
    } catch (error) {
        console.error('Failed to export database:', error)
        throw new Error('Failed to export database')
    }
}

export function importDatabase(data: DatabaseExport): void {
    try {
        const db = getDb()

        // Validate data structure
        if (!data.version || !data.assets || !data.transactions) {
            throw new Error('Invalid database export format')
        }

        // Use transaction for atomic import
        const importTransaction = db.transaction(() => {
            // Clear existing data
            db.prepare('DELETE FROM portfolio_snapshots').run()
            db.prepare('DELETE FROM prices').run()
            db.prepare('DELETE FROM cash_transactions').run()
            db.prepare('DELETE FROM transactions').run()
            db.prepare('DELETE FROM assets').run()
            db.prepare('DELETE FROM settings').run()

            // Import assets
            const insertAsset = db.prepare(
                'INSERT INTO assets (id, symbol, name, type, provider, manual_price, currency) VALUES (?, ?, ?, ?, ?, ?, ?)'
            )
            for (const asset of data.assets) {
                insertAsset.run(
                    asset.id,
                    asset.symbol,
                    asset.name,
                    asset.type,
                    asset.provider,
                    asset.manual_price,
                    asset.currency || 'USD'
                )
            }

            // Import transactions
            const insertTx = db.prepare(
                'INSERT INTO transactions (id, asset_id, type, amount, price, currency, timestamp, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
            )
            for (const tx of data.transactions) {
                insertTx.run(tx.id, tx.asset_id, tx.type, tx.amount, tx.price, tx.currency, tx.timestamp, tx.note)
            }

            // Import prices
            if (data.prices && data.prices.length > 0) {
                const insertPrice = db.prepare('INSERT INTO prices (asset_id, price, timestamp) VALUES (?, ?, ?)')
                for (const price of data.prices) {
                    insertPrice.run(price.asset_id, price.price, price.timestamp)
                }
            }

            // Import settings
            const insertSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)')
            for (const setting of data.settings) {
                insertSetting.run(setting.key, setting.value)
            }

            // Import cash transactions
            if (data.cashTransactions && data.cashTransactions.length > 0) {
                const insertCash = db.prepare(
                    'INSERT INTO cash_transactions (id, type, category, amount, currency, date, description, related_asset_transaction_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
                )
                for (const cash of data.cashTransactions) {
                    insertCash.run(
                        cash.id,
                        cash.type,
                        cash.category,
                        cash.amount,
                        cash.currency || 'TRY',
                        cash.date,
                        cash.description,
                        cash.related_asset_transaction_id
                    )
                }
            }

            // Import portfolio snapshots
            if (data.portfolioSnapshots && data.portfolioSnapshots.length > 0) {
                const insertSnapshot = db.prepare(
                    'INSERT INTO portfolio_snapshots (date, total_value, total_cost, total_pnl, asset_count) VALUES (?, ?, ?, ?, ?)'
                )
                for (const snapshot of data.portfolioSnapshots) {
                    insertSnapshot.run(
                        snapshot.date,
                        snapshot.total_value,
                        snapshot.total_cost,
                        snapshot.total_pnl,
                        snapshot.asset_count
                    )
                }
            }
        })

        importTransaction()
        console.log('Database import successful')
    } catch (error) {
        console.error('Failed to import database:', error)
        throw new Error(error instanceof Error ? error.message : 'Failed to import database')
    }
}

export function resetDatabase(): void {
    try {
        const db = getDb()

        // Use transaction for atomic reset
        const resetTransaction = db.transaction(() => {
            // Delete all data
            db.prepare('DELETE FROM portfolio_snapshots').run()
            db.prepare('DELETE FROM prices').run()
            db.prepare('DELETE FROM cash_transactions').run()
            db.prepare('DELETE FROM transactions').run()
            db.prepare('DELETE FROM assets').run()
            db.prepare('DELETE FROM settings').run()

            // Restore default settings
            const insertSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)')
            insertSetting.run('theme', 'dark')
            insertSetting.run('language', 'tr')
            insertSetting.run('base_currency', 'USD')
            insertSetting.run('pinned_markets', '["USD_TRY","EUR_TRY"]')
        })

        resetTransaction()
        console.log('Database reset successful')
    } catch (error) {
        console.error('Failed to reset database:', error)
        throw new Error('Failed to reset database')
    }
}
