import { RateLimiterMemory } from 'rate-limiter-flexible'

// Rate limiters for different operation types
const readLimiter = new RateLimiterMemory({
    points: 100, // 100 requests
    duration: 1, // per 1 second
})

const writeLimiter = new RateLimiterMemory({
    points: 50, // 50 requests
    duration: 1, // per 1 second
})

const marketLimiter = new RateLimiterMemory({
    points: 30, // 30 requests (API calls are expensive)
    duration: 1, // per 1 second
})

export async function checkRateLimit(key: string, type: 'read' | 'write' | 'market' = 'read'): Promise<void> {
    try {
        const limiter = type === 'write' ? writeLimiter : type === 'market' ? marketLimiter : readLimiter
        await limiter.consume(key)
    } catch (rejRes) {
        throw new Error(`Rate limit exceeded. Please try again in ${Math.ceil(rejRes.msBeforeNext / 1000)} seconds.`)
    }
}

export function getRateLimitKey(channel: string, senderId?: number): string {
    // Use sender ID if available, otherwise just channel
    return senderId ? `${channel}:${senderId}` : channel
}
