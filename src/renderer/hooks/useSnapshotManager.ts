import { useEffect, useRef, useCallback } from 'react'
import { useAssetStore } from '../stores/useAssetStore'
import { useAppStore } from '../stores/useAppStore'

/**
 * Snapshot Manager Hook
 * Handles daily portfolio snapshots:
 * - Takes snapshot on app start if today's doesn't exist
 * - Takes snapshot on app close (via beforeunload)
 * - Backfills missing historical data from transactions
 */
export function useSnapshotManager() {
    const { getPortfolioSummary } = useAssetStore()
    const { baseCurrency, exchangeRates } = useAppStore()
    const hasInitialized = useRef(false)

    // Take a snapshot for today
    const takeSnapshot = useCallback(async () => {
        const summary = getPortfolioSummary()
        const today = new Date().toISOString().split('T')[0] // YYYY-MM-DD

        await window.api.db.upsertPortfolioSnapshot({
            date: today,
            total_value: summary.totalValue,
            total_cost: summary.totalCost,
            total_pnl: summary.totalPnl,
            asset_count: summary.assetCount
        })
    }, [getPortfolioSummary])

    // Backfill missing snapshots from transaction history
    const backfillSnapshots = useCallback(async () => {
        try {
            const transactions = await window.api.db.getTransactions()
            const assets = await window.api.db.getAssets()

            // Get existing snapshots
            const existingSnapshots = await window.api.db.getPortfolioSnapshots(30)
            const existingDates = new Set(existingSnapshots.map(s => s.date))

            // If we have no snapshots at all and no transactions, nothing to backfill
            if (existingSnapshots.length === 0 && transactions.length === 0) {
                return
            }

            // Fill missing days between last snapshot and today
            if (existingSnapshots.length > 0) {
                const lastSnapshot = existingSnapshots[0] // Most recent
                const lastDate = new Date(lastSnapshot.date)
                const today = new Date()
                today.setHours(0, 0, 0, 0)

                const missingDays: string[] = []
                const currentDate = new Date(lastDate)
                currentDate.setDate(currentDate.getDate() + 1) // Start from day after last snapshot

                while (currentDate < today) {
                    const dateStr = currentDate.toISOString().split('T')[0]
                    if (!existingDates.has(dateStr)) {
                        missingDays.push(dateStr)
                    }
                    currentDate.setDate(currentDate.getDate() + 1)
                }

                // Fill missing days with last known value (no transactions = no change)
                if (missingDays.length > 0) {
                    for (const date of missingDays) {
                        await window.api.db.upsertPortfolioSnapshot({
                            date,
                            total_value: lastSnapshot.total_value,
                            total_cost: lastSnapshot.total_cost,
                            total_pnl: lastSnapshot.total_pnl,
                            asset_count: lastSnapshot.asset_count
                        })
                    }
                }
            }

            // Now backfill from transaction history (for initial setup)
            if (transactions.length === 0) {
                return
            }

            // Get unique dates from transactions (last 30 days)
            const thirtyDaysAgo = new Date()
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

            const uniqueDates = new Set<string>()
            transactions.forEach(tx => {
                const txDate = new Date(tx.timestamp)
                if (txDate >= thirtyDaysAgo) {
                    uniqueDates.add(txDate.toISOString().split('T')[0])
                }
            })

            // Refresh existing dates after filling gaps
            const updatedSnapshots = await window.api.db.getPortfolioSnapshots(30)
            const updatedDates = new Set(updatedSnapshots.map(s => s.date))

            const missingDates = Array.from(uniqueDates).filter(date => !updatedDates.has(date))

            if (missingDates.length === 0) {
                console.log('[Snapshot] No missing transaction dates to backfill')
                return
            }

            console.log(`[Snapshot] Backfilling ${missingDates.length} transaction dates...`)

            // Calculate portfolio value for each missing date
            for (const date of missingDates) {
                const dateObj = new Date(date + 'T23:59:59') // End of day

                // Filter transactions up to this date
                const txsUpToDate = transactions.filter(tx => new Date(tx.timestamp) <= dateObj)

                // Calculate holdings at this point in time
                const holdings = assets.map(asset => {
                    const assetTxs = txsUpToDate.filter(t => t.asset_id === asset.id)

                    let totalQuantity = 0
                    let totalCost = 0

                    for (const tx of assetTxs) {
                        const costInBaseCurrency = tx.amount * tx.price // Simplified, should use exchange rates

                        if (tx.type === 'BUY' || tx.type === 'DEPOSIT') {
                            totalCost += costInBaseCurrency
                            totalQuantity += tx.amount
                        } else if (tx.type === 'SELL' || tx.type === 'WITHDRAW') {
                            if (totalQuantity > 0) {
                                const avgCostPerUnit = totalCost / totalQuantity
                                totalCost -= tx.amount * avgCostPerUnit
                            }
                            totalQuantity -= tx.amount
                        }
                    }

                    totalQuantity = Math.max(0, totalQuantity)
                    totalCost = Math.max(0, totalCost)
                    const currentPrice = asset.manual_price || 0
                    const currentValue = totalQuantity * currentPrice

                    return {
                        totalCost,
                        currentValue
                    }
                })

                const totalValue = holdings.reduce((sum, h) => sum + h.currentValue, 0)
                const totalCost = holdings.reduce((sum, h) => sum + h.totalCost, 0)
                const totalPnl = totalValue - totalCost
                const assetCount = holdings.filter(h => h.currentValue > 0).length

                await window.api.db.upsertPortfolioSnapshot({
                    date,
                    total_value: totalValue,
                    total_cost: totalCost,
                    total_pnl: totalPnl,
                    asset_count: assetCount
                })
            }

            console.log(`[Snapshot] Backfilled ${missingDates.length} transaction dates`)
        } catch (error) {
            console.error('[Snapshot] Backfill error:', error)
        }
    }, [baseCurrency, exchangeRates, getPortfolioSummary])

    // Initialize on mount
    useEffect(() => {
        if (hasInitialized.current) return
        hasInitialized.current = true

        const initialize = async () => {
            // Wait a bit for stores to load
            await new Promise(resolve => setTimeout(resolve, 1000))

            // Check if today's snapshot exists
            const today = new Date().toISOString().split('T')[0]
            const todaySnapshot = await window.api.db.getSnapshotByDate(today)

            if (!todaySnapshot) {
                await takeSnapshot()
            }

            // Backfill missing historical data
            await backfillSnapshots()

            // Clean up old snapshots (keep 1 year)
            await window.api.db.deleteOldSnapshots(365)
        }

        initialize()

        // Save snapshot before app closes
        const handleBeforeUnload = () => {
            takeSnapshot() // Fire and forget
        }

        window.addEventListener('beforeunload', handleBeforeUnload)

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload)
        }
    }, [takeSnapshot, backfillSnapshots]) // Fixed: Added proper dependencies

    return { takeSnapshot, backfillSnapshots }
}
