// Color utility functions for profit/loss indicators

export const PROFIT_COLOR = '#10b981' // Green
export const LOSS_COLOR = '#ef4444'   // Red
export const NEUTRAL_COLOR = '#6b7280' // Gray

/**
 * Get color based on value (positive = green, negative = red, zero = gray)
 */
export function getValueColor(value: number): string {
    if (value > 0) return PROFIT_COLOR
    if (value < 0) return LOSS_COLOR
    return NEUTRAL_COLOR
}

/**
 * Get trend arrow based on value
 */
export function getTrendArrow(value: number): string {
    if (value > 0) return '↑'
    if (value < 0) return '↓'
    return '→'
}

/**
 * Get trend emoji based on value
 */
export function getTrendEmoji(value: number): string {
    if (value > 0) return '📈'
    if (value < 0) return '📉'
    return '➡️'
}

/**
 * Format percentage with color
 */
export function formatPercentageWithColor(value: number): { text: string; color: string } {
    const sign = value > 0 ? '+' : ''
    return {
        text: `${sign}${value.toFixed(2)}%`,
        color: getValueColor(value)
    }
}
