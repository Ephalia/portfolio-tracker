// Functional mock for better-sqlite3 that actually stores data
class MockDatabase {
  private data: Map<string, any[]> = new Map()
  private isOpen = true

  constructor(filename: string, options?: any) {
    // Initialize mock tables
    this.data.set('assets', [])
    this.data.set('transactions', [])
    this.data.set('cash_transactions', [])
    this.data.set('prices', [])
    this.data.set('settings', [])
    this.data.set('portfolio_snapshots', [])
  }

  prepare(sql: string) {
    const self = this
    const sqlUpper = sql.toUpperCase()

    return {
      run(...params: any[]) {
        if (sqlUpper.includes('INSERT INTO')) {
          const tableName = self.extractTableName(sql)
          const table = self.data.get(tableName) || []
          const row = self.paramsToRow(params)
          table.push(row)
          self.data.set(tableName, table)
          return { changes: 1, lastInsertRowid: Date.now() }
        } else if (sqlUpper.includes('UPDATE')) {
          const tableName = self.extractTableName(sql)
          const table = self.data.get(tableName) || []
          const idParam = params[params.length - 1]
          const index = table.findIndex(row => row.id === idParam)
          if (index !== -1) {
            table[index] = { ...table[index], ...self.paramsToRow(params.slice(0, -1)) }
            return { changes: 1 }
          }
          return { changes: 0 }
        } else if (sqlUpper.includes('DELETE')) {
          const tableName = self.extractTableName(sql)
          const table = self.data.get(tableName) || []
          const idParam = params[0]
          const filtered = table.filter(row => row.id !== idParam)
          self.data.set(tableName, filtered)
          return { changes: table.length - filtered.length }
        }
        return { changes: 0 }
      },

      get(...params: any[]) {
        const tableName = self.extractTableName(sql)
        const table = self.data.get(tableName) || []

        if (params.length > 0 && sqlUpper.includes('WHERE')) {
          const idParam = params[0]
          return table.find(row => row.id === idParam) || null
        }

        return table[0] || null
      },

      all(...params: any[]) {
        const tableName = self.extractTableName(sql)
        const table = self.data.get(tableName) || []

        if (params.length > 0 && sqlUpper.includes('WHERE')) {
          const filterParam = params[0]
          return table.filter(row =>
            row.asset_id === filterParam ||
            row.id === filterParam ||
            row.key === filterParam
          )
        }

        return [...table]
      }
    }
  }

  exec(sql: string) {
    // Mock exec for schema creation - do nothing
    return this
  }

  pragma(pragma: string, options?: any) {
    // Mock pragma - do nothing
    return this
  }

  close() {
    this.isOpen = false
  }

  get inTransaction() {
    return false
  }

  transaction(fn: Function) {
    return (...args: any[]) => fn(...args)
  }

  private extractTableName(sql: string): string {
    const match = sql.match(/FROM\s+(\w+)/i) || sql.match(/INTO\s+(\w+)/i) || sql.match(/UPDATE\s+(\w+)/i)
    return match ? match[1] : 'unknown'
  }

  private paramsToRow(params: any[]): any {
    // Convert params array to object
    // This is a simplified version - real implementation would need column mapping
    const row: any = {}
    params.forEach((param, index) => {
      row[`col${index}`] = param
    })
    return row
  }
}

export default MockDatabase
